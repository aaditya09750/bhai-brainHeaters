import "@/lib/config/load-env";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { orchestrateBhaiTurn } from "@/lib/agent/orchestrator";
import { agentReadCache } from "@/lib/cache/ttl-cache";
import { resetEnvCache } from "@/lib/config/env";
import { prisma } from "@/lib/database/prisma";
import { mutateTaskLifecycle } from "@/lib/database/repositories/plan.repo";
import { getStudentByIdOrSlug } from "@/lib/database/repositories/student.repo";
import {
  runGetAgentArtifacts,
  runGetStudentProgress,
  runGetWeakTopics,
  runMutateAction,
} from "@/lib/tools";

const RUN_DB_TESTS = Boolean(process.env.RUN_DB_TESTS === "true");

describe.skipIf(!RUN_DB_TESTS)("PostgreSQL + Prisma Integration Suite", () => {
  let rohanId = "";
  let priyaId = "";
  let osSubjectId = "";
  let rohanPlutoId = "";
  const prevAiMode = process.env.AI_MODE;

  beforeAll(async () => {
    process.env.AI_MODE = "mock";
    resetEnvCache();
    const rohan = await getStudentByIdOrSlug("rohan");
    const priya = await getStudentByIdOrSlug("priya");
    if (!rohan || !priya) {
      throw new Error("Seeded personas missing; run pnpm db:seed first.");
    }
    rohanId = rohan.id;
    priyaId = priya.id;

    const progress = await runGetStudentProgress({ studentId: rohanId, subject: "OS" });
    osSubjectId = progress.subjects[0]!.subjectId;
    const artifacts = await runGetAgentArtifacts({ studentId: rohanId, subject: "OS" });
    rohanPlutoId = artifacts.byAgent.PLUTO[0]!.id;
  });

  it("calculates Rohan's OS progress (42%, 18 pages left, 0/3 PYQs) from real DB records", async () => {
    const progress = await runGetStudentProgress({ studentId: rohanId, subject: "OS" });
    const os = progress.subjects[0]!;
    expect(os.completionPercent).toBe(42);
    expect(os.remainingPages).toBe(18);
    expect(os.pyqCompleted).toBe(0);
    expect(os.pyqTotal).toBe(3);
  });

  it("preserves null scores for unattempted modules", async () => {
    const weak = await runGetWeakTopics({ studentId: rohanId, subject: "OS" });
    const mod5 = weak.modules.find((m) => m.moduleNumber === 5);
    expect(mod5?.quizScore).toBeNull();
    expect(mod5?.dataAvailable).toBe(false);
    expect(mod5?.band).toBe("UNATTEMPTED");
  });

  it("enforces strict student ownership on artifact access", async () => {
    await expect(
      runMutateAction({
        studentId: priyaId,
        action: { type: "OPEN_PLUTO_NOTE", artifactId: rohanPlutoId },
      })
    ).rejects.toThrow(/access denied|not found/i);
  });

  it("prevents duplicate revision task insertion via idempotencyKey and supports undo", async () => {
    const key = `test-idem-${Date.now()}`;
    const first = await runMutateAction({
      studentId: rohanId,
      action: {
        type: "SCHEDULE_REVISION",
        subjectId: osSubjectId,
        title: "Integration Test Deadlocks Drill",
        durationMinutes: 45,
        sessionsCount: 1,
        priority: "HIGH",
        idempotencyKey: key,
      },
    });
    expect(first.deduplicated).toBe(false);
    expect(first.affectedTaskIds).toHaveLength(1);

    const second = await runMutateAction({
      studentId: rohanId,
      action: {
        type: "SCHEDULE_REVISION",
        subjectId: osSubjectId,
        title: "Integration Test Deadlocks Drill",
        durationMinutes: 45,
        sessionsCount: 1,
        priority: "HIGH",
        idempotencyKey: key,
      },
    });
    expect(second.deduplicated).toBe(true);

    const taskId = first.affectedTaskIds[0]!;
    const completed = await mutateTaskLifecycle({
      studentId: rohanId,
      taskId,
      action: "COMPLETE_TASK",
    });
    expect(completed?.task.status).toBe("COMPLETED");

    const undone = await mutateTaskLifecycle({
      studentId: rohanId,
      taskId,
      action: "UNDO_TASK",
    });
    expect(undone?.task.status).toBe("TODO");

    await prisma.studyPlanTask.delete({ where: { id: taskId } });
  });

  it("executes full orchestrateBhaiTurn with trace persistence & cache hits", async () => {
    agentReadCache.clearAll();
    const turn1 = await orchestrateBhaiTurn({
      studentIdOrSlug: "rohan",
      query: "How can I clear my ATKT in Operating Systems?",
      persistMessages: true,
    });
    expect(turn1.toolsCalled.length).toBeGreaterThanOrEqual(4);
    expect(turn1.responseText).toContain("42%");
    expect(turn1.responseText).toContain("30%");
    expect(turn1.specialistHandoffs.some((s) => s.specialist === "UZI")).toBe(true);

    const turn2 = await orchestrateBhaiTurn({
      studentIdOrSlug: "rohan",
      query: "How can I clear my ATKT in Operating Systems?",
      conversationId: turn1.conversationId,
      persistMessages: false,
    });
    expect(turn2.cacheHit).toBe(true);
  });

  afterAll(() => {
    process.env.AI_MODE = prevAiMode;
    resetEnvCache();
  });
});

import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { agentReadCache } from "@/lib/cache/ttl-cache";
import { recordQuizAttemptForStudent } from "@/lib/database/repositories/performance.repo";
import { mutateTaskLifecycle } from "@/lib/database/repositories/plan.repo";
import { getStudentSnapshotPayload } from "@/lib/database/repositories/snapshot.repo";
import { getStudentByIdOrSlug } from "@/lib/database/repositories/student.repo";
import { checkRateLimit } from "@/lib/observability/rate-limit";
import { runMutateAction } from "@/lib/tools";
import { MutateActionUnionSchema } from "@/lib/tools/schemas/tool-schemas";
import { getClientIp, parseJsonBody } from "@/lib/utils/http";

const TaskLifecycleSchema = z.object({
  studentId: z.string().min(1),
  actionType: z.enum([
    "COMPLETE_TASK",
    "REOPEN_TASK",
    "RESCHEDULE_TASK",
    "CANCEL_TASK",
    "UNDO_TASK",
  ]),
  payload: z.object({
    taskId: z.string().min(1),
    scheduledAt: z.string().datetime().optional(),
  }),
});

const QuizAttemptSchema = z.object({
  studentId: z.string().min(1),
  actionType: z.literal("SUBMIT_QUIZ_ATTEMPT"),
  payload: z.object({
    moduleId: z.string().min(1),
    scorePercent: z.number().int().min(0).max(100),
  }),
});

const ToolActionRequestSchema = z.object({
  studentId: z.string().min(1),
  actionType: z.enum([
    "SCHEDULE_REVISION",
    "OPEN_PLUTO_NOTE",
    "OPEN_KABIR_PACK",
    "START_QUIZ",
    "ASK_UZI_RULE",
  ]),
  payload: z.record(z.string(), z.unknown()).default({}),
});

export async function POST(request: NextRequest) {
  const rate = checkRateLimit(`actions:${getClientIp(request)}`, 60, 60_000);
  if (!rate.allowed) {
    return NextResponse.json(
      { ok: false, error: "Too many requests. Please wait before retrying." },
      { status: 429, headers: { "Retry-After": String(rate.retryAfterSeconds) } }
    );
  }

  const parsedBody = await parseJsonBody(request);
  if (!parsedBody.ok) return parsedBody.response;

  if (
    typeof parsedBody.data !== "object" ||
    parsedBody.data === null ||
    Array.isArray(parsedBody.data)
  ) {
    return NextResponse.json({ ok: false, error: "Expected JSON object payload" }, { status: 400 });
  }

  try {
    const raw = parsedBody.data as Record<string, unknown>;
    const actionType = raw.actionType;

    if (
      actionType === "COMPLETE_TASK" ||
      actionType === "REOPEN_TASK" ||
      actionType === "RESCHEDULE_TASK" ||
      actionType === "CANCEL_TASK" ||
      actionType === "UNDO_TASK"
    ) {
      const parsed = TaskLifecycleSchema.parse(raw);
      const student = await getStudentByIdOrSlug(parsed.studentId);
      if (!student) {
        return NextResponse.json({ error: "Student not found" }, { status: 404 });
      }

      const res = await mutateTaskLifecycle({
        studentId: student.id,
        taskId: parsed.payload.taskId,
        action: parsed.actionType,
        newScheduledAt: parsed.payload.scheduledAt
          ? new Date(parsed.payload.scheduledAt)
          : undefined,
      });

      if (!res) {
        return NextResponse.json({ error: "Task not found or access denied" }, { status: 404 });
      }

      agentReadCache.invalidateStudent(student.id);
      const snapshot = await getStudentSnapshotPayload(student.id);
      return NextResponse.json({
        ok: true,
        message:
          parsed.actionType === "UNDO_TASK"
            ? "Task change undone."
            : "Study plan updated in PostgreSQL.",
        affectedTaskIds: [res.task.id],
        snapshot,
      });
    }

    if (actionType === "SUBMIT_QUIZ_ATTEMPT") {
      const parsed = QuizAttemptSchema.parse(raw);
      const student = await getStudentByIdOrSlug(parsed.studentId);
      if (!student) {
        return NextResponse.json({ error: "Student not found" }, { status: 404 });
      }

      const updated = await recordQuizAttemptForStudent(
        student.id,
        parsed.payload.moduleId,
        parsed.payload.scorePercent
      );
      if (!updated) {
        return NextResponse.json({ error: "Module not found or access denied" }, { status: 404 });
      }

      agentReadCache.invalidateStudent(student.id);
      const snapshot = await getStudentSnapshotPayload(student.id);
      return NextResponse.json({
        ok: true,
        message: `Recorded ${parsed.payload.scorePercent}% quiz score for ${updated.moduleName}.`,
        snapshot,
      });
    }

    const parsedTool = ToolActionRequestSchema.parse(raw);
    const actionPayload = MutateActionUnionSchema.parse({
      type: parsedTool.actionType,
      ...parsedTool.payload,
    });

    const result = await runMutateAction({
      studentId: parsedTool.studentId,
      action: actionPayload,
    });

    const snapshot =
      result.actionType === "SCHEDULE_REVISION"
        ? await getStudentSnapshotPayload(parsedTool.studentId)
        : undefined;

    return NextResponse.json({
      ...result,
      snapshot,
    });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return NextResponse.json(
        { ok: false, error: "Invalid action payload", issues: err.issues },
        { status: 400 }
      );
    }
    const msg = err instanceof Error ? err.message : "Action execution failed";
    const status = msg.includes("access denied") || msg.includes("not found") ? 404 : 500;
    return NextResponse.json({ ok: false, error: msg }, { status });
  }
}

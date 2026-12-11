import { beforeEach, describe, expect, it } from "vitest";
import { validateResponseAgainstEvidence } from "@/lib/agent/evidence-validator";
import { evaluateAutopilotInterventions } from "@/lib/autopilot/rules-engine";
import { agentReadCache } from "@/lib/cache/ttl-cache";
import { generateStructuredWithFallback } from "@/lib/providers/client";
import { generateWithProviderFallback } from "@/lib/providers/fallback";
import { estimateCostUsd } from "@/lib/providers/pricing";

describe("Student-Scoped TTL Cache", () => {
  beforeEach(() => {
    agentReadCache.clearAll();
  });

  it("isolates cache entries per student and invalidates on mutation", () => {
    agentReadCache.set("rohan", "get_student_progress", { subject: "OS" }, { pct: 42 });
    const rohanHit = agentReadCache.get<{ pct: number }>("rohan", "get_student_progress", {
      subject: "OS",
    });
    const priyaMiss = agentReadCache.get<{ pct: number }>("priya", "get_student_progress", {
      subject: "OS",
    });

    expect(rohanHit.hit).toBe(true);
    expect(rohanHit.value?.pct).toBe(42);
    expect(priyaMiss.hit).toBe(false);

    agentReadCache.invalidateStudent("rohan");
    const afterInvalidation = agentReadCache.get("rohan", "get_student_progress", {
      subject: "OS",
    });
    expect(afterInvalidation.hit).toBe(false);
  });
});

describe("Evidence Grounding Validator", () => {
  it("flags unsupported numeric percentages not present in tool output", () => {
    const check = validateResponseAgainstEvidence(
      "You completed 42% of OS, and your Deadlocks score is 99%.",
      {
        progress: {
          student: {
            id: "s1",
            slug: "rohan",
            name: "Rohan",
            semester: 5,
            branch: "CE",
            university: "MU",
            regulationYear: "R-2019",
            dailyTargetMinutes: 180,
            timezone: "Asia/Kolkata",
          },
          subjects: [
            {
              subjectId: "os",
              name: "Operating Systems",
              code: "CSC501",
              atktStatus: true,
              examDate: null,
              daysRemaining: 4,
              completionPercent: 42,
              totalPages: 31,
              completedPages: 13,
              remainingPages: 18,
              pyqCompleted: 0,
              pyqTotal: 3,
              vivaCompleted: 4,
              vivaTotal: 10,
              materials: [],
            },
          ],
          weeklyStudyMinutes: 440,
          weeklyTargetMinutes: 1260,
          studyStreakDays: 5,
          overallCompletionPercent: 42,
        },
      }
    );

    expect(check.valid).toBe(false);
    expect(check.unsupportedPercentages).toContain(99);
    expect(check.unsupportedPercentages).not.toContain(42);
  });

  it("allows verified Uzi rule percentages without false-positive warnings", () => {
    const check = validateResponseAgainstEvidence(
      "Official ordinance specifies a 40% passing minimum.",
      {
        uzi: {
          verified: true,
          isDemoData: false,
          university: "Mumbai University",
          regulationYear: "R-2019",
          answer: "Passing minimum is 40% across theory and internal heads.",
          sourceTitle: "MU Ordinance",
          missingDetails: [],
        },
      }
    );

    expect(check.valid).toBe(true);
    expect(check.unsupportedPercentages).toEqual([]);
  });
});

describe("Autopilot Rules Engine", () => {
  it("surfaces urgent exam and weak module alerts without mutating state", () => {
    const alerts = evaluateAutopilotInterventions({
      subjects: [
        {
          subjectId: "os",
          name: "Operating Systems",
          code: "CSC501",
          atktStatus: true,
          examDate: null,
          daysRemaining: 4,
          completionPercent: 42,
          totalPages: 31,
          completedPages: 13,
          remainingPages: 18,
          pyqCompleted: 0,
          pyqTotal: 3,
          vivaCompleted: 4,
          vivaTotal: 10,
          materials: [],
        },
      ],
      weakModules: [
        {
          id: "m3",
          subjectId: "os",
          subjectName: "Operating Systems",
          moduleNumber: 3,
          moduleName: "Deadlocks",
          quizScore: 30,
          labScore: 40,
          combinedScore: 33,
          quizAttempts: 2,
          labAttempts: 1,
          band: "CRITICAL",
          dataAvailable: true,
        },
      ],
      artifacts: [],
      overdueTasks: [],
    });

    expect(alerts.length).toBeGreaterThanOrEqual(2);
    expect(alerts[0]?.severity).toBe("critical");
    expect(alerts[0]?.recommendedAction?.type).toBe("SCHEDULE_REVISION");
  });
});

describe("Provider Fallback & Pricing", () => {
  it("returns null cost for unknown models rather than fabricating a number", () => {
    expect(
      estimateCostUsd("unknown-custom-model", {
        promptTokens: 100,
        completionTokens: 50,
        totalTokens: 150,
      })
    ).toBeNull();
  });

  it("executes deterministic failover path when simulateFallback is enabled", async () => {
    process.env.AI_MODE = "mock";
    process.env.ENABLE_FALLBACK_SIMULATOR = "true";

    let streamed = "";
    const result = await generateWithProviderFallback({
      requestId: "req_test",
      studentId: "rohan",
      systemPrompt: "sys",
      userPrompt: "test",
      evidenceContext: "ev",
      fallbackMockText: "Grounded fallback response.",
      simulateFallback: true,
      onDelta: (d) => {
        streamed += d;
      },
    });

    expect(result.fallbackTriggered).toBe(true);
    expect(result.fallbackReason).toContain("Simulated primary provider timeout");
    expect(streamed).toBe("Grounded fallback response.");
  });

  it("skips external structured LLM calls cleanly in mock mode", async () => {
    const { z } = await import("zod");
    process.env.AI_MODE = "mock";
    const out = await generateStructuredWithFallback({
      schema: z.object({ title: z.string() }),
      system: "test",
      prompt: "test",
      requestTag: "UNIT_TEST",
    });
    expect(out).toBeNull();
  });
});

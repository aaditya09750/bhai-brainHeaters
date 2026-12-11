import { describe, expect, it } from "vitest";
import { routeUserQuery } from "@/lib/agent/router";
import { classifyScoreBand, formatStarterPrompt, STARTER_PROMPTS } from "@/lib/constants/grading";
import { getZonedDayBounds, toZonedDateKey } from "@/lib/constants/timezone";
import {
  GetStudentProgressInputSchema,
  GetStudyPlanInputSchema,
  MutateActionInputSchema,
} from "@/lib/tools/schemas/tool-schemas";

describe("Grading Bands & Starter Prompts", () => {
  it("classifies null as UNATTEMPTED rather than zero", () => {
    expect(classifyScoreBand(null)).toBe("UNATTEMPTED");
    expect(classifyScoreBand(0)).toBe("CRITICAL");
    expect(classifyScoreBand(30)).toBe("CRITICAL");
    expect(classifyScoreBand(45)).toBe("NEEDS_IMPROVEMENT");
    expect(classifyScoreBand(66)).toBe("MODERATE");
    expect(classifyScoreBand(82)).toBe("GOOD");
  });

  it("auto-fills all 6 starter prompts with subject name", () => {
    expect(STARTER_PROMPTS).toHaveLength(6);
    const filled = formatStarterPrompt(STARTER_PROMPTS[0]!.template, "Operating Systems");
    expect(filled).toBe("Plan my next 3 days for Operating Systems");
  });
});

describe("Zod Tool Input Schemas", () => {
  it("rejects empty studentId", () => {
    const res = GetStudentProgressInputSchema.safeParse({ studentId: "   " });
    expect(res.success).toBe(false);
  });

  it("rejects unsupported study plan range", () => {
    const res = GetStudyPlanInputSchema.safeParse({ studentId: "stu-1", range: "year" });
    expect(res.success).toBe(false);
  });

  it("validates discriminated union action payloads strictly", () => {
    const valid = MutateActionInputSchema.safeParse({
      studentId: "stu-1",
      action: {
        type: "SCHEDULE_REVISION",
        subjectId: "subj-1",
        title: "OS Deadlocks Recovery",
        durationMinutes: 60,
        sessionsCount: 3,
        priority: "CRITICAL",
        idempotencyKey: "key-1234",
      },
    });
    expect(valid.success).toBe(true);

    const invalid = MutateActionInputSchema.safeParse({
      studentId: "stu-1",
      action: { type: "UNKNOWN_ACTION" },
    });
    expect(invalid.success).toBe(false);
  });
});

describe("Asia/Kolkata Timezone Calculations", () => {
  it("computes IST day boundaries accurately around midnight UTC", () => {
    // 2026-06-10T19:00:00Z is already 2026-06-11 00:30:00 IST (+05:30)
    const utcDate = new Date("2026-06-10T19:00:00.000Z");
    expect(toZonedDateKey(utcDate, "Asia/Kolkata")).toBe("2026-06-11");
    const bounds = getZonedDayBounds(utcDate, 0, "Asia/Kolkata");
    expect(bounds.dateKey).toBe("2026-06-11");
    expect(bounds.start.toISOString()).toBe("2026-06-10T18:30:00.000Z");
  });
});

describe("Intent Router", () => {
  const subjects = ["Operating Systems", "Database Management Systems"];

  it("routes ATKT recovery queries with Uzi specialist", () => {
    const decision = routeUserQuery({
      query: "How can I clear my ATKT in Operating Systems?",
      subjectNames: subjects,
    });
    expect(decision.intent).toBe("ATKT_RECOVERY");
    expect(decision.targetSubjectName).toBe("Operating Systems");
    expect(decision.specialists).toContain("UZI");
    expect(decision.toolsToRun).toEqual([
      "get_student_progress",
      "get_weak_topics",
      "get_agent_artifacts",
      "get_study_plan",
    ]);
  });

  it("routes QBank generation to Kabir and doubt explanation to Lilic", () => {
    const kabirDecision = routeUserQuery({
      query: "Generate a new QBank on Deadlocks for OS",
      subjectNames: subjects,
    });
    expect(kabirDecision.intent).toBe("QBANK_GENERATION");
    expect(kabirDecision.specialists).toEqual(["KABIR"]);

    const lilicDecision = routeUserQuery({
      query: "Explain why circular wait implies deadlock",
      subjectNames: subjects,
    });
    expect(lilicDecision.intent).toBe("CONCEPT_DOUBT");
    expect(lilicDecision.specialists).toEqual(["LILIC"]);
  });

  it("keeps cross-subject weak query unscoped across subjects", () => {
    const decision = routeUserQuery({
      query: "Where am I weak right now and what should I fix first?",
      subjectNames: subjects,
      selectedSubjectName: "Operating Systems",
    });
    expect(decision.intent).toBe("WEAK_TOPICS");
    expect(decision.targetSubjectName).toBeUndefined();
  });

  it("matches subject abbreviations next to punctuation reliably", () => {
    const osDecision = routeUserQuery({
      query: "How can I clear my ATKT in OS?",
      subjectNames: subjects,
      selectedSubjectName: "Database Management Systems",
    });
    expect(osDecision.targetSubjectName).toBe("Operating Systems");

    const dbmsDecision = routeUserQuery({
      query: "What notes did I save for DBMS?",
      subjectNames: subjects,
      selectedSubjectName: "Operating Systems",
    });
    expect(dbmsDecision.targetSubjectName).toBe("Database Management Systems");
  });
});

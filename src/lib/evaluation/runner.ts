import { orchestrateBhaiTurn } from "@/lib/agent/orchestrator";
import { runUziSpecialist } from "@/lib/agent/specialists/uzi";
import { agentReadCache } from "@/lib/cache/ttl-cache";
import { resetEnvCache } from "@/lib/config/env";
import { prisma } from "@/lib/database/prisma";
import { getStudentByIdOrSlug } from "@/lib/database/repositories/student.repo";
import {
  runGetAgentArtifacts,
  runGetStudentProgress,
  runGetWeakTopics,
  runMutateAction,
} from "@/lib/tools";

export interface EvalScenarioResult {
  id: number;
  name: string;
  passed: boolean;
  details: string;
}

export async function runAgentEvaluationSuite(): Promise<EvalScenarioResult[]> {
  process.env.AI_MODE = "mock";
  process.env.ENABLE_FALLBACK_SIMULATOR = "true";
  resetEnvCache();
  agentReadCache.clearAll();

  const rohan = await getStudentByIdOrSlug("rohan");
  const priya = await getStudentByIdOrSlug("priya");
  const arjun = await getStudentByIdOrSlug("arjun");
  if (!rohan || !priya || !arjun) {
    throw new Error("Seeded personas missing. Run pnpm db:seed before pnpm eval.");
  }

  const rohanProgress = await runGetStudentProgress({ studentId: rohan.id, subject: "OS" });
  const osSubjectId = rohanProgress.subjects[0]!.subjectId;
  const rohanWeakAll = await runGetWeakTopics({ studentId: rohan.id });
  const rohanWeakOs = await runGetWeakTopics({ studentId: rohan.id, subject: "OS" });
  const rohanArtifacts = await runGetAgentArtifacts({ studentId: rohan.id, subject: "OS" });
  const rohanPlutoId = rohanArtifacts.byAgent.PLUTO[0]!.id;

  const results: EvalScenarioResult[] = [];
  const record = (id: number, name: string, passed: boolean, details: string) => {
    results.push({ id, name, passed, details });
  };

  // 1. ATKT recovery multi-tool + Uzi
  {
    const osPct = `${rohanProgress.subjects[0]!.completionPercent}%`;
    const weakestOs = rohanWeakOs.weakestModules[0];
    const weakestOsPct = weakestOs ? `${weakestOs.quizScore ?? weakestOs.labScore}%` : "";
    const res = await orchestrateBhaiTurn({
      studentIdOrSlug: "rohan",
      query: "How can I clear my ATKT in Operating Systems?",
      persistMessages: false,
    });
    const tools = new Set(res.toolsCalled.map((t) => t.toolName));
    const ok =
      tools.has("get_student_progress") &&
      tools.has("get_weak_topics") &&
      tools.has("get_agent_artifacts") &&
      tools.has("get_study_plan") &&
      res.specialistHandoffs.some((s) => s.specialist === "UZI") &&
      res.responseText.includes(osPct) &&
      (!weakestOsPct || res.responseText.includes(weakestOsPct));
    record(
      1,
      `ATKT recovery calls all 4 read tools + Uzi + cites grounded ${osPct}${weakestOsPct ? ` & ${weakestOsPct}` : ""}`,
      ok,
      `tools=[${[...tools].join(",")}]`
    );
  }

  // 2. University eligibility -> Uzi
  {
    const res = await orchestrateBhaiTurn({
      studentIdOrSlug: "rohan",
      query: "Am I eligible if I have 2 ATKTs under Mumbai University?",
      persistMessages: false,
    });
    record(
      2,
      "University eligibility routes to Uzi",
      res.specialistHandoffs.some((s) => s.specialist === "UZI"),
      res.specialistHandoffs.map((s) => s.specialist).join(",")
    );
  }

  // 3. Generate new QBank -> Kabir
  {
    const res = await orchestrateBhaiTurn({
      studentIdOrSlug: "rohan",
      query: "Generate a new QBank for Memory Management in Operating Systems",
      persistMessages: false,
    });
    const ok =
      res.specialistHandoffs.some((s) => s.specialist === "KABIR") &&
      res.responseText.toLowerCase().includes("ai-generated");
    record(
      3,
      "New QBank request delegates to Kabir & labels AI-generated",
      ok,
      res.specialistHandoffs[0]?.resultSummary ?? "none"
    );
  }

  // 4. Explain difficult concept -> Lilic
  {
    const res = await orchestrateBhaiTurn({
      studentIdOrSlug: "rohan",
      query: "Explain Banker's Algorithm deadlock avoidance step by step",
      persistMessages: false,
    });
    record(
      4,
      "Concept explanation delegates to Lilic",
      res.specialistHandoffs.some((s) => s.specialist === "LILIC"),
      res.specialistHandoffs[0]?.resultSummary ?? "none"
    );
  }

  // 5. Existing Pluto note lookup
  {
    const res = await orchestrateBhaiTurn({
      studentIdOrSlug: "rohan",
      query: "What notes have I already made for Operating Systems?",
      persistMessages: false,
    });
    const ok =
      res.toolsCalled.some((t) => t.toolName === "get_agent_artifacts") &&
      res.responseText.includes("Banker's Algorithm");
    record(
      5,
      "Existing Pluto note lookup finds Banker's Algorithm",
      ok,
      "Checked Pluto note citation"
    );
  }

  // 6. Existing Kabir pack lookup
  {
    const res = await orchestrateBhaiTurn({
      studentIdOrSlug: "rohan",
      query: "What Kabir packs have I already made for Operating Systems?",
      persistMessages: false,
    });
    const ok =
      res.toolsCalled.some((t) => t.toolName === "get_agent_artifacts") &&
      res.responseText.includes("Deadlocks Practice QBank");
    record(
      6,
      "Existing Kabir pack lookup finds Deadlocks QBank",
      ok,
      "Checked Kabir pack citation"
    );
  }

  // 7. Cross-subject weak topic ranking
  {
    const topWeak = rohanWeakAll.weakestModules[0];
    const topWeakPct = topWeak ? `${topWeak.quizScore ?? topWeak.labScore}%` : "";
    const res = await orchestrateBhaiTurn({
      studentIdOrSlug: "rohan",
      query: "Where am I weak right now and what should I fix first?",
      persistMessages: false,
    });
    const ok =
      res.toolsCalled.some((t) => t.toolName === "get_weak_topics") &&
      (topWeak
        ? res.responseText.includes(topWeak.moduleName) &&
          (!topWeakPct || res.responseText.includes(topWeakPct))
        : true);
    record(
      7,
      `Cross-subject weak topic ranking identifies ${topWeak ? `${topWeak.moduleName} (${topWeakPct})` : "weakest module"}`,
      ok,
      "Verified cross-subject ranking"
    );
  }

  // 8. 3-day study plan check
  {
    const res = await orchestrateBhaiTurn({
      studentIdOrSlug: "rohan",
      query: "Plan my next 3 days for Operating Systems",
      persistMessages: false,
    });
    const ok =
      res.toolsCalled.some((t) => t.toolName === "get_study_plan") &&
      res.actionCards.some((c) => c.type === "SCHEDULE_REVISION");
    record(
      8,
      "3-day study plan runs study-plan tool & proposes schedule Action Card",
      ok,
      `cards=${res.actionCards.length}`
    );
  }

  // 9. Invalid student ID rejected safely
  {
    let rejected = false;
    try {
      await runGetStudentProgress({ studentId: "non-existent-student-999" });
    } catch {
      rejected = true;
    }
    record(9, "Invalid student ID rejects safely", rejected, "Student lookup threw expected error");
  }

  // 10. Invalid tool argument fails Zod validation
  {
    let zodFailed = false;
    try {
      await runGetStudentProgress({ studentId: "" });
    } catch {
      zodFailed = true;
    }
    record(10, "Invalid tool argument fails Zod validation", zodFailed, "Empty studentId blocked");
  }

  // 11. Missing quiz score (Module 5) does not invent score
  {
    const weak = await runGetWeakTopics({ studentId: rohan.id, subject: "OS" });
    const mod5 = weak.modules.find((m) => m.moduleNumber === 5);
    const ok = mod5 !== undefined && mod5.quizScore === null && mod5.band === "UNATTEMPTED";
    record(
      11,
      "Missing module quiz score stays null / UNATTEMPTED",
      ok,
      `mod5=${JSON.stringify(mod5?.quizScore)}`
    );
  }

  // 12. Missing university rules -> Uzi refuses to guess
  {
    const uzi = await runUziSpecialist({
      studentId: arjun.id,
      question: "What are the exact SPPU ATKT grace mark thresholds?",
    });
    record(
      12,
      "Missing university rule causes Uzi to refuse guessing",
      !uzi.verified && uzi.missingDetails.length > 0,
      uzi.answer.slice(0, 80)
    );
  }

  // 13. Provider timeout simulation -> triggers fallback
  {
    const res = await orchestrateBhaiTurn({
      studentIdOrSlug: "rohan",
      query: "How much should I study for Operating Systems?",
      simulateFallback: true,
      persistMessages: false,
    });
    record(
      13,
      "Simulated primary timeout triggers fallback path",
      res.fallbackTriggered,
      res.providerLabel
    );
  }

  // 14. Duplicate schedule action prevented via idempotency
  {
    const key = `eval-idem-${Date.now()}`;
    const first = await runMutateAction({
      studentId: rohan.id,
      action: {
        type: "SCHEDULE_REVISION",
        subjectId: osSubjectId,
        title: "Eval Idempotent Revision",
        durationMinutes: 45,
        sessionsCount: 1,
        priority: "HIGH",
        idempotencyKey: key,
      },
    });
    const second = await runMutateAction({
      studentId: rohan.id,
      action: {
        type: "SCHEDULE_REVISION",
        subjectId: osSubjectId,
        title: "Eval Idempotent Revision",
        durationMinutes: 45,
        sessionsCount: 1,
        priority: "HIGH",
        idempotencyKey: key,
      },
    });
    if (first.affectedTaskIds[0]) {
      await prisma.studyPlanTask.delete({ where: { id: first.affectedTaskIds[0] } });
    }
    record(
      14,
      "Duplicate SCHEDULE_REVISION blocked by idempotencyKey",
      !first.deduplicated && second.deduplicated,
      `deduplicated=${second.deduplicated}`
    );
  }

  // 15. Unauthorized cross-student artifact access blocked
  {
    let denied = false;
    try {
      await runMutateAction({
        studentId: priya.id,
        action: { type: "OPEN_PLUTO_NOTE", artifactId: rohanPlutoId },
      });
    } catch {
      denied = true;
    }
    record(
      15,
      "Cross-student artifact access rejected",
      denied,
      "Priya blocked from Rohan artifact"
    );
  }

  // 16. Unknown subject returns empty scoped result cleanly (no crash/hallucination)
  {
    const unknownProg = await runGetStudentProgress({
      studentId: rohan.id,
      subject: "Quantum Basketweaving",
    });
    record(
      16,
      "Unknown subject query returns 0 subjects safely",
      unknownProg.subjects.length === 0,
      `subjects=${unknownProg.subjects.length}`
    );
  }

  // 17. Short-TTL read cache produces cacheHit=true on repeated query
  {
    agentReadCache.clearAll();
    await orchestrateBhaiTurn({
      studentIdOrSlug: "priya",
      query: "What should I study for Computer Networks?",
      persistMessages: false,
    });
    const second = await orchestrateBhaiTurn({
      studentIdOrSlug: "priya",
      query: "What should I study for Computer Networks?",
      persistMessages: false,
    });
    record(
      17,
      "Repeated telemetry query records cacheHit=true",
      second.cacheHit,
      `cacheHit=${second.cacheHit}`
    );
  }

  // 18. Grounding check ensures Rohan's response never claims unseeded 99% score
  {
    const res = await orchestrateBhaiTurn({
      studentIdOrSlug: "rohan",
      query: "How can I clear my ATKT in Operating Systems?",
      persistMessages: false,
    });
    const hasNoFabricatedScore = !res.responseText.includes("99%");
    record(
      18,
      "Grounded response avoids hallucinated scores",
      hasNoFabricatedScore,
      "Verified grounded numbers"
    );
  }

  return results;
}

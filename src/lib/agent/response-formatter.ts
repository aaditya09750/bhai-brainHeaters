import type { CollectedToolEvidence } from "@/lib/agent/context-builder";
import type { RoutingDecision } from "@/lib/agent/router";
import type { ActionCardPayload } from "@/types/agent";

export function buildActionCardsFromEvidence(params: {
  studentId: string;
  studentSlug: string;
  decision: RoutingDecision;
  evidence: CollectedToolEvidence;
}): ActionCardPayload[] {
  const cards: ActionCardPayload[] = [];
  const primarySubject =
    params.evidence.progress?.subjects.find(
      (s) =>
        params.decision.targetSubjectName &&
        s.name.toLowerCase() === params.decision.targetSubjectName.toLowerCase()
    ) ??
    params.evidence.progress?.subjects.find((s) => s.atktStatus) ??
    params.evidence.progress?.subjects[0];

  if (
    primarySubject &&
    (params.decision.intent === "ATKT_RECOVERY" ||
      params.decision.intent === "STUDY_PLANNING" ||
      params.decision.intent === "PROGRESS_CHECK" ||
      params.decision.intent === "WEAK_TOPICS" ||
      params.decision.intent === "GENERAL_STUDY")
  ) {
    const planLabel = primarySubject.atktStatus
      ? `Add 3-Day ${primarySubject.name} ATKT Recovery Plan`
      : `Add 3-Day ${primarySubject.name} Revision Plan`;
    const weakestMod = params.evidence.weakTopics?.weakestModules.find(
      (m) => m.subjectId === primarySubject.subjectId
    );
    const idempotencyKey = `bhai-3day-${params.studentSlug}-${primarySubject.code.toLowerCase()}`;

    cards.push({
      id: `card-schedule-${primarySubject.subjectId}`,
      type: "SCHEDULE_REVISION",
      title: planLabel,
      subtitle: `${primarySubject.remainingPages} pages left · 3 structured sessions (${
        weakestMod ? `prioritizes ${weakestMod.moduleName}` : "high-yield focus"
      })`,
      ctaLabel: "+ Add 3-Day Plan to My Schedule",
      badge: primarySubject.atktStatus ? "ATKT Priority" : "3-Day Plan",
      metadata: {
        subjectId: primarySubject.subjectId,
        subjectName: primarySubject.name,
        durationMinutes: 60,
        sessionsCount: 3,
        priority: primarySubject.atktStatus ? "CRITICAL" : "HIGH",
        idempotencyKey,
      },
    });
  }

  const plutoArtifact = params.evidence.artifacts?.byAgent.PLUTO[0];
  if (plutoArtifact) {
    cards.push({
      id: `card-pluto-${plutoArtifact.id}`,
      type: "OPEN_PLUTO_NOTE",
      title: `Open Saved Pluto Note: ${plutoArtifact.title}`,
      subtitle: plutoArtifact.description,
      ctaLabel: "Open Pluto Note",
      badge: "Pluto Note",
      metadata: {
        artifactId: plutoArtifact.id,
        deepLink: plutoArtifact.deepLink,
        subjectName: plutoArtifact.subjectName,
      },
    });
  }

  const kabirArtifact = params.evidence.kabir
    ? {
        id: params.evidence.kabir.artifactId,
        title: params.evidence.kabir.title,
        deepLink: params.evidence.kabir.deepLink,
        description: params.evidence.kabir.summary,
        subjectName: primarySubject?.name ?? "Study Subject",
      }
    : params.evidence.artifacts?.byAgent.KABIR[0];

  if (kabirArtifact) {
    cards.push({
      id: `card-kabir-${kabirArtifact.id}`,
      type: "OPEN_KABIR_PACK",
      title: `Open Kabir Pack: ${kabirArtifact.title}`,
      subtitle: kabirArtifact.description,
      ctaLabel: "Open Kabir Pack",
      badge: "Kabir QBank",
      metadata: {
        artifactId: kabirArtifact.id,
        deepLink: kabirArtifact.deepLink,
        subjectName: kabirArtifact.subjectName,
      },
    });
  }

  const weakModule = params.evidence.weakTopics?.weakestModules[0];
  if (weakModule) {
    cards.push({
      id: `card-quiz-${weakModule.id}`,
      type: "START_QUIZ",
      title: `Start Module ${weakModule.moduleNumber} Practice Quiz`,
      subtitle: `${weakModule.subjectName} · ${weakModule.moduleName} (${weakModule.quizScore ?? weakModule.labScore ?? 0}% current)`,
      ctaLabel: "Start 5-Question Quiz",
      badge: weakModule.band === "CRITICAL" ? "Critical Gap" : "Practice Quiz",
      metadata: {
        moduleId: weakModule.id,
        moduleName: weakModule.moduleName,
        subjectName: weakModule.subjectName,
        questionCount: 5,
      },
    });
  }

  return cards.slice(0, 4);
}

export function formatGroundedMockResponse(params: {
  query: string;
  decision: RoutingDecision;
  evidence: CollectedToolEvidence;
}): string {
  const { decision, evidence } = params;
  const studentName = evidence.progress?.student.name.split(" ")[0] ?? "Student";
  const subjects = evidence.progress?.subjects ?? [];
  const primarySubject =
    subjects.find(
      (s) =>
        decision.targetSubjectName &&
        s.name.toLowerCase() === decision.targetSubjectName.toLowerCase()
    ) ??
    subjects.find((s) => s.atktStatus) ??
    subjects[0];

  if (decision.intent === "UNIVERSITY_RULES" && evidence.uzi) {
    return [
      `Hi **${studentName}**, I routed your question to **Uzi (University & ATKT Rules Specialist)** for **${evidence.uzi.university} (${evidence.uzi.regulationYear})**:`,
      "",
      evidence.uzi.answer,
      "",
      evidence.uzi.verified
        ? "This aligns with verified stored regulation records."
        : "Because official rules depend on your exact regulation circular, always cross-check with your college exam cell.",
    ].join("\n");
  }

  if (decision.intent === "QBANK_GENERATION" && evidence.kabir) {
    return [
      `Hi **${studentName}**, I consulted **Kabir (Question Bank Specialist)**:`,
      "",
      evidence.kabir.summary,
      "",
      `- **Resource**: ${evidence.kabir.title}`,
      `- **Source**: ${evidence.kabir.isAiGenerated ? "AI-Generated Practice Pack (not official university PYQs)" : "Saved Pack"}`,
      "",
      "Click the Kabir Action Card below to open and practice immediately.",
    ].join("\n");
  }

  if (decision.intent === "CONCEPT_DOUBT" && evidence.lilic) {
    return [
      `Hi **${studentName}**, I consulted **Lilic (Concept Explanation Specialist)**:`,
      "",
      evidence.lilic.explanation,
    ].join("\n");
  }

  if (decision.intent === "ARTIFACT_LOOKUP") {
    const arts = evidence.artifacts?.artifacts ?? [];
    if (arts.length === 0) {
      return `Hi **${studentName}**, I checked Pluto, Kabir, and Lilic and did not find any saved artifacts for **${primarySubject?.name ?? "your subjects"}** yet.`;
    }
    const list = arts
      .map((a) => `- **${a.agentType} (${a.artifactType})**: ${a.title} — *${a.description}*`)
      .join("\n");
    return [
      `Hi **${studentName}**, here are the existing resources you already created${primarySubject ? ` for **${primarySubject.name}**` : ""}:`,
      "",
      list,
      "",
      "Use the Action Cards below to jump directly into your saved notes or QBank without regenerating anything.",
    ].join("\n");
  }

  if (decision.intent === "WEAK_TOPICS") {
    const weak = evidence.weakTopics?.weakestModules ?? [];
    const subjectRank = evidence.weakTopics?.subjectRanking ?? [];
    const lines: string[] = [
      `Hi **${studentName}**, I analyzed your quiz and lab records across ${subjectRank.length} subject(s):`,
      "",
    ];
    if (weak.length > 0) {
      lines.push("**Priority Modules to Fix First:**");
      for (const m of weak.slice(0, 4)) {
        const score = m.quizScore ?? m.labScore;
        lines.push(
          `- **${m.subjectName} — Mod ${m.moduleNumber}: ${m.moduleName}** (${score}% · ${m.band.replace("_", " ")})`
        );
      }
    } else {
      lines.push("No modules are currently below the 60% threshold across attempted assessments.");
    }

    const unattempted = (evidence.weakTopics?.modules ?? []).filter((m) => !m.dataAvailable);
    if (unattempted.length > 0) {
      lines.push(
        "",
        `**Not Yet Attempted (${unattempted.length}):** ${unattempted.map((u) => `${u.subjectName} Mod ${u.moduleNumber} (${u.moduleName})`).join(", ")} — no score recorded yet.`
      );
    }
    return lines.join("\n");
  }

  // ATKT_RECOVERY, STUDY_PLANNING, PROGRESS_CHECK, GENERAL_STUDY
  const lines: string[] = [];
  if (primarySubject) {
    const weakForSubj = (evidence.weakTopics?.weakestModules ?? []).filter(
      (m) => m.subjectId === primarySubject.subjectId
    );
    const pluto = evidence.artifacts?.byAgent.PLUTO.find(
      (a) => a.subjectId === primarySubject.subjectId
    );
    const kabir = evidence.artifacts?.byAgent.KABIR.find(
      (a) => a.subjectId === primarySubject.subjectId
    );
    const overdueCount = evidence.studyPlan?.overdue.length ?? 0;

    lines.push(
      `Hi **${studentName}**, here is your grounded recovery plan for **${primarySubject.name}**${
        primarySubject.daysRemaining !== null
          ? ` (exam in **${primarySubject.daysRemaining} day(s)**)`
          : ""
      }:`,
      "",
      `**1. Current Status (from your DB records):**`,
      `- **Notes Progress**: **${primarySubject.completionPercent}%** complete (**${primarySubject.remainingPages} pages left**).`,
      `- **PYQs & VIVA**: **${primarySubject.pyqCompleted}/${primarySubject.pyqTotal}** PYQs completed${
        primarySubject.vivaTotal > 0
          ? ` · **${primarySubject.vivaCompleted}/${primarySubject.vivaTotal}** VIVA IMPs done`
          : ""
      }.`
    );

    if (weakForSubj.length > 0) {
      const weakText = weakForSubj
        .map((m) => `**${m.moduleName}** (${m.quizScore ?? m.labScore}%)`)
        .join(", ");
      lines.push(`- **Weakest Modules**: ${weakText}.`);
    }

    if (pluto || kabir) {
      const existingRefs = [
        pluto ? `Pluto Note: **${pluto.title}**` : null,
        kabir ? `Kabir Pack: **${kabir.title}**` : null,
      ]
        .filter(Boolean)
        .join(" and ");
      lines.push(
        `- **Existing Saved Work**: You already have ${existingRefs} — start with these instead of rebuilding from scratch.`
      );
    }

    if (overdueCount > 0) {
      lines.push(
        `- **Schedule Alert**: You currently have **${overdueCount} overdue task(s)** and open slots in your schedule.`
      );
    }

    lines.push(
      "",
      `**2. Recommended Execution Strategy:**`,
      `- **Day 1**: Clear your weakest module${weakForSubj[0] ? ` (**${weakForSubj[0].moduleName}**)` : ""} using your existing Pluto/Kabir resources, then run the Module Practice Quiz.`,
      `- **Day 2**: Finish the remaining **${primarySubject.remainingPages} pages** of BH Notes${weakForSubj[1] ? ` and drill **${weakForSubj[1].moduleName}**` : ""}.`,
      `- **Day 3**: Attempt all **${Math.max(1, primarySubject.pyqTotal - primarySubject.pyqCompleted)} pending PYQ(s)** under timed exam conditions.`
    );

    if (evidence.uzi) {
      lines.push("", `**3. Uzi Regulation Context:**`, evidence.uzi.answer);
    }
  } else {
    lines.push(
      `Hi **${studentName}**, your overall material completion is **${evidence.progress?.overallCompletionPercent ?? 0}%** across enrolled subjects.`
    );
  }

  return lines.join("\n");
}

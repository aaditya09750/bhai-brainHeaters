import { sanitizeArtifactText } from "@/lib/agent/prompts";
import type { KabirSpecialistResult } from "@/lib/agent/specialists/kabir";
import type { LilicSpecialistResult } from "@/lib/agent/specialists/lilic";
import type { UziSpecialistResult } from "@/lib/agent/specialists/uzi";
import type {
  GetAgentArtifactsOutputSchema,
  GetStudentProgressOutputSchema,
  GetStudyPlanOutputSchema,
  GetWeakTopicsOutputSchema,
} from "@/lib/tools/schemas/tool-schemas";
import type { z } from "zod";

export interface CollectedToolEvidence {
  progress?: z.infer<typeof GetStudentProgressOutputSchema>;
  weakTopics?: z.infer<typeof GetWeakTopicsOutputSchema>;
  artifacts?: z.infer<typeof GetAgentArtifactsOutputSchema>;
  studyPlan?: z.infer<typeof GetStudyPlanOutputSchema>;
  uzi?: UziSpecialistResult;
  kabir?: KabirSpecialistResult;
  lilic?: LilicSpecialistResult;
}

/**
 * Builds a compact, bounded evidence packet for the LLM without dumping unrelated DB records.
 */
export function buildCompactEvidenceContext(evidence: CollectedToolEvidence): string {
  const sections: string[] = [];

  if (evidence.progress) {
    const p = evidence.progress;
    sections.push(
      `STUDENT: ${p.student.name} | Sem ${p.student.semester} | ${p.student.branch} | ${p.student.university} (${p.student.regulationYear})`,
      `STUDY_STATS: weekly=${p.weeklyStudyMinutes}m/${p.weeklyTargetMinutes}m target, streak=${p.studyStreakDays}d, overall=${p.overallCompletionPercent}%`
    );
    for (const s of p.subjects) {
      sections.push(
        `SUBJECT[${s.name} (${s.code})]: atkt=${s.atktStatus}, examInDays=${s.daysRemaining ?? "none"}, notesCompletion=${s.completionPercent}%, pagesLeft=${s.remainingPages}, pyq=${s.pyqCompleted}/${s.pyqTotal}, viva=${s.vivaCompleted}/${s.vivaTotal}`
      );
    }
  }

  if (evidence.weakTopics) {
    const modLines = evidence.weakTopics.modules
      .slice(0, 8)
      .map(
        (m) =>
          `- ${m.subjectName} Mod ${m.moduleNumber} (${m.moduleName}): quiz=${m.quizScore ?? "unattempted"}, lab=${m.labScore ?? "unattempted"}, band=${m.band}`
      );
    sections.push(`MODULE_PERFORMANCE:\n${modLines.join("\n")}`);
  }

  if (evidence.artifacts) {
    const artLines = evidence.artifacts.artifacts
      .slice(0, 8)
      .map(
        (a) =>
          `- [${a.agentType}/${a.artifactType}] ${sanitizeArtifactText(a.title)} (${a.subjectName}) | link=${a.deepLink}`
      );
    sections.push(`SAVED_ARTIFACTS:\n${artLines.join("\n") || "None"}`);
  }

  if (evidence.studyPlan) {
    const sp = evidence.studyPlan;
    sections.push(
      `STUDY_PLAN(${sp.range}, ${sp.timezone}): overdue=${sp.overdue.length}, today=${sp.today.length}, upcoming=${sp.upcoming.length}, completed=${sp.completed.length}`,
      `AVAILABLE_SLOTS: ${sp.availableSlots.map((slot) => `${slot.label}: ${slot.availableMinutes}m`).join("; ")}`
    );
    if (sp.overdue.length > 0) {
      sections.push(`OVERDUE_ITEMS: ${sp.overdue.map((t) => t.title).join("; ")}`);
    }
  }

  if (evidence.uzi) {
    sections.push(
      `SPECIALIST[UZI]: verified=${evidence.uzi.verified}, isDemoData=${evidence.uzi.isDemoData}\n${evidence.uzi.answer}`
    );
  }
  if (evidence.kabir) {
    sections.push(
      `SPECIALIST[KABIR]: reusedExisting=${evidence.kabir.reusedExisting}, title="${evidence.kabir.title}", isAiGenerated=${evidence.kabir.isAiGenerated}\n${evidence.kabir.summary}`
    );
  }
  if (evidence.lilic) {
    sections.push(`SPECIALIST[LILIC]:\n${evidence.lilic.explanation}`);
  }

  return sections.join("\n\n");
}

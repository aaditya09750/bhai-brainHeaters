import type { CollectedToolEvidence } from "@/lib/agent/context-builder";
import type { GroundedEvidenceItem } from "@/types/agent";

export function extractGroundedEvidence(evidence: CollectedToolEvidence): GroundedEvidenceItem[] {
  const items: GroundedEvidenceItem[] = [];

  if (evidence.progress) {
    for (const s of evidence.progress.subjects.slice(0, 2)) {
      items.push({
        id: `ev-prog-${s.subjectId}`,
        label: `${s.name} completion`,
        value: `${s.completionPercent}% (${s.remainingPages} pages left)`,
        sourceTool: "get_student_progress",
        recordId: s.subjectId,
      });
      if (s.pyqTotal > 0) {
        items.push({
          id: `ev-pyq-${s.subjectId}`,
          label: `${s.name} PYQs`,
          value: `${s.pyqCompleted}/${s.pyqTotal} done`,
          sourceTool: "get_student_progress",
          recordId: s.subjectId,
        });
      }
    }
  }

  if (evidence.weakTopics) {
    for (const m of evidence.weakTopics.weakestModules.slice(0, 2)) {
      const score = m.quizScore ?? m.labScore;
      if (score !== null) {
        items.push({
          id: `ev-weak-${m.id}`,
          label: m.moduleName,
          value: `${score}% (${m.band.toLowerCase().replace("_", " ")})`,
          sourceTool: "get_weak_topics",
          recordId: m.id,
        });
      }
    }
  }

  if (evidence.artifacts) {
    for (const a of evidence.artifacts.artifacts.slice(0, 3)) {
      items.push({
        id: `ev-art-${a.id}`,
        label: `${a.agentType} ${a.artifactType.toLowerCase()}`,
        value: a.title,
        sourceTool: "get_agent_artifacts",
        recordId: a.id,
      });
    }
  }

  if (evidence.studyPlan && evidence.studyPlan.overdue.length > 0) {
    items.push({
      id: "ev-plan-overdue",
      label: "Overdue tasks",
      value: `${evidence.studyPlan.overdue.length} pending`,
      sourceTool: "get_study_plan",
    });
  }

  return items;
}

/**
 * Checks whether any percentages stated in an LLM response exist inside retrieved evidence.
 */
export function validateResponseAgainstEvidence(
  text: string,
  evidence: CollectedToolEvidence
): { valid: boolean; unsupportedPercentages: number[] } {
  const allowed = new Set<number>();

  if (evidence.progress) {
    allowed.add(evidence.progress.overallCompletionPercent);
    for (const s of evidence.progress.subjects) {
      allowed.add(s.completionPercent);
      for (const m of s.materials) allowed.add(m.completionPercent);
    }
  }

  if (evidence.weakTopics) {
    for (const m of evidence.weakTopics.modules) {
      if (m.quizScore !== null) allowed.add(m.quizScore);
      if (m.labScore !== null) allowed.add(m.labScore);
      if (m.combinedScore !== null) allowed.add(m.combinedScore);
    }
    for (const sr of evidence.weakTopics.subjectRanking) {
      if (sr.averageScore !== null) allowed.add(sr.averageScore);
    }
  }

  if (evidence.uzi?.verified) {
    for (const match of evidence.uzi.answer.matchAll(/\b(\d{1,3})%/g)) {
      allowed.add(Number(match[1]));
    }
  }

  const matches = text.matchAll(/\b(\d{1,3})%/g);
  const unsupported: number[] = [];
  for (const match of matches) {
    const val = Number(match[1]);
    if (!allowed.has(val)) {
      unsupported.push(val);
    }
  }

  return {
    valid: unsupported.length === 0,
    unsupportedPercentages: unsupported,
  };
}

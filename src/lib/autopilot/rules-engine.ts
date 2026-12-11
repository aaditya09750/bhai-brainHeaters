import type {
  ArtifactSummary,
  AutopilotIntervention,
  ModulePerformanceSummary,
  StudyTaskSummary,
  SubjectProgressSummary,
} from "@/types/student";

export interface AutopilotThresholds {
  urgentExamDays: number;
  lowProgressPercent: number;
  criticalScorePercent: number;
}

export const DEFAULT_AUTOPILOT_THRESHOLDS: AutopilotThresholds = {
  urgentExamDays: 7,
  lowProgressPercent: 60,
  criticalScorePercent: 50,
};

/**
 * Deterministic, explainable rules engine triggered on student snapshot load/refresh.
 * Never mutates the database silently — all recommendations require explicit student approval.
 */
export function evaluateAutopilotInterventions(params: {
  subjects: SubjectProgressSummary[];
  weakModules: ModulePerformanceSummary[];
  artifacts: ArtifactSummary[];
  overdueTasks: StudyTaskSummary[];
  thresholds?: AutopilotThresholds;
}): AutopilotIntervention[] {
  const t = params.thresholds ?? DEFAULT_AUTOPILOT_THRESHOLDS;
  const interventions: AutopilotIntervention[] = [];

  for (const subj of params.subjects) {
    const isUrgentExam = subj.daysRemaining !== null && subj.daysRemaining <= t.urgentExamDays;
    if (isUrgentExam && subj.completionPercent < t.lowProgressPercent) {
      const pyqPending = Math.max(0, subj.pyqTotal - subj.pyqCompleted);
      interventions.push({
        id: `autopilot-exam-${subj.subjectId}`,
        severity: subj.atktStatus ? "critical" : "warning",
        title: `${subj.name} exam in ${subj.daysRemaining} day(s) — ${subj.completionPercent}% complete`,
        message: `You have ${subj.remainingPages} page(s) remaining${pyqPending > 0 ? ` and ${pyqPending} pending PYQ(s)` : ""}.`,
        reason: `Triggered because exam is within ${t.urgentExamDays} days (${subj.daysRemaining}d left) and material completion is below ${t.lowProgressPercent}%.`,
        subjectId: subj.subjectId,
        subjectName: subj.name,
        recommendedAction: {
          type: "SCHEDULE_REVISION",
          label: `Schedule ${subj.name} Recovery Block`,
          payload: {
            subjectId: subj.subjectId,
            title: `${subj.name} Intensive Exam Revision (${subj.remainingPages} pages left)`,
            durationMinutes: 60,
            priority: "CRITICAL",
            idempotencyKey: `autopilot-schedule-${subj.subjectId}`,
          },
        },
      });
    }
  }

  const lowestModule = params.weakModules.find(
    (m) => m.dataAvailable && (m.quizScore ?? m.labScore ?? 100) < t.criticalScorePercent
  );
  if (lowestModule) {
    const score = lowestModule.quizScore ?? lowestModule.labScore ?? 0;
    const modLower = lowestModule.moduleName.toLowerCase();
    const subjectPacks = params.artifacts.filter(
      (a) =>
        a.subjectId === lowestModule.subjectId &&
        (a.agentType === "PLUTO" || a.agentType === "KABIR")
    );
    const matchingPack =
      subjectPacks.find((a) => a.title.toLowerCase().includes(modLower)) ?? subjectPacks[0];

    interventions.push({
      id: `autopilot-weak-${lowestModule.id}`,
      severity: score < 40 ? "critical" : "warning",
      title: `${lowestModule.moduleName} is at ${score}%`,
      message: matchingPack
        ? `Open "${matchingPack.title}" (${matchingPack.agentType}) to close this gap fast.`
        : `Take a quick 5-question drill to lift your ${lowestModule.moduleName} score.`,
      reason: `Module score (${score}%) is below the ${t.criticalScorePercent}% readiness threshold.`,
      subjectId: lowestModule.subjectId,
      subjectName: lowestModule.subjectName,
      recommendedAction: matchingPack
        ? {
            type: matchingPack.agentType === "PLUTO" ? "OPEN_PLUTO_NOTE" : "OPEN_KABIR_PACK",
            label: `Open ${matchingPack.agentType === "PLUTO" ? "Note" : "QBank"}`,
            payload: { artifactId: matchingPack.id },
          }
        : {
            type: "START_QUIZ",
            label: `Practice Quiz`,
            payload: { moduleId: lowestModule.id },
          },
    });
  }

  if (params.overdueTasks.length > 0) {
    const firstOverdue = params.overdueTasks[0]!;
    interventions.push({
      id: `autopilot-overdue-${firstOverdue.id}`,
      severity: "warning",
      title: `${params.overdueTasks.length} overdue study task(s) detected`,
      message: `"${firstOverdue.title}" passed its scheduled time. Reschedule or complete it so your recovery stays on track.`,
      reason: "Triggered because incomplete tasks have a scheduled timestamp in the past.",
      subjectId: firstOverdue.subjectId ?? undefined,
      subjectName: firstOverdue.subjectName ?? undefined,
    });
  }

  return interventions.slice(0, 4);
}

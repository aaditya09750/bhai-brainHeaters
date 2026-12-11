import { evaluateAutopilotInterventions } from "@/lib/autopilot/rules-engine";
import { getArtifactsForStudent } from "@/lib/database/repositories/artifact.repo";
import { getWeakTopicsData } from "@/lib/database/repositories/performance.repo";
import { getStudyPlanForStudent } from "@/lib/database/repositories/plan.repo";
import { getStudentProgressData } from "@/lib/database/repositories/progress.repo";
import { getStudentByIdOrSlug } from "@/lib/database/repositories/student.repo";
import type { StudentSnapshotPayload } from "@/types/student";

export async function getStudentSnapshotPayload(
  studentIdOrSlug: string
): Promise<StudentSnapshotPayload | null> {
  const student = await getStudentByIdOrSlug(studentIdOrSlug);
  if (!student) return null;

  const [progress, perf, artifacts, plan] = await Promise.all([
    getStudentProgressData(student.id),
    getWeakTopicsData(student.id),
    getArtifactsForStudent(student.id),
    getStudyPlanForStudent(student.id, "week"),
  ]);

  if (!progress || !plan) return null;

  const upcomingExams = progress.subjects
    .filter((s) => s.daysRemaining !== null && s.daysRemaining >= 0)
    .sort((a, b) => (a.daysRemaining ?? 999) - (b.daysRemaining ?? 999));

  const nearestExam = upcomingExams[0] ?? null;

  const autopilot = evaluateAutopilotInterventions({
    subjects: progress.subjects,
    weakModules: perf.weakestModules,
    artifacts,
    overdueTasks: plan.overdue,
  });

  return {
    student: progress.student,
    subjects: progress.subjects,
    weakModules: perf.modules,
    artifacts,
    studyPlan: {
      overdue: plan.overdue,
      today: plan.today,
      upcoming: plan.upcoming,
      completed: plan.completed,
      availableSlots: plan.availableSlots,
    },
    analytics: {
      weeklyStudyMinutes: progress.weeklyStudyMinutes,
      weeklyTargetMinutes: progress.weeklyTargetMinutes,
      studyStreakDays: progress.studyStreakDays,
      overallCompletionPercent: progress.overallCompletionPercent,
      nearestExamDays: nearestExam?.daysRemaining ?? null,
      nearestExamSubject: nearestExam?.name ?? null,
      dailyMinutes: progress.dailyMinutes,
    },
    autopilot,
  };
}

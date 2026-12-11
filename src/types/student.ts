import type { PerformanceBand } from "@/lib/constants/grading";

export type MaterialTypeValue = "BH_NOTES" | "PYQ" | "VIVA_IMP" | "QBANK" | "OTHER";
export type AgentTypeValue = "PLUTO" | "KABIR" | "LILIC";
export type ArtifactTypeValue =
  "NOTE" | "QBANK" | "PYQ_PACK" | "VIVA_IMP" | "FORMULA_LIST" | "DOUBT";
export type TaskPriorityValue = "CRITICAL" | "HIGH" | "MEDIUM" | "LOW";
export type TaskStatusValue = "TODO" | "IN_PROGRESS" | "COMPLETED" | "OVERDUE" | "CANCELLED";
export type TaskSourceValue = "MANUAL" | "BHAI_ACTION" | "AUTOPILOT";

export interface StudentSummary {
  id: string;
  slug: string;
  name: string;
  email: string;
  semester: number;
  branch: string;
  university: string;
  regulationYear: string;
  dailyTargetMinutes: number;
  timezone: string;
}

export interface MaterialProgressSummary {
  id: string;
  subjectId: string;
  subjectName: string;
  materialType: MaterialTypeValue;
  title: string;
  totalPages: number;
  completedPages: number;
  remainingPages: number;
  totalItems: number;
  completedItems: number;
  remainingItems: number;
  completionPercent: number;
  lastAccessedAt: string | null;
}

export interface SubjectProgressSummary {
  subjectId: string;
  name: string;
  code: string;
  atktStatus: boolean;
  examDate: string | null;
  daysRemaining: number | null;
  completionPercent: number;
  totalPages: number;
  completedPages: number;
  remainingPages: number;
  pyqCompleted: number;
  pyqTotal: number;
  vivaCompleted: number;
  vivaTotal: number;
  materials: MaterialProgressSummary[];
}

export interface ModulePerformanceSummary {
  id: string;
  subjectId: string;
  subjectName: string;
  moduleNumber: number;
  moduleName: string;
  quizScore: number | null;
  labScore: number | null;
  combinedScore: number | null;
  quizAttempts: number;
  labAttempts: number;
  band: PerformanceBand;
  dataAvailable: boolean;
}

export interface ArtifactSummary {
  id: string;
  subjectId: string;
  subjectName: string;
  agentType: AgentTypeValue;
  artifactType: ArtifactTypeValue;
  title: string;
  description: string;
  isAiGenerated: boolean;
  deepLink: string;
  createdAt: string;
  updatedAt: string;
}

export interface StudyTaskSummary {
  id: string;
  subjectId: string | null;
  subjectName: string | null;
  title: string;
  description: string | null;
  scheduledAt: string;
  durationMinutes: number;
  priority: TaskPriorityValue;
  status: TaskStatusValue;
  effectiveStatus: TaskStatusValue;
  isOverdue: boolean;
  source: TaskSourceValue;
  canUndo: boolean;
  completedAt: string | null;
}

export interface StudySlotSummary {
  dateKey: string;
  label: string;
  availableMinutes: number;
  suggestedWindow: string;
}

export interface DailyStudyAnalyticsPoint {
  dateKey: string;
  dayLabel: string;
  minutes: number;
}

export interface AutopilotIntervention {
  id: string;
  severity: "critical" | "warning" | "info";
  title: string;
  message: string;
  reason: string;
  subjectId?: string;
  subjectName?: string;
  recommendedAction?: {
    type: "SCHEDULE_REVISION" | "OPEN_PLUTO_NOTE" | "OPEN_KABIR_PACK" | "START_QUIZ";
    label: string;
    payload: Record<string, unknown>;
  };
}

export interface StudentSnapshotPayload {
  student: StudentSummary;
  subjects: SubjectProgressSummary[];
  weakModules: ModulePerformanceSummary[];
  artifacts: ArtifactSummary[];
  studyPlan: {
    overdue: StudyTaskSummary[];
    today: StudyTaskSummary[];
    upcoming: StudyTaskSummary[];
    completed: StudyTaskSummary[];
    availableSlots: StudySlotSummary[];
  };
  analytics: {
    weeklyStudyMinutes: number;
    weeklyTargetMinutes: number;
    studyStreakDays: number;
    overallCompletionPercent: number;
    nearestExamDays: number | null;
    nearestExamSubject: string | null;
    dailyMinutes: DailyStudyAnalyticsPoint[];
  };
  autopilot: AutopilotIntervention[];
}

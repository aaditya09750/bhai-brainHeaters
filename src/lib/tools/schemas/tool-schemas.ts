import { z } from "zod";

export const MaterialTypeSchema = z.enum(["BH_NOTES", "PYQ", "VIVA_IMP", "QBANK", "OTHER"]);
export const AgentTypeSchema = z.enum(["PLUTO", "KABIR", "LILIC"]);
export const ArtifactTypeSchema = z.enum([
  "NOTE",
  "QBANK",
  "PYQ_PACK",
  "VIVA_IMP",
  "FORMULA_LIST",
  "DOUBT",
]);
export const PerformanceBandSchema = z.enum([
  "CRITICAL",
  "NEEDS_IMPROVEMENT",
  "MODERATE",
  "GOOD",
  "UNATTEMPTED",
]);
export const TaskPrioritySchema = z.enum(["CRITICAL", "HIGH", "MEDIUM", "LOW"]);
export const TaskStatusSchema = z.enum([
  "TODO",
  "IN_PROGRESS",
  "COMPLETED",
  "OVERDUE",
  "CANCELLED",
]);
export const TaskSourceSchema = z.enum(["MANUAL", "BHAI_ACTION", "AUTOPILOT"]);

// ------------------------------------------------------------------
// Tool 1: get_student_progress
// ------------------------------------------------------------------
export const GetStudentProgressInputSchema = z.object({
  studentId: z.string().trim().min(1, "studentId is required"),
  subject: z.string().trim().optional(),
});

export const MaterialProgressSchema = z.object({
  id: z.string(),
  subjectId: z.string(),
  subjectName: z.string(),
  materialType: MaterialTypeSchema,
  title: z.string(),
  totalPages: z.number().int().min(0),
  completedPages: z.number().int().min(0),
  remainingPages: z.number().int().min(0),
  totalItems: z.number().int().min(0),
  completedItems: z.number().int().min(0),
  remainingItems: z.number().int().min(0),
  completionPercent: z.number().min(0).max(100),
  lastAccessedAt: z.string().nullable(),
});

export const SubjectProgressSchema = z.object({
  subjectId: z.string(),
  name: z.string(),
  code: z.string(),
  atktStatus: z.boolean(),
  examDate: z.string().nullable(),
  daysRemaining: z.number().int().nullable(),
  completionPercent: z.number().min(0).max(100),
  totalPages: z.number().int().min(0),
  completedPages: z.number().int().min(0),
  remainingPages: z.number().int().min(0),
  pyqCompleted: z.number().int().min(0),
  pyqTotal: z.number().int().min(0),
  vivaCompleted: z.number().int().min(0),
  vivaTotal: z.number().int().min(0),
  materials: z.array(MaterialProgressSchema),
});

export const GetStudentProgressOutputSchema = z.object({
  student: z.object({
    id: z.string(),
    slug: z.string(),
    name: z.string(),
    semester: z.number().int(),
    branch: z.string(),
    university: z.string(),
    regulationYear: z.string(),
    dailyTargetMinutes: z.number().int().positive(),
    timezone: z.string(),
  }),
  subjects: z.array(SubjectProgressSchema),
  weeklyStudyMinutes: z.number().int().min(0),
  weeklyTargetMinutes: z.number().int().min(0),
  studyStreakDays: z.number().int().min(0),
  overallCompletionPercent: z.number().min(0).max(100),
});

// ------------------------------------------------------------------
// Tool 2: get_weak_topics
// ------------------------------------------------------------------
export const GetWeakTopicsInputSchema = z.object({
  studentId: z.string().trim().min(1, "studentId is required"),
  subject: z.string().trim().optional(),
});

export const ModulePerformanceSchema = z.object({
  id: z.string(),
  subjectId: z.string(),
  subjectName: z.string(),
  moduleNumber: z.number().int().positive(),
  moduleName: z.string(),
  quizScore: z.number().min(0).max(100).nullable(),
  labScore: z.number().min(0).max(100).nullable(),
  combinedScore: z.number().min(0).max(100).nullable(),
  quizAttempts: z.number().int().min(0),
  labAttempts: z.number().int().min(0),
  band: PerformanceBandSchema,
  dataAvailable: z.boolean(),
});

export const GetWeakTopicsOutputSchema = z.object({
  modules: z.array(ModulePerformanceSchema),
  weakestModules: z.array(ModulePerformanceSchema),
  subjectRanking: z.array(
    z.object({
      subjectId: z.string(),
      subjectName: z.string(),
      atktStatus: z.boolean(),
      averageScore: z.number().min(0).max(100).nullable(),
      band: PerformanceBandSchema,
      assessedModulesCount: z.number().int().min(0),
    })
  ),
  gradingBandPolicy: z.string(),
});

// ------------------------------------------------------------------
// Tool 3: get_agent_artifacts
// ------------------------------------------------------------------
export const GetAgentArtifactsInputSchema = z.object({
  studentId: z.string().trim().min(1, "studentId is required"),
  subject: z.string().trim().optional(),
});

export const ArtifactSummarySchema = z.object({
  id: z.string(),
  subjectId: z.string(),
  subjectName: z.string(),
  agentType: AgentTypeSchema,
  artifactType: ArtifactTypeSchema,
  title: z.string(),
  description: z.string(),
  isAiGenerated: z.boolean(),
  deepLink: z.string().startsWith("/artifacts/"),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export const GetAgentArtifactsOutputSchema = z.object({
  artifacts: z.array(ArtifactSummarySchema),
  byAgent: z.object({
    PLUTO: z.array(ArtifactSummarySchema),
    KABIR: z.array(ArtifactSummarySchema),
    LILIC: z.array(ArtifactSummarySchema),
  }),
});

// ------------------------------------------------------------------
// Tool 4: get_study_plan
// ------------------------------------------------------------------
export const GetStudyPlanInputSchema = z.object({
  studentId: z.string().trim().min(1, "studentId is required"),
  range: z.enum(["today", "3days", "week"]).default("3days"),
});

export const StudyTaskSchema = z.object({
  id: z.string(),
  subjectId: z.string().nullable(),
  subjectName: z.string().nullable(),
  title: z.string(),
  description: z.string().nullable(),
  scheduledAt: z.string(),
  durationMinutes: z.number().int().positive(),
  priority: TaskPrioritySchema,
  status: TaskStatusSchema,
  effectiveStatus: TaskStatusSchema,
  isOverdue: z.boolean(),
  source: TaskSourceSchema,
  canUndo: z.boolean(),
  completedAt: z.string().nullable(),
});

export const GetStudyPlanOutputSchema = z.object({
  timezone: z.string(),
  range: z.enum(["today", "3days", "week"]),
  overdue: z.array(StudyTaskSchema),
  today: z.array(StudyTaskSchema),
  upcoming: z.array(StudyTaskSchema),
  completed: z.array(StudyTaskSchema),
  availableSlots: z.array(
    z.object({
      dateKey: z.string(),
      label: z.string(),
      availableMinutes: z.number().int().min(0),
      suggestedWindow: z.string(),
    })
  ),
  examDates: z.array(
    z.object({
      subjectId: z.string(),
      subjectName: z.string(),
      atktStatus: z.boolean(),
      examDate: z.string(),
    })
  ),
});

// ------------------------------------------------------------------
// Tool 5: mutate_study_plan_or_recommend_action
// ------------------------------------------------------------------
export const MutateActionUnionSchema = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("SCHEDULE_REVISION"),
    subjectId: z.string().min(1),
    title: z.string().min(3).max(160),
    description: z.string().max(400).optional(),
    durationMinutes: z.number().int().min(15).max(240).default(45),
    sessionsCount: z.number().int().min(1).max(6).default(1),
    priority: TaskPrioritySchema.default("HIGH"),
    idempotencyKey: z.string().min(4).max(120),
    tasks: z
      .array(
        z.object({
          title: z.string().min(3).max(160),
          description: z.string().max(400).optional(),
          dayOffset: z.number().int().min(0).max(14).default(0),
          hourIst: z.number().int().min(6).max(23).default(19),
          durationMinutes: z.number().int().min(15).max(240).default(45),
          priority: TaskPrioritySchema.default("HIGH"),
          idempotencyKey: z.string().min(4).max(120),
        })
      )
      .optional(),
  }),
  z.object({
    type: z.literal("OPEN_PLUTO_NOTE"),
    artifactId: z.string().min(1),
  }),
  z.object({
    type: z.literal("OPEN_KABIR_PACK"),
    artifactId: z.string().min(1),
  }),
  z.object({
    type: z.literal("START_QUIZ"),
    moduleId: z.string().min(1),
  }),
  z.object({
    type: z.literal("ASK_UZI_RULE"),
    question: z.string().min(3).max(400),
    ruleType: z
      .enum(["ATKT_ELIGIBILITY", "PASSING_THRESHOLD", "GRACE_MARKS", "BACKLOG_CARRY"])
      .optional(),
  }),
]);

export const MutateActionInputSchema = z.object({
  studentId: z.string().trim().min(1, "studentId is required"),
  action: MutateActionUnionSchema,
});

export const MutateActionOutputSchema = z.object({
  ok: z.boolean(),
  actionType: z.enum([
    "SCHEDULE_REVISION",
    "OPEN_PLUTO_NOTE",
    "OPEN_KABIR_PACK",
    "START_QUIZ",
    "ASK_UZI_RULE",
  ]),
  message: z.string(),
  deduplicated: z.boolean().default(false),
  affectedTaskIds: z.array(z.string()).default([]),
  redirectUrl: z.string().startsWith("/").optional(),
  uziResult: z
    .object({
      verified: z.boolean(),
      isDemoData: z.boolean(),
      university: z.string(),
      regulationYear: z.string(),
      answer: z.string(),
      sourceTitle: z.string().nullable(),
      missingDetails: z.array(z.string()),
    })
    .optional(),
});

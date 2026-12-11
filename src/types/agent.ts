export type IntentType =
  | "ATKT_RECOVERY"
  | "STUDY_PLANNING"
  | "PROGRESS_CHECK"
  | "WEAK_TOPICS"
  | "ARTIFACT_LOOKUP"
  | "UNIVERSITY_RULES"
  | "QBANK_GENERATION"
  | "CONCEPT_DOUBT"
  | "GENERAL_STUDY";

export type ToolStepStatus = "waiting" | "running" | "completed" | "failed";

export interface ToolStepEvent {
  id: string;
  toolName: string;
  label: string;
  status: ToolStepStatus;
  latencyMs?: number;
  summary?: string;
  cacheHit?: boolean;
  error?: string;
}

export type SpecialistName = "UZI" | "KABIR" | "LILIC";

export interface SpecialistHandoffEvent {
  specialist: SpecialistName;
  title: string;
  reason: string;
  status: ToolStepStatus;
  latencyMs?: number;
  summary?: string;
}

export type ActionCardType =
  "SCHEDULE_REVISION" | "OPEN_PLUTO_NOTE" | "OPEN_KABIR_PACK" | "START_QUIZ" | "ASK_UZI_RULE";

export interface ActionCardPayload {
  id: string;
  type: ActionCardType;
  title: string;
  subtitle: string;
  ctaLabel: string;
  badge?: string;
  metadata: {
    subjectId?: string;
    subjectName?: string;
    moduleId?: string;
    moduleName?: string;
    artifactId?: string;
    deepLink?: string;
    durationMinutes?: number;
    sessionsCount?: number;
    priority?: "CRITICAL" | "HIGH" | "MEDIUM" | "LOW";
    questionCount?: number;
    difficulty?: string;
    idempotencyKey?: string;
    ruleQuestion?: string;
  };
  executed?: boolean;
  executedResultLabel?: string;
}

export interface GroundedEvidenceItem {
  id: string;
  label: string;
  value: string;
  sourceTool: string;
  recordId?: string;
}

export interface AssistantMessageMetadata {
  toolSteps: ToolStepEvent[];
  specialistHandoffs: SpecialistHandoffEvent[];
  evidence: GroundedEvidenceItem[];
  actionCards: ActionCardPayload[];
  aiMode: "mock" | "live";
  providerLabel: string;
  fallbackTriggered: boolean;
  traceId?: string;
}

export type StreamServerEvent =
  | { type: "meta"; conversationId: string; userMessageId: string; requestId: string }
  | { type: "tool_status"; step: ToolStepEvent }
  | { type: "specialist_handoff"; handoff: SpecialistHandoffEvent }
  | { type: "text_delta"; delta: string }
  | { type: "evidence"; items: GroundedEvidenceItem[] }
  | { type: "action_cards"; cards: ActionCardPayload[] }
  | {
      type: "trace";
      traceId: string;
      assistantMessageId: string;
      fallbackTriggered: boolean;
      aiMode: "mock" | "live";
      providerLabel: string;
    }
  | { type: "error"; message: string };

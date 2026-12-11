import type { ActionCardType, AssistantMessageMetadata } from "./agent";
import type { StudentSnapshotPayload, StudentSummary } from "./student";
import type { AgentTraceRecord } from "./trace";

export interface PersonasApiResponse {
  personas: StudentSummary[];
  activeSnapshot: StudentSnapshotPayload;
}

export interface ConversationMessageDto {
  id: string;
  role: "USER" | "ASSISTANT" | "SYSTEM";
  content: string;
  metadata: AssistantMessageMetadata | null;
  trace: AgentTraceRecord | null;
  createdAt: string;
}

export interface ConversationSummaryDto {
  id: string;
  studentId: string;
  title: string;
  defaultSubjectId: string | null;
  updatedAt: string;
  messageCount: number;
}

export interface ActionExecutionRequest {
  studentId: string;
  actionType:
    | ActionCardType
    | "COMPLETE_TASK"
    | "REOPEN_TASK"
    | "RESCHEDULE_TASK"
    | "CANCEL_TASK"
    | "UNDO_TASK";
  payload: Record<string, unknown>;
}

export interface ActionExecutionResponse {
  ok: boolean;
  message: string;
  redirectUrl?: string;
  deduplicated?: boolean;
  affectedTaskIds?: string[];
  snapshot?: StudentSnapshotPayload;
}

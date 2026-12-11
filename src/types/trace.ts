import type { SpecialistName } from "./agent";

export interface TokenUsageRecord {
  promptTokens: number;
  completionTokens: number;
  totalTokens: number;
}

export interface ToolTraceEntry {
  toolName: string;
  arguments: Record<string, unknown>;
  status: "completed" | "failed";
  startedAt: string;
  endedAt: string;
  latencyMs: number;
  outputSummary: string;
  cacheHit: boolean;
  error?: string;
}

export interface SpecialistTraceEntry {
  specialist: SpecialistName;
  reason: string;
  inputSummary: string;
  status: "completed" | "failed";
  latencyMs: number;
  resultSummary: string;
}

export interface AgentTraceRecord {
  id: string;
  requestId: string;
  studentId: string;
  conversationId: string | null;
  messageId: string | null;
  toolsCalled: ToolTraceEntry[];
  specialistHandoffs: SpecialistTraceEntry[];
  totalLatencyMs: number;
  tokenUsage: TokenUsageRecord | null;
  estimatedCostUsd: number | null;
  primaryProvider: string;
  fallbackProvider: string | null;
  fallbackTriggered: boolean;
  fallbackReason: string | null;
  cacheHit: boolean;
  aiMode: "mock" | "live";
  status: "SUCCESS" | "PARTIAL" | "ERROR";
  errorMessage: string | null;
  createdAt: string;
}

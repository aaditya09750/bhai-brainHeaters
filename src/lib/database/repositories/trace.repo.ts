import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/database/prisma";
import type { SpecialistTraceEntry, TokenUsageRecord, ToolTraceEntry } from "@/types/trace";

export async function saveAgentTrace(params: {
  requestId: string;
  studentId: string;
  conversationId?: string | null;
  messageId?: string | null;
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
  errorMessage?: string | null;
}) {
  return prisma.agentTrace.create({
    data: {
      requestId: params.requestId,
      studentId: params.studentId,
      conversationId: params.conversationId ?? null,
      messageId: params.messageId ?? null,
      toolsCalled: params.toolsCalled as unknown as Prisma.InputJsonValue,
      specialistHandoffs: params.specialistHandoffs as unknown as Prisma.InputJsonValue,
      totalLatencyMs: params.totalLatencyMs,
      tokenUsage: params.tokenUsage
        ? (params.tokenUsage as unknown as Prisma.InputJsonValue)
        : undefined,
      estimatedCostUsd: params.estimatedCostUsd,
      primaryProvider: params.primaryProvider,
      fallbackProvider: params.fallbackProvider,
      fallbackTriggered: params.fallbackTriggered,
      fallbackReason: params.fallbackReason,
      cacheHit: params.cacheHit,
      aiMode: params.aiMode,
      status: params.status,
      errorMessage: params.errorMessage ?? null,
    },
  });
}

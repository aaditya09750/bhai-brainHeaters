import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/database/prisma";
import type { AssistantMessageMetadata } from "@/types/agent";
import type { ConversationMessageDto, ConversationSummaryDto } from "@/types/api";
import type { AgentTraceRecord } from "@/types/trace";

export async function listConversationsForStudent(
  studentId: string
): Promise<ConversationSummaryDto[]> {
  const rows = await prisma.conversation.findMany({
    where: { studentId },
    include: { _count: { select: { messages: true } } },
    orderBy: { updatedAt: "desc" },
  });

  return rows.map((c) => ({
    id: c.id,
    studentId: c.studentId,
    title: c.title,
    defaultSubjectId: c.defaultSubjectId,
    updatedAt: c.updatedAt.toISOString(),
    messageCount: c._count.messages,
  }));
}

export async function createConversationForStudent(params: {
  studentId: string;
  title?: string;
  defaultSubjectId?: string | null;
}) {
  return prisma.conversation.create({
    data: {
      studentId: params.studentId,
      title: params.title?.trim() || "New Study Session",
      defaultSubjectId: params.defaultSubjectId ?? null,
    },
  });
}

export async function getConversationMessagesForStudent(
  studentId: string,
  conversationId: string
): Promise<{
  conversation: { id: string; title: string; studentId: string; defaultSubjectId: string | null };
  messages: ConversationMessageDto[];
} | null> {
  const conv = await prisma.conversation.findFirst({
    where: { id: conversationId, studentId },
    include: {
      messages: {
        orderBy: { createdAt: "asc" },
        include: { trace: true },
      },
    },
  });

  if (!conv) return null;

  return {
    conversation: {
      id: conv.id,
      title: conv.title,
      studentId: conv.studentId,
      defaultSubjectId: conv.defaultSubjectId,
    },
    messages: conv.messages.map((m) => ({
      id: m.id,
      role: m.role,
      content: m.content,
      metadata: (m.metadata as AssistantMessageMetadata | null) ?? null,
      trace: m.trace
        ? ({
            id: m.trace.id,
            requestId: m.trace.requestId,
            studentId: m.trace.studentId,
            conversationId: m.trace.conversationId,
            messageId: m.trace.messageId,
            toolsCalled: Array.isArray(m.trace.toolsCalled)
              ? (m.trace.toolsCalled as unknown as AgentTraceRecord["toolsCalled"])
              : [],
            specialistHandoffs: Array.isArray(m.trace.specialistHandoffs)
              ? (m.trace.specialistHandoffs as unknown as AgentTraceRecord["specialistHandoffs"])
              : [],
            totalLatencyMs: m.trace.totalLatencyMs,
            tokenUsage: (m.trace.tokenUsage as AgentTraceRecord["tokenUsage"]) ?? null,
            estimatedCostUsd: m.trace.estimatedCostUsd,
            primaryProvider: m.trace.primaryProvider,
            fallbackProvider: m.trace.fallbackProvider,
            fallbackTriggered: m.trace.fallbackTriggered,
            fallbackReason: m.trace.fallbackReason,
            cacheHit: m.trace.cacheHit,
            aiMode: m.trace.aiMode === "live" ? "live" : "mock",
            status: m.trace.status,
            errorMessage: m.trace.errorMessage,
            createdAt: m.trace.createdAt.toISOString(),
          } satisfies AgentTraceRecord)
        : null,
      createdAt: m.createdAt.toISOString(),
    })),
  };
}

export async function renameConversationForStudent(
  studentId: string,
  conversationId: string,
  title: string
) {
  const existing = await prisma.conversation.findFirst({
    where: { id: conversationId, studentId },
    select: { id: true },
  });
  if (!existing) return null;

  return prisma.conversation.update({
    where: { id: existing.id },
    data: { title: title.trim().slice(0, 120) },
  });
}

export async function appendChatMessage(params: {
  conversationId: string;
  role: "USER" | "ASSISTANT" | "SYSTEM";
  content: string;
  metadata?: AssistantMessageMetadata | null;
}) {
  const msg = await prisma.chatMessage.create({
    data: {
      conversationId: params.conversationId,
      role: params.role,
      content: params.content,
      metadata: params.metadata ? (params.metadata as unknown as Prisma.InputJsonValue) : undefined,
    },
  });

  await prisma.conversation.update({
    where: { id: params.conversationId },
    data: { updatedAt: new Date() },
  });

  return msg;
}

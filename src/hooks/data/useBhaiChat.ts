"use client";

import { useCallback, useState } from "react";
import { mapDtoToUiMessages, type UiChatMessage } from "@/components/chat/ChatWorkspace";
import type { StreamServerEvent } from "@/types/agent";
import type { ConversationMessageDto } from "@/types/api";
import type { AgentTraceRecord } from "@/types/trace";

export function useBhaiChat(params: {
  studentId: string;
  studentSlug: string;
  selectedSubject: string;
  initialAiMode: "mock" | "live";
  onRefreshSnapshot: (slug: string) => Promise<void>;
  onLoadConversations: (studentId: string) => Promise<void>;
}) {
  const [activeConversationId, setActiveConversationId] = useState<string | null>(null);
  const [messages, setMessages] = useState<UiChatMessage[]>([]);
  const [tracesById, setTracesById] = useState<Record<string, AgentTraceRecord>>({});
  const [activeTrace, setActiveTrace] = useState<AgentTraceRecord | null>(null);
  const [isStreaming, setIsStreaming] = useState(false);
  const [simulateFallback, setSimulateFallback] = useState(false);
  const [aiModeLabel, setAiModeLabel] = useState<string>(
    params.initialAiMode === "live" ? "Live AI" : "Demo AI Mode"
  );

  const resetChat = useCallback(() => {
    setActiveConversationId(null);
    setMessages([]);
    setActiveTrace(null);
  }, []);

  const loadConversationMessages = useCallback(
    async (studentId: string, conversationId: string) => {
      const res = await fetch(
        `/api/conversations/${encodeURIComponent(conversationId)}?studentId=${encodeURIComponent(studentId)}`
      );
      if (!res.ok) return;
      const data = (await res.json()) as { messages: ConversationMessageDto[] };
      setActiveConversationId(conversationId);
      setMessages(mapDtoToUiMessages(data.messages));

      const traceMap: Record<string, AgentTraceRecord> = {};
      for (const m of data.messages) {
        if (m.trace) traceMap[m.trace.id] = m.trace;
      }
      setTracesById((prev) => ({ ...prev, ...traceMap }));
      const lastTrace = [...data.messages].reverse().find((m) => m.trace)?.trace ?? null;
      if (lastTrace) setActiveTrace(lastTrace);
    },
    []
  );

  const sendMessage = useCallback(
    async (query: string) => {
      if (isStreaming) return;
      const userMsgId = `tmp-user-${Date.now()}`;
      const assistantMsgId = `tmp-ast-${Date.now()}`;

      setMessages((prev) => [
        ...prev,
        { id: userMsgId, role: "USER", content: query, metadata: null },
        {
          id: assistantMsgId,
          role: "ASSISTANT",
          content: "",
          streaming: true,
          metadata: {
            toolSteps: [],
            specialistHandoffs: [],
            evidence: [],
            actionCards: [],
            aiMode: params.initialAiMode,
            providerLabel: simulateFallback ? "Simulating Failover..." : aiModeLabel,
            fallbackTriggered: false,
          },
        },
      ]);
      setIsStreaming(true);

      try {
        const res = await fetch("/api/bhai", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            studentId: params.studentId,
            query,
            conversationId: activeConversationId ?? undefined,
            selectedSubjectName: params.selectedSubject || undefined,
            simulateFallback,
          }),
        });

        if (!res.ok || !res.body) {
          throw new Error("Failed to connect to Bhai orchestrator.");
        }

        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let buffer = "";
        let resolvedConversationId = activeConversationId;

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });

          const frames = buffer.split("\n\n");
          buffer = frames.pop() ?? "";

          for (const frame of frames) {
            const line = frame.trim();
            if (!line.startsWith("data:")) continue;
            const payload = line.slice(5).trim();
            if (payload === "[DONE]") continue;

            const event = JSON.parse(payload) as StreamServerEvent;

            if (event.type === "meta") {
              resolvedConversationId = event.conversationId;
              setActiveConversationId(event.conversationId);
            } else if (event.type === "tool_status") {
              setMessages((prev) =>
                prev.map((m) => {
                  if (m.id !== assistantMsgId || !m.metadata) return m;
                  const existing = m.metadata.toolSteps.some((s) => s.id === event.step.id);
                  const toolSteps = existing
                    ? m.metadata.toolSteps.map((s) => (s.id === event.step.id ? event.step : s))
                    : [...m.metadata.toolSteps, event.step];
                  return { ...m, metadata: { ...m.metadata, toolSteps } };
                })
              );
            } else if (event.type === "specialist_handoff") {
              setMessages((prev) =>
                prev.map((m) => {
                  if (m.id !== assistantMsgId || !m.metadata) return m;
                  const exists = m.metadata.specialistHandoffs.some(
                    (h) => h.specialist === event.handoff.specialist
                  );
                  const specialistHandoffs = exists
                    ? m.metadata.specialistHandoffs.map((h) =>
                        h.specialist === event.handoff.specialist ? event.handoff : h
                      )
                    : [...m.metadata.specialistHandoffs, event.handoff];
                  return { ...m, metadata: { ...m.metadata, specialistHandoffs } };
                })
              );
            } else if (event.type === "text_delta") {
              setMessages((prev) =>
                prev.map((m) =>
                  m.id === assistantMsgId ? { ...m, content: m.content + event.delta } : m
                )
              );
            } else if (event.type === "evidence") {
              setMessages((prev) =>
                prev.map((m) =>
                  m.id === assistantMsgId && m.metadata
                    ? { ...m, metadata: { ...m.metadata, evidence: event.items } }
                    : m
                )
              );
            } else if (event.type === "action_cards") {
              setMessages((prev) =>
                prev.map((m) =>
                  m.id === assistantMsgId && m.metadata
                    ? { ...m, metadata: { ...m.metadata, actionCards: event.cards } }
                    : m
                )
              );
            } else if (event.type === "trace") {
              setAiModeLabel(event.providerLabel);
              setMessages((prev) =>
                prev.map((m) =>
                  m.id === assistantMsgId && m.metadata
                    ? {
                        ...m,
                        streaming: false,
                        metadata: {
                          ...m.metadata,
                          traceId: event.traceId,
                          aiMode: event.aiMode,
                          providerLabel: event.providerLabel,
                          fallbackTriggered: event.fallbackTriggered,
                        },
                      }
                    : m
                )
              );
              if (resolvedConversationId) {
                void loadConversationMessages(params.studentId, resolvedConversationId);
              }
              void params.onLoadConversations(params.studentId);
              void params.onRefreshSnapshot(params.studentSlug);
            } else if (event.type === "error") {
              setMessages((prev) =>
                prev.map((m) =>
                  m.id === assistantMsgId
                    ? { ...m, streaming: false, content: `Error: ${event.message}` }
                    : m
                )
              );
            }
          }
        }
      } catch (err) {
        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantMsgId
              ? {
                  ...m,
                  streaming: false,
                  content: err instanceof Error ? err.message : "Something went wrong.",
                }
              : m
          )
        );
      } finally {
        setIsStreaming(false);
      }
    },
    [
      isStreaming,
      params,
      activeConversationId,
      simulateFallback,
      aiModeLabel,
      loadConversationMessages,
    ]
  );

  return {
    activeConversationId,
    messages,
    tracesById,
    activeTrace,
    setActiveTrace,
    isStreaming,
    simulateFallback,
    setSimulateFallback,
    aiModeLabel,
    resetChat,
    loadConversationMessages,
    sendMessage,
  };
}

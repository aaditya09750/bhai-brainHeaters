"use client";

import { useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  Bot,
  Bug,
  Check,
  Copy,
  Database,
  Loader2,
  RotateCcw,
  Send,
  Sparkles,
  Wrench,
} from "lucide-react";
import { ActionCardList } from "@/components/action-cards/ActionCardList";
import { MarkdownContent } from "@/components/chat/MarkdownContent";
import { PanelCard } from "@/components/ui/Primitives";
import { STARTER_PROMPTS, formatStarterPrompt } from "@/lib/constants/grading";
import { cn } from "@/lib/utils/cn";
import type {
  ActionCardPayload,
  AssistantMessageMetadata,
  SpecialistHandoffEvent,
  ToolStepEvent,
} from "@/types/agent";
import type { ConversationMessageDto } from "@/types/api";
import type { StudentSummary, SubjectProgressSummary } from "@/types/student";

export interface UiChatMessage {
  id: string;
  role: "USER" | "ASSISTANT" | "SYSTEM";
  content: string;
  metadata: AssistantMessageMetadata | null;
  streaming?: boolean;
}

interface ChatWorkspaceProps {
  student: StudentSummary;
  subjects: SubjectProgressSummary[];
  selectedSubjectName: string;
  onSelectSubjectName: (name: string) => void;
  messages: UiChatMessage[];
  isStreaming: boolean;
  onSendMessage: (query: string) => void;
  onRetryLast: () => void;
  onExecuteCard: (card: ActionCardPayload) => Promise<{
    ok: boolean;
    message: string;
    redirectUrl?: string;
    deduplicated?: boolean;
  }>;
  onInspectTrace: (traceId?: string) => void;
  showDevControls: boolean;
}

export function mapDtoToUiMessages(dtos: ConversationMessageDto[]): UiChatMessage[] {
  return dtos.map((d) => ({
    id: d.id,
    role: d.role,
    content: d.content,
    metadata: d.metadata ? { ...d.metadata, traceId: d.trace?.id ?? d.metadata.traceId } : null,
  }));
}

export function ChatWorkspace({
  student,
  subjects,
  selectedSubjectName,
  onSelectSubjectName,
  messages,
  isStreaming,
  onSendMessage,
  onRetryLast,
  onExecuteCard,
  onInspectTrace,
  showDevControls,
}: ChatWorkspaceProps) {
  const [input, setInput] = useState("");
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  const firstName = student.name.split(" ")[0] ?? student.name;
  const lastMessageContent = messages[messages.length - 1]?.content;

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length, lastMessageContent]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || isStreaming) return;
    setInput("");
    onSendMessage(trimmed);
  };

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1500);
    } catch {
      // Ignore clipboard permission errors
    }
  };

  return (
    <PanelCard className="flex h-full min-h-[540px] flex-col p-4 sm:p-5">
      {/* Sub-header with subject context */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line/60 pb-3.5">
        <div>
          <h1 className="text-[16px] font-semibold tracking-tight text-white sm:text-[18px]">
            Hey {firstName}! I&apos;m Bhai.
          </h1>
          <p className="mt-0.5 text-[12px] text-muted">
            Your orchestrator across Study Materials, Quizzes, Pluto, Kabir, Lilic &amp; Uzi.
          </p>
        </div>

        <label className="flex items-center gap-2 text-[11px] text-muted">
          <span className="hidden sm:inline">Focus Subject</span>
          <select
            aria-label="Select subject context"
            value={selectedSubjectName}
            onChange={(e) => onSelectSubjectName(e.target.value)}
            className="h-9 rounded-full border border-line bg-[#111111] px-3 text-[12px] font-medium text-white outline-none focus:border-accent"
          >
            {subjects.map((s) => (
              <option key={s.subjectId} value={s.name}>
                {s.name}
                {s.atktStatus ? " (ATKT)" : ""}
              </option>
            ))}
          </select>
        </label>
      </div>

      {/* Scrollable chat feed */}
      <div className="scroll-thin flex-1 space-y-4 overflow-y-auto py-4 pr-1">
        {messages.length === 0 ? (
          <div className="flex h-full flex-col justify-between gap-5">
            <div className="rounded-[18px] border border-line/70 bg-[#121212] p-4">
              <div className="flex items-center gap-2 text-[12px] font-medium text-accent">
                <Sparkles className="h-4 w-4" />
                <span>Grounded Agentic Workspace Ready</span>
              </div>
              <p className="mt-1.5 text-[13px] leading-relaxed text-soft">
                Ask anything about <strong className="text-white">{firstName}&apos;s</strong>{" "}
                progress, weak modules, existing Pluto/Kabir packs, university ATKT rules, or pick
                one of the 6 quick prompts below.
              </p>
            </div>

            <div>
              <p className="mb-2.5 text-[11px] font-semibold uppercase tracking-wider text-muted">
                6 Starter Prompts ({selectedSubjectName})
              </p>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {STARTER_PROMPTS.map((sp) => {
                  const promptText = formatStarterPrompt(sp.template, selectedSubjectName);
                  return (
                    <button
                      key={sp.id}
                      type="button"
                      disabled={isStreaming}
                      onClick={() => onSendMessage(promptText)}
                      className="group flex items-start gap-2 rounded-2xl border border-line bg-[#121212] p-3 text-left text-[12px] text-soft transition-all hover:border-accent/50 hover:bg-panel-2 hover:text-white"
                    >
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-accent/80 group-hover:bg-accent" />
                      <span className="leading-snug">{promptText}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        ) : (
          messages.map((msg, idx) => {
            if (msg.role === "USER") {
              return (
                <div key={msg.id} className="flex justify-end">
                  <div className="max-w-[85%] rounded-2xl rounded-br-sm border border-accent/30 bg-accent/15 px-4 py-2.5 text-[13px] text-white">
                    {msg.content}
                  </div>
                </div>
              );
            }

            const meta = msg.metadata;
            const isLastAssistant = idx === messages.length - 1;

            return (
              <div key={msg.id} className="space-y-2.5">
                {/* Live Tool Steps */}
                {meta && meta.toolSteps.length > 0 && (
                  <div className="rounded-2xl border border-line/70 bg-[#111111] p-3">
                    <div className="mb-2 flex items-center justify-between text-[10px] font-semibold uppercase tracking-wider text-muted">
                      <span className="flex items-center gap-1.5">
                        <Wrench className="h-3 w-3 text-accent" />
                        Backend Tool Execution
                      </span>
                      {meta.providerLabel && (
                        <span className="rounded-full border border-line px-2 py-0.5 font-normal normal-case text-soft">
                          {meta.providerLabel}
                        </span>
                      )}
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {meta.toolSteps.map((step) => (
                        <ToolStepPill key={step.id} step={step} />
                      ))}
                    </div>

                    {meta.specialistHandoffs.length > 0 && (
                      <div className="mt-2.5 space-y-1.5 border-t border-line/60 pt-2">
                        {meta.specialistHandoffs.map((h, hIdx) => (
                          <SpecialistBanner key={`${h.specialist}-${hIdx}`} handoff={h} />
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {/* Streamed Assistant Answer */}
                <div className="rounded-[20px] border border-line/70 bg-[#131313] p-4">
                  <div className="mb-2 flex items-center gap-2 text-[11px] font-medium text-muted">
                    <Bot className="h-3.5 w-3.5 text-accent" />
                    <span>Bhai</span>
                    {msg.streaming && (
                      <span className="inline-flex items-center gap-1 text-lime">
                        <Loader2 className="h-3 w-3 animate-spin" />
                        streaming grounded response...
                      </span>
                    )}
                  </div>

                  {msg.content ? (
                    <MarkdownContent content={msg.content} />
                  ) : (
                    <div className="space-y-2 py-1">
                      <div className="h-3 w-3/4 animate-pulse rounded bg-panel-2" />
                      <div className="h-3 w-1/2 animate-pulse rounded bg-panel-2" />
                    </div>
                  )}

                  {/* Grounded Evidence Chips */}
                  {meta && meta.evidence.length > 0 && !msg.streaming && (
                    <div className="mt-3 border-t border-line/60 pt-2.5">
                      <p className="mb-1.5 flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-muted">
                        <Database className="h-3 w-3 text-up" />
                        Based on your data
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {meta.evidence.map((ev) => (
                          <span
                            key={ev.id}
                            className="inline-flex items-center gap-1 rounded-full border border-line bg-[#0f0f0f] px-2.5 py-0.5 text-[11px] text-soft"
                          >
                            <span className="text-muted">{ev.label}:</span>
                            <span className="font-medium text-white">{ev.value}</span>
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Interactive Action Cards */}
                  {meta && meta.actionCards.length > 0 && !msg.streaming && (
                    <ActionCardList cards={meta.actionCards} onExecuteCard={onExecuteCard} />
                  )}

                  {/* Message footer controls */}
                  {!msg.streaming && msg.content && (
                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-line/50 pt-2.5 text-[11px] text-muted">
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleCopy(msg.id, msg.content)}
                          className="flex items-center gap-1 rounded-full px-2 py-1 transition-colors hover:bg-white/[0.04] hover:text-white"
                        >
                          {copiedId === msg.id ? (
                            <>
                              <Check className="h-3 w-3 text-up" />
                              <span className="text-up">Copied</span>
                            </>
                          ) : (
                            <>
                              <Copy className="h-3 w-3" />
                              <span>Copy</span>
                            </>
                          )}
                        </button>
                        {isLastAssistant && (
                          <button
                            type="button"
                            disabled={isStreaming}
                            onClick={onRetryLast}
                            className="flex items-center gap-1 rounded-full px-2 py-1 transition-colors hover:bg-white/[0.04] hover:text-white"
                          >
                            <RotateCcw className="h-3 w-3" />
                            <span>Retry</span>
                          </button>
                        )}
                      </div>

                      {showDevControls && meta?.traceId && (
                        <button
                          type="button"
                          onClick={() => onInspectTrace(meta.traceId)}
                          className="flex items-center gap-1 rounded-full border border-line bg-[#0f0f0f] px-2.5 py-1 text-[11px] font-medium text-lime transition-colors hover:border-lime/40"
                        >
                          <Bug className="h-3 w-3" />
                          <span>Inspect Trace</span>
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </div>
            );
          })
        )}
        <div ref={bottomRef} />
      </div>

      {/* Compact prompt strip when conversation is active */}
      {messages.length > 0 && (
        <div className="scroll-thin mb-2 flex items-center gap-1.5 overflow-x-auto pb-1">
          {STARTER_PROMPTS.map((sp) => {
            const promptText = formatStarterPrompt(sp.template, selectedSubjectName);
            return (
              <button
                key={sp.id}
                type="button"
                disabled={isStreaming}
                onClick={() => onSendMessage(promptText)}
                className="shrink-0 rounded-full border border-line bg-[#111111] px-2.5 py-1 text-[11px] text-soft transition-colors hover:border-accent/50 hover:text-white disabled:opacity-50"
              >
                {promptText}
              </button>
            );
          })}
        </div>
      )}

      {/* Composer */}
      <form onSubmit={handleSubmit} className="flex items-center gap-2 pt-1">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          disabled={isStreaming}
          placeholder={`Ask Bhai about ${selectedSubjectName}, weak modules, or ATKT rules...`}
          className="h-11 min-w-0 flex-1 rounded-full border border-line bg-[#101010] px-4 text-[13px] text-white placeholder:text-muted outline-none transition-colors focus:border-accent/70"
        />
        <button
          type="submit"
          disabled={isStreaming || !input.trim()}
          aria-label="Send message"
          className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-accent text-[#171717] transition-all hover:bg-accent-hover disabled:opacity-40"
        >
          {isStreaming ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Send className="h-4 w-4" strokeWidth={2.2} />
          )}
        </button>
      </form>
    </PanelCard>
  );
}

function ToolStepPill({ step }: { step: ToolStepEvent }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px]",
        step.status === "completed" && "border-up/30 bg-up/[0.08] text-soft",
        step.status === "running" && "border-lime/40 bg-lime/[0.08] text-lime",
        step.status === "waiting" && "border-line bg-panel text-muted",
        step.status === "failed" && "border-down/40 bg-down/[0.1] text-down"
      )}
    >
      {step.status === "completed" && <Check className="h-3 w-3 text-up" strokeWidth={2.5} />}
      {step.status === "running" && (
        <span className="relative flex h-2 w-2">
          <span className="ping-soft absolute inset-0 rounded-full bg-lime" />
          <span className="relative h-2 w-2 rounded-full bg-lime" />
        </span>
      )}
      {step.status === "waiting" && <span className="h-1.5 w-1.5 rounded-full bg-muted" />}
      {step.status === "failed" && <AlertCircle className="h-3 w-3 text-down" />}
      <span>{step.label}</span>
      {step.latencyMs !== undefined && (
        <span className="tabular-nums text-[10px] text-muted">{step.latencyMs}ms</span>
      )}
      {step.cacheHit && (
        <span className="rounded bg-lime/15 px-1 text-[9px] font-semibold text-lime">CACHE</span>
      )}
    </span>
  );
}

function SpecialistBanner({ handoff }: { handoff: SpecialistHandoffEvent }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-accent/30 bg-accent/[0.07] px-3 py-1.5 text-[11px]">
      <div className="flex items-center gap-2">
        <span className="rounded-full bg-accent px-2 py-0.5 text-[10px] font-semibold text-[#171717]">
          {handoff.specialist}
        </span>
        <span className="font-medium text-white">{handoff.title}</span>
      </div>
      {handoff.summary && <span className="text-soft">{handoff.summary}</span>}
    </div>
  );
}

"use client";

import { useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  ArrowUp,
  BookMarked,
  BookOpen,
  Bug,
  CalendarRange,
  Check,
  Clock,
  Compass,
  Copy,
  Database,
  Loader2,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  TrendingDown,
  Wrench,
} from "lucide-react";
import { ActionCardList } from "@/components/action-cards/ActionCardList";
import { MarkdownContent } from "@/components/chat/MarkdownContent";
import { BhaiMark, PanelCard, SelectMenu, type SelectMenuOption } from "@/components/ui";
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

const PROMPT_META: Record<string, { label: string; icon: typeof CalendarRange }> = {
  "plan-3-days": { label: "3-Day Schedule", icon: CalendarRange },
  "what-to-study": { label: "Next Focus", icon: Compass },
  "how-much-to-study": { label: "Workload", icon: Clock },
  "clear-atkt": { label: "ATKT Rescue", icon: ShieldAlert },
  "weakest-cross-subject": { label: "Weakest Gaps", icon: TrendingDown },
  "existing-artifacts": { label: "Saved Resources", icon: BookMarked },
};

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
  const [promptsOpen, setPromptsOpen] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);
  const promptsRef = useRef<HTMLDivElement>(null);

  const firstName = student.name.split(" ")[0] ?? student.name;
  const lastMessageContent = messages[messages.length - 1]?.content;

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length, lastMessageContent]);

  useEffect(() => {
    if (!promptsOpen) return;
    const onPointerDown = (e: PointerEvent) => {
      if (promptsRef.current && !promptsRef.current.contains(e.target as Node)) {
        setPromptsOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setPromptsOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("keydown", onKey);
    };
  }, [promptsOpen]);

  const subjectOptions: SelectMenuOption[] = subjects.map((s) => ({
    value: s.name,
    label: s.name,
    description: `${s.completionPercent}% notes · ${s.remainingPages}p left`,
    badge: s.atktStatus ? "ATKT" : s.daysRemaining !== null ? `${s.daysRemaining}d` : undefined,
    badgeTone: s.atktStatus ? "accent" : "muted",
    icon: <BookOpen className="h-3.5 w-3.5" />,
  }));

  const activeSubjectObj =
    subjects.find((s) => s.name === selectedSubjectName) ?? subjects[0] ?? null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || isStreaming) return;
    setInput("");
    setPromptsOpen(false);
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
    <PanelCard className="flex min-h-[calc(100dvh-136px)] flex-1 flex-col overflow-hidden p-0 sm:min-h-[540px] sm:p-0 lg:h-full lg:min-h-0">
      {/* Compact Header */}
      <div className="flex items-center justify-between gap-2 border-b border-white/[0.06] px-3.5 py-2.5 sm:px-5 sm:py-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h1 className="truncate text-[14px] font-semibold tracking-tight text-white sm:text-[16px]">
              Chat with Bhai
            </h1>
            <span className="hidden text-[11px] text-muted sm:inline">· {student.university}</span>
          </div>
        </div>

        <SelectMenu
          ariaLabel="Focus subject"
          prefixLabel="Subject:"
          value={selectedSubjectName}
          options={subjectOptions}
          onChange={onSelectSubjectName}
          align="right"
          triggerClassName="h-8 max-w-[165px] px-2.5 text-[11px] sm:h-9 sm:max-w-none sm:px-3.5 sm:text-[12px]"
        />
      </div>

      {/* Scrollable Feed or Centered Welcome */}
      {messages.length === 0 ? (
        <div className="scroll-thin flex flex-1 flex-col items-center justify-center overflow-y-auto px-4 py-6 sm:px-6">
          <div className="w-full max-w-[660px] space-y-6">
            <div className="text-center">
              <div className="mx-auto mb-3 grid h-11 w-11 place-items-center rounded-2xl border border-white/[0.08] bg-[#111111] shadow-[inset_0_1px_0_rgba(255,255,255,0.05)]">
                <BhaiMark className="h-6 w-6" />
              </div>
              <h2 className="text-[22px] font-medium tracking-[-0.02em] text-white sm:text-[26px]">
                Hey {firstName}, what&apos;s our target?
              </h2>
              {activeSubjectObj && (
                <p className="mt-1.5 text-[12px] text-muted">
                  Active focus:{" "}
                  <span className="font-medium text-soft">{activeSubjectObj.name}</span> ·{" "}
                  <span className="tabular-nums">{activeSubjectObj.completionPercent}%</span> read ·{" "}
                  <span className="tabular-nums">{activeSubjectObj.remainingPages}</span> pages left
                  {activeSubjectObj.daysRemaining !== null && (
                    <> · exam in {activeSubjectObj.daysRemaining}d</>
                  )}
                </p>
              )}
            </div>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {STARTER_PROMPTS.map((sp) => {
                const promptText = formatStarterPrompt(sp.template, selectedSubjectName);
                const meta = PROMPT_META[sp.id] ?? { label: "Quick Prompt", icon: Sparkles };
                const Icon = meta.icon;
                return (
                  <button
                    key={sp.id}
                    type="button"
                    disabled={isStreaming}
                    onClick={() => onSendMessage(promptText)}
                    className="group flex items-start gap-3 rounded-2xl border border-white/[0.07] bg-[#101010] p-3.5 text-left transition-all hover:border-accent/40 hover:bg-white/[0.03]"
                  >
                    <span className="grid h-8 w-8 shrink-0 place-items-center rounded-xl border border-white/[0.07] bg-panel text-soft transition-colors group-hover:border-accent/35 group-hover:text-accent">
                      <Icon className="h-3.5 w-3.5" strokeWidth={1.8} />
                    </span>
                    <div className="min-w-0">
                      <p className="text-[10px] font-semibold uppercase tracking-wider text-muted group-hover:text-accent">
                        {meta.label}
                      </p>
                      <p className="mt-0.5 text-[12px] leading-snug text-soft group-hover:text-white">
                        {promptText}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      ) : (
        <div className="scroll-thin flex-1 min-h-0 space-y-5 overflow-y-auto px-4 py-4 sm:px-5">
          {messages.map((msg, idx) => {
            if (msg.role === "USER") {
              return (
                <div key={msg.id} className="flex justify-end">
                  <div className="max-w-[82%] rounded-2xl rounded-br-sm border border-accent/25 bg-accent/12 px-4 py-2.5 text-[13px] leading-relaxed text-white">
                    {msg.content}
                  </div>
                </div>
              );
            }

            const meta = msg.metadata;
            const isLastAssistant = idx === messages.length - 1;

            return (
              <div key={msg.id} className="space-y-2.5">
                {meta && meta.toolSteps.length > 0 && (
                  <div className="rounded-2xl border border-white/[0.06] bg-[#101010] px-3.5 py-2.5">
                    <div className="mb-2 flex items-center justify-between text-[10px] font-medium text-muted">
                      <span className="flex items-center gap-1.5">
                        <Wrench className="h-3 w-3 text-accent" />
                        Tool Execution
                      </span>
                      {meta.providerLabel && (
                        <span className="rounded-full bg-white/[0.05] px-2 py-0.5 text-[10px] text-soft">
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
                      <div className="mt-2 space-y-1.5 border-t border-white/[0.06] pt-2">
                        {meta.specialistHandoffs.map((h, hIdx) => (
                          <SpecialistBanner key={`${h.specialist}-${hIdx}`} handoff={h} />
                        ))}
                      </div>
                    )}
                  </div>
                )}

                <div className="rounded-[20px] border border-white/[0.06] bg-[#111111] p-4 sm:p-5">
                  <div className="mb-2.5 flex items-center gap-2 text-[11px] font-medium text-muted">
                    <BhaiMark className="h-3.5 w-3.5" />
                    <span className="text-soft">Bhai</span>
                    {msg.streaming && (
                      <span className="inline-flex items-center gap-1 text-lime">
                        <Loader2 className="h-3 w-3 animate-spin" />
                        streaming...
                      </span>
                    )}
                  </div>

                  <div className="max-w-[68ch]">
                    {msg.content ? (
                      <MarkdownContent content={msg.content} />
                    ) : (
                      <div className="space-y-2 py-1">
                        <div className="h-3 w-3/4 animate-pulse rounded bg-panel-2" />
                        <div className="h-3 w-1/2 animate-pulse rounded bg-panel-2" />
                      </div>
                    )}
                  </div>

                  {meta && meta.evidence.length > 0 && !msg.streaming && (
                    <div className="mt-3.5 border-t border-white/[0.06] pt-2.5">
                      <p className="mb-1.5 flex items-center gap-1 text-[10px] font-medium text-muted">
                        <Database className="h-3 w-3 text-up" />
                        Based on your data
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {meta.evidence.map((ev) => (
                          <span
                            key={ev.id}
                            className="inline-flex items-center gap-1 rounded-full border border-white/[0.06] bg-white/[0.03] px-2.5 py-0.5 text-[11px] text-soft"
                          >
                            <span className="text-muted">{ev.label}:</span>
                            <span className="font-medium text-white">{ev.value}</span>
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {meta && meta.actionCards.length > 0 && !msg.streaming && (
                    <ActionCardList cards={meta.actionCards} onExecuteCard={onExecuteCard} />
                  )}

                  {!msg.streaming && msg.content && (
                    <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.06] pt-2.5 text-[11px] text-muted">
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleCopy(msg.id, msg.content)}
                          className="flex items-center gap-1 rounded-full px-2.5 py-1 transition-colors hover:bg-white/[0.05] hover:text-white"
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
                            className="flex items-center gap-1 rounded-full px-2.5 py-1 transition-colors hover:bg-white/[0.05] hover:text-white"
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
                          className="flex items-center gap-1.5 rounded-full border border-white/[0.08] bg-panel px-2.5 py-1 text-[11px] font-medium text-lime transition-colors hover:border-lime/40"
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
          })}
          <div ref={bottomRef} />
        </div>
      )}

      {/* Sleek Integrated Composer */}
      <div className="relative shrink-0 border-t border-white/[0.06] bg-[#111111]/70 p-3 sm:px-5 sm:py-3.5">
        {promptsOpen && (
          <div
            ref={promptsRef}
            className="absolute bottom-full left-3 right-3 z-30 mb-2 rounded-2xl border border-white/[0.08] bg-[#131313]/95 p-2 shadow-2xl backdrop-blur-xl sm:left-5 sm:right-auto sm:w-[420px]"
          >
            <p className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-muted">
              Starter Prompts ({selectedSubjectName})
            </p>
            <div className="mt-1 space-y-0.5">
              {STARTER_PROMPTS.map((sp) => {
                const promptText = formatStarterPrompt(sp.template, selectedSubjectName);
                return (
                  <button
                    key={sp.id}
                    type="button"
                    disabled={isStreaming}
                    onClick={() => {
                      setPromptsOpen(false);
                      onSendMessage(promptText);
                    }}
                    className="flex w-full items-start gap-2 rounded-xl px-2.5 py-2 text-left text-[12px] leading-snug text-soft transition-colors hover:bg-white/[0.05] hover:text-white"
                  >
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-accent" />
                    <span className="line-clamp-2 whitespace-normal">{promptText}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <form
          onSubmit={handleSubmit}
          className="flex items-center gap-2 rounded-full border border-white/[0.08] bg-[#0c0c0c] p-1.5 transition-colors focus-within:border-accent/50"
        >
          <button
            type="button"
            aria-label="Quick starter prompts"
            aria-expanded={promptsOpen}
            onClick={() => setPromptsOpen((o) => !o)}
            className={cn(
              "flex h-9 shrink-0 items-center gap-1.5 rounded-full px-3 text-[11px] font-medium transition-colors",
              promptsOpen
                ? "bg-accent/15 text-accent"
                : "bg-white/[0.04] text-soft hover:bg-white/[0.08] hover:text-white"
            )}
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Prompts</span>
          </button>

          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            disabled={isStreaming}
            placeholder={`Ask Bhai about ${selectedSubjectName}, weak topics, or ATKT rules...`}
            className="h-9 min-w-0 flex-1 bg-transparent px-2 text-[13px] text-white placeholder:text-muted outline-none"
          />

          <button
            type="submit"
            disabled={isStreaming || !input.trim()}
            aria-label="Send message"
            className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-accent text-[#141414] transition-all hover:bg-accent-hover disabled:opacity-35"
          >
            {isStreaming ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <ArrowUp className="h-4 w-4" strokeWidth={2.4} />
            )}
          </button>
        </form>
      </div>
    </PanelCard>
  );
}

function ToolStepPill({ step }: { step: ToolStepEvent }) {
  return (
    <span
      className={cn(
        "inline-flex max-w-full flex-wrap items-center gap-1.5 rounded-2xl border px-2.5 py-1 text-left text-[11px] leading-snug sm:rounded-full sm:py-0.5",
        step.status === "completed" && "border-up/25 bg-up/[0.07] text-soft",
        step.status === "running" && "border-lime/35 bg-lime/[0.07] text-lime",
        step.status === "waiting" && "border-white/[0.06] bg-panel text-muted",
        step.status === "failed" && "border-down/35 bg-down/[0.08] text-down"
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
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-accent/[0.07] px-3 py-1.5 text-[11px]">
      <div className="flex items-center gap-2">
        <span className="rounded-full bg-accent px-2 py-0.5 text-[10px] font-semibold text-[#141414]">
          {handoff.specialist}
        </span>
        <span className="font-medium text-white">{handoff.title}</span>
      </div>
      {handoff.summary && <span className="text-soft">{handoff.summary}</span>}
    </div>
  );
}

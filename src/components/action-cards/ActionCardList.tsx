"use client";

import { useState } from "react";
import {
  AlertCircle,
  ArrowUpRight,
  BookOpen,
  CalendarPlus,
  CheckCircle2,
  FileQuestion,
  Loader2,
  Play,
  Scale,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { cn } from "@/lib/utils/cn";
import type { ActionCardPayload } from "@/types/agent";

interface ActionCardListProps {
  cards: ActionCardPayload[];
  onExecuteCard: (card: ActionCardPayload) => Promise<{
    ok: boolean;
    message: string;
    redirectUrl?: string;
    deduplicated?: boolean;
  }>;
}

export function ActionCardList({ cards, onExecuteCard }: ActionCardListProps) {
  const router = useRouter();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [statusMap, setStatusMap] = useState<Record<string, { ok: boolean; label: string }>>({});

  if (cards.length === 0) return null;

  const handleTrigger = async (card: ActionCardPayload) => {
    if (busyId) return;
    setBusyId(card.id);
    try {
      const res = await onExecuteCard(card);
      setStatusMap((prev) => ({
        ...prev,
        [card.id]: {
          ok: res.ok,
          label: res.deduplicated ? "Already in My Plan" : res.message,
        },
      }));
      if (res.ok && res.redirectUrl) {
        router.push(res.redirectUrl);
      }
    } catch (err) {
      setStatusMap((prev) => ({
        ...prev,
        [card.id]: {
          ok: false,
          label: err instanceof Error ? err.message : "Action failed",
        },
      }));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
      {cards.map((card) => {
        const state = statusMap[card.id];
        const isBusy = busyId === card.id;
        const isSchedule = card.type === "SCHEDULE_REVISION";
        const Icon =
          card.type === "SCHEDULE_REVISION"
            ? CalendarPlus
            : card.type === "OPEN_PLUTO_NOTE"
              ? BookOpen
              : card.type === "OPEN_KABIR_PACK"
                ? FileQuestion
                : card.type === "START_QUIZ"
                  ? Play
                  : Scale;

        return (
          <div
            key={card.id}
            className={cn(
              "flex flex-col justify-between gap-2.5 rounded-2xl border p-3 transition-colors",
              state?.ok
                ? "border-up/35 bg-up/[0.05]"
                : "border-white/[0.07] bg-[#101010] hover:border-white/[0.14]"
            )}
          >
            <div className="flex items-start gap-2.5">
              <span
                className={cn(
                  "grid h-8 w-8 shrink-0 place-items-center rounded-xl border",
                  isSchedule
                    ? "border-accent/35 bg-accent/15 text-accent"
                    : "border-white/[0.07] bg-panel text-soft"
                )}
              >
                <Icon className="h-3.5 w-3.5" strokeWidth={1.8} />
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <p className="truncate text-[12px] font-semibold text-white">{card.title}</p>
                </div>
                <p className="mt-0.5 line-clamp-2 text-[11px] leading-snug text-muted">
                  {card.subtitle}
                </p>
              </div>
            </div>

            {state ? (
              <p
                className={cn(
                  "flex items-center gap-1.5 text-[11px] font-medium",
                  state.ok ? "text-up" : "text-down"
                )}
              >
                {state.ok ? (
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                ) : (
                  <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                )}
                <span className="truncate">{state.label}</span>
              </p>
            ) : (
              <button
                type="button"
                disabled={isBusy}
                onClick={() => handleTrigger(card)}
                className={cn(
                  "flex h-8 w-full items-center justify-center gap-1.5 rounded-full text-[11px] font-semibold transition-all",
                  isSchedule
                    ? "bg-accent text-[#141414] hover:bg-accent-hover"
                    : "border border-white/[0.08] bg-panel text-soft hover:border-white/[0.18] hover:text-white"
                )}
              >
                {isBusy ? (
                  <>
                    <Loader2 className="h-3 w-3 animate-spin" />
                    <span>Executing...</span>
                  </>
                ) : (
                  <>
                    <span>{card.ctaLabel}</span>
                    {!isSchedule && <ArrowUpRight className="h-3 w-3 opacity-70" />}
                  </>
                )}
              </button>
            )}
          </div>
        );
      })}
    </div>
  );
}

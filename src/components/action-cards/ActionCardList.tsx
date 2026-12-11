"use client";

import { useState } from "react";
import {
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
    <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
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
              "flex flex-col justify-between gap-2.5 rounded-[18px] border p-3.5 transition-colors",
              state?.ok
                ? "border-up/40 bg-up/[0.06]"
                : "border-line bg-[#111111] hover:border-[#3d3d3d]"
            )}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex min-w-0 items-start gap-2.5">
                <span
                  className={cn(
                    "grid h-8 w-8 shrink-0 place-items-center rounded-xl border",
                    isSchedule
                      ? "border-accent/40 bg-accent/15 text-accent"
                      : "border-line bg-panel text-soft"
                  )}
                >
                  <Icon className="h-4 w-4" strokeWidth={1.8} />
                </span>
                <div className="min-w-0">
                  <p className="text-[12px] font-semibold leading-snug text-white">{card.title}</p>
                  <p className="mt-0.5 text-[11px] leading-snug text-muted">{card.subtitle}</p>
                </div>
              </div>
              {card.badge && (
                <span className="shrink-0 rounded-full border border-line bg-panel px-2 py-0.5 text-[10px] font-medium text-soft">
                  {card.badge}
                </span>
              )}
            </div>

            {state ? (
              <p
                className={cn(
                  "flex items-center gap-1.5 text-[11px] font-medium",
                  state.ok ? "text-up" : "text-down"
                )}
              >
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                <span>{state.label}</span>
              </p>
            ) : (
              <button
                type="button"
                disabled={isBusy}
                onClick={() => handleTrigger(card)}
                className={cn(
                  "flex h-9 w-full items-center justify-center gap-1.5 rounded-full text-[12px] font-semibold transition-all",
                  isSchedule
                    ? "bg-accent text-[#171717] hover:bg-accent-hover"
                    : "border border-line bg-panel text-white hover:border-[#3d3d3d] hover:bg-panel-2"
                )}
              >
                {isBusy ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    <span>Running...</span>
                  </>
                ) : (
                  <span>{card.ctaLabel}</span>
                )}
              </button>
            )}
          </div>
        );
      })}
    </div>
  );
}

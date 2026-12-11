"use client";

import { CheckCircle2, XCircle } from "lucide-react";
import { cn } from "@/lib/utils/cn";

export type QuizOptionReviewState = "neutral" | "correct" | "wrong" | "missed-correct";

interface QuizOptionRowProps {
  letter: string;
  label: string;
  selected: boolean;
  disabled?: boolean;
  reviewState?: QuizOptionReviewState;
  onSelect: () => void;
}

/** Custom accessible MCQ option row with keycap badge and review feedback. */
export function QuizOptionRow({
  letter,
  label,
  selected,
  disabled = false,
  reviewState = "neutral",
  onSelect,
}: QuizOptionRowProps) {
  const isRight = reviewState === "correct" || reviewState === "missed-correct";
  const isWrong = reviewState === "wrong";

  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      disabled={disabled}
      onClick={onSelect}
      className={cn(
        "group flex w-full items-center justify-between gap-3 rounded-2xl border px-3.5 py-3 text-left transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/60 disabled:cursor-default",
        isRight
          ? "border-up/45 bg-up/[0.08] text-white"
          : isWrong
            ? "border-down/45 bg-down/[0.08] text-white"
            : selected
              ? "border-accent/55 bg-accent/[0.09] text-white shadow-[inset_0_1px_0_rgba(240,135,94,0.12)]"
              : "border-white/[0.06] bg-[#101010]/90 text-soft hover:border-white/[0.16] hover:bg-white/[0.03] hover:text-white"
      )}
    >
      <div className="flex min-w-0 items-center gap-3">
        <span
          className={cn(
            "grid h-7 w-7 shrink-0 place-items-center rounded-lg border font-mono text-[11px] font-semibold transition-colors",
            isRight
              ? "border-up/40 bg-up/15 text-up"
              : isWrong
                ? "border-down/40 bg-down/15 text-down"
                : selected
                  ? "border-accent/50 bg-accent/20 text-accent"
                  : "border-white/[0.08] bg-panel text-muted group-hover:border-white/[0.18] group-hover:text-white"
          )}
        >
          {letter}
        </span>
        <span className="text-[13px] leading-snug [overflow-wrap:anywhere]">{label}</span>
      </div>

      <span className="shrink-0">
        {isRight ? (
          <span className="inline-flex items-center gap-1 rounded-full bg-up/15 px-2 py-0.5 text-[10px] font-semibold text-up">
            <CheckCircle2 className="h-3 w-3" strokeWidth={2} />
            <span className="hidden min-[420px]:inline">
              {reviewState === "correct" ? "Correct" : "Answer"}
            </span>
          </span>
        ) : isWrong ? (
          <span className="inline-flex items-center gap-1 rounded-full bg-down/15 px-2 py-0.5 text-[10px] font-semibold text-down">
            <XCircle className="h-3 w-3" strokeWidth={2} />
            <span className="hidden min-[420px]:inline">Your pick</span>
          </span>
        ) : (
          <span
            aria-hidden="true"
            className={cn(
              "grid h-4 w-4 place-items-center rounded-full border transition-colors",
              selected
                ? "border-accent bg-accent/20"
                : "border-white/[0.16] group-hover:border-white/[0.32]"
            )}
          >
            {selected && <span className="h-1.5 w-1.5 rounded-full bg-accent" />}
          </span>
        )}
      </span>
    </button>
  );
}

import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowLeft } from "lucide-react";
import { BhaiMark } from "@/components/ui/BhaiMark";
import { PanelCard } from "@/components/ui/Primitives";
import { cn } from "@/lib/utils/cn";

interface StateCardProps {
  eyebrow: string;
  title: string;
  description: string;
  icon?: ReactNode;
  tone?: "default" | "accent" | "down" | "lime";
  codeBlock?: string;
  actionHref?: string;
  actionLabel?: string;
  secondaryAction?: ReactNode;
  className?: string;
}

const TONE_ICON_STYLES: Record<NonNullable<StateCardProps["tone"]>, string> = {
  default: "border-white/[0.08] bg-[#121212] text-soft",
  accent: "border-accent/30 bg-accent/10 text-accent",
  down: "border-down/30 bg-down/10 text-down",
  lime: "border-lime/30 bg-lime/10 text-lime",
};

const TONE_EYEBROW_STYLES: Record<NonNullable<StateCardProps["tone"]>, string> = {
  default: "text-soft",
  accent: "text-accent",
  down: "text-down",
  lime: "text-lime",
};

/** Unified state card for error, missing-context, setup, and 404 views. */
export function StateCard({
  eyebrow,
  title,
  description,
  icon,
  tone = "accent",
  codeBlock,
  actionHref = "/",
  actionLabel = "Return to Study Workspace",
  secondaryAction,
  className,
}: StateCardProps) {
  return (
    <PanelCard className={cn("w-full max-w-lg p-6 sm:p-8", className)}>
      <div className="flex items-center gap-3">
        <span
          className={cn(
            "grid h-11 w-11 shrink-0 place-items-center rounded-[14px] border shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]",
            TONE_ICON_STYLES[tone]
          )}
        >
          {icon ?? <BhaiMark className="h-5 w-5" />}
        </span>
        <div className="min-w-0">
          <p
            className={cn(
              "text-[10px] font-semibold uppercase tracking-[0.14em]",
              TONE_EYEBROW_STYLES[tone]
            )}
          >
            {eyebrow}
          </p>
          <h1 className="mt-0.5 text-[18px] font-semibold tracking-tight text-white sm:text-[20px]">
            {title}
          </h1>
        </div>
      </div>

      <p className="mt-4 text-[13px] leading-relaxed text-soft">{description}</p>

      {codeBlock && (
        <pre className="scroll-thin mt-4 overflow-x-auto rounded-2xl border border-white/[0.06] bg-[#0e0e0e] p-3.5 font-mono text-[11px] leading-relaxed text-lime">
          {codeBlock}
        </pre>
      )}

      {(actionHref || secondaryAction) && (
        <div className="mt-6 flex flex-wrap items-center gap-2.5 border-t border-white/[0.06] pt-5">
          {actionHref && (
            <Link
              href={actionHref}
              className="inline-flex h-10 items-center gap-2 rounded-full bg-accent px-5 text-[12px] font-semibold text-[#171717] transition-colors hover:bg-accent-hover"
            >
              <ArrowLeft className="h-3.5 w-3.5" strokeWidth={2} />
              <span>{actionLabel}</span>
            </Link>
          )}
          {secondaryAction}
        </div>
      )}
    </PanelCard>
  );
}

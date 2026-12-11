import type { ReactNode } from "react";
import { cn } from "@/lib/utils/cn";
import type { PerformanceBand } from "@/lib/constants/grading";

export function PanelCard({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <section className={cn("rounded-[22px] border border-line/70 bg-panel p-4 sm:p-5", className)}>
      {children}
    </section>
  );
}

const BAND_STYLES: Record<PerformanceBand, string> = {
  CRITICAL: "bg-[#3a1f1b] text-[#f58a76] border-[#592b24]",
  NEEDS_IMPROVEMENT: "bg-[#3a2419] text-accent border-[#573422]",
  MODERATE: "bg-[#33361a] text-lime border-[#4a4f25]",
  GOOD: "bg-[#1d3324] text-[#6fd08c] border-[#284b33]",
  UNATTEMPTED: "bg-[#1e1e1e] text-muted border-line",
};

const BAND_TEXT: Record<PerformanceBand, string> = {
  CRITICAL: "Critical",
  NEEDS_IMPROVEMENT: "Needs Work",
  MODERATE: "Moderate",
  GOOD: "Good",
  UNATTEMPTED: "Unattempted",
};

export function SeverityBadge({ band }: { band: PerformanceBand }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-2.5 py-0.5 text-[10px] font-semibold tracking-tight",
        BAND_STYLES[band]
      )}
    >
      {BAND_TEXT[band]}
    </span>
  );
}

export function ProgressBar({
  value,
  tone = "accent",
}: {
  value: number;
  tone?: "accent" | "lime" | "up";
}) {
  const clamped = Math.max(0, Math.min(100, value));
  const fill = tone === "lime" ? "bg-lime" : tone === "up" ? "bg-up" : "bg-accent";
  return (
    <div className="h-2 w-full overflow-hidden rounded-full bg-[#111111] ring-1 ring-white/[0.04]">
      <div
        className={cn("h-full rounded-full transition-all duration-500", fill)}
        style={{ width: `${clamped}%` }}
      />
    </div>
  );
}

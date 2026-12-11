import type { ReactNode } from "react";
import type { PerformanceBand } from "@/lib/constants/grading";
import { cn } from "@/lib/utils/cn";

export function PanelCard({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <section
      className={cn(
        "rounded-[22px] border border-white/[0.06] bg-panel p-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.03)] sm:p-5",
        className
      )}
    >
      {children}
    </section>
  );
}

const BAND_STYLES: Record<PerformanceBand, string> = {
  CRITICAL: "bg-[#3a1f1b] text-[#f58a76]",
  NEEDS_IMPROVEMENT: "bg-[#3a2419] text-accent",
  MODERATE: "bg-[#33361a] text-lime",
  GOOD: "bg-[#1d3324] text-[#6fd08c]",
  UNATTEMPTED: "bg-white/[0.06] text-muted",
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
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-[10px] font-semibold tracking-tight",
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
    <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/[0.06]">
      <div
        className={cn("h-full rounded-full transition-all duration-500", fill)}
        style={{ width: `${clamped}%` }}
      />
    </div>
  );
}

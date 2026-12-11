import type { ReactNode } from "react";
import { cn } from "@/lib/utils/cn";

export function StatTile({
  icon,
  label,
  value,
  sublabel,
  tone = "default",
  className,
}: {
  icon: ReactNode;
  label: string;
  value: ReactNode;
  sublabel?: string;
  tone?: "default" | "accent" | "lime" | "up";
  className?: string;
}) {
  return (
    <div
      className={cn(
        "group flex flex-col items-start gap-1.5 min-[420px]:flex-row min-[420px]:items-center min-[420px]:gap-2.5 sm:gap-3",
        className
      )}
    >
      <div
        className={cn(
          "grid h-8 w-8 shrink-0 place-items-center rounded-[10px] border border-white/[0.07] bg-[#121212] shadow-[inset_0_1px_0_rgba(255,255,255,0.04)] transition-colors min-[420px]:h-9 min-[420px]:w-9 min-[420px]:rounded-[12px] sm:h-11 sm:w-11 sm:rounded-[14px]",
          tone === "accent" && "text-accent group-hover:border-accent/40",
          tone === "lime" && "text-lime group-hover:border-lime/40",
          tone === "up" && "text-up group-hover:border-up/40",
          tone === "default" && "text-soft group-hover:border-white/[0.14]"
        )}
      >
        {icon}
      </div>
      <div className="min-w-0">
        <p className="truncate text-[10px] text-muted sm:text-[11px]">{label}</p>
        <div className="mt-0.5 flex items-baseline gap-1.5">
          <p className="text-[18px] font-medium leading-none tracking-tight tabular-nums text-white min-[420px]:text-[20px] sm:text-[24px]">
            {value}
          </p>
          {sublabel && <span className="truncate text-[10px] text-muted">{sublabel}</span>}
        </div>
      </div>
    </div>
  );
}

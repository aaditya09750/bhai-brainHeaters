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
    <div className={cn("group flex items-center gap-2.5 sm:gap-3", className)}>
      <div
        className={cn(
          "grid h-9 w-9 shrink-0 place-items-center rounded-[12px] border border-white/[0.07] bg-[#121212] shadow-[inset_0_1px_0_rgba(255,255,255,0.04)] transition-colors sm:h-11 sm:w-11 sm:rounded-[14px]",
          tone === "accent" && "text-accent group-hover:border-accent/40",
          tone === "lime" && "text-lime group-hover:border-lime/40",
          tone === "up" && "text-up group-hover:border-up/40",
          tone === "default" && "text-soft group-hover:border-white/[0.14]"
        )}
      >
        {icon}
      </div>
      <div className="min-w-0">
        <p className="truncate text-[11px] text-muted">{label}</p>
        <div className="mt-0.5 flex items-baseline gap-1.5">
          <p className="text-[20px] font-medium leading-none tracking-tight tabular-nums text-white sm:text-[24px]">
            {value}
          </p>
          {sublabel && <span className="truncate text-[10px] text-muted">{sublabel}</span>}
        </div>
      </div>
    </div>
  );
}

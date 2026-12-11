"use client";

import type { ReactNode } from "react";
import { cn } from "@/lib/utils/cn";

export interface PillTabItem<T extends string = string> {
  value: T;
  label: string;
  shortLabel?: string;
  count?: number;
  icon?: ReactNode;
}

export function PillTabs<T extends string = string>({
  items,
  value,
  onChange,
  ariaLabel,
  className,
  fullWidth = false,
}: {
  items: PillTabItem<T>[];
  value: T;
  onChange: (value: T) => void;
  ariaLabel: string;
  className?: string;
  fullWidth?: boolean;
}) {
  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className={cn(
        "inline-flex items-center gap-1 rounded-full border border-white/[0.07] bg-[#111111] p-1",
        fullWidth && "flex w-full",
        className
      )}
    >
      {items.map((item) => {
        const active = item.value === value;
        return (
          <button
            key={item.value}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(item.value)}
            className={cn(
              "flex min-w-0 items-center justify-center gap-1 whitespace-nowrap rounded-full border px-2 py-1.5 text-[11px] font-medium transition-all duration-200 sm:gap-1.5 sm:px-3 sm:text-[12px]",
              fullWidth && "flex-1",
              active
                ? "border-[#383838] bg-[#1b1b1b] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.05)]"
                : "border-transparent text-muted hover:bg-white/[0.03] hover:text-soft"
            )}
          >
            {active && <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-accent" />}
            {item.icon}
            {item.shortLabel ? (
              <>
                <span className="truncate sm:hidden">{item.shortLabel}</span>
                <span className="hidden truncate sm:inline">{item.label}</span>
              </>
            ) : (
              <span className="truncate">{item.label}</span>
            )}
            {item.count !== undefined && (
              <span
                className={cn(
                  "shrink-0 rounded-full px-1.5 py-0.2 text-[10px] tabular-nums",
                  active ? "bg-white/[0.08] text-white" : "text-muted"
                )}
              >
                {item.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

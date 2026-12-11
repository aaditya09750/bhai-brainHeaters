"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { Check, ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils/cn";

export interface SelectMenuOption<T extends string = string> {
  value: T;
  label: string;
  description?: string;
  badge?: string;
  badgeTone?: "accent" | "lime" | "muted";
  icon?: ReactNode;
}

interface SelectMenuProps<T extends string = string> {
  value: T;
  options: SelectMenuOption<T>[];
  onChange: (value: T) => void;
  ariaLabel: string;
  prefixLabel?: string;
  disabled?: boolean;
  align?: "left" | "right";
  className?: string;
  triggerClassName?: string;
  menuClassName?: string;
}

export function SelectMenu<T extends string = string>({
  value,
  options,
  onChange,
  ariaLabel,
  prefixLabel,
  disabled = false,
  align = "right",
  className,
  triggerClassName,
  menuClassName,
}: SelectMenuProps<T>) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const listId = useId();

  const selected = options.find((o) => o.value === value) ?? options[0];

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  return (
    <div ref={rootRef} className={cn("relative inline-block", className)}>
      <button
        type="button"
        disabled={disabled}
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        onClick={() => setOpen((o) => !o)}
        className={cn(
          "flex h-9 items-center justify-between gap-2 rounded-full border border-white/[0.08] bg-[#111111] px-3.5 text-[12px] font-medium text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.04)] transition-all hover:border-white/[0.16] hover:bg-[#161616] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/50 disabled:opacity-50",
          open && "border-accent/50 bg-[#161616]",
          triggerClassName
        )}
      >
        <span className="flex min-w-0 items-center gap-2">
          {selected?.icon && <span className="shrink-0 text-accent">{selected.icon}</span>}
          {prefixLabel && <span className="hidden text-muted sm:inline">{prefixLabel}</span>}
          <span className="truncate">{selected?.label ?? "Select"}</span>
          {selected?.badge && (
            <span
              className={cn(
                "shrink-0 rounded-full px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wide",
                selected.badgeTone === "accent"
                  ? "bg-accent/15 text-accent"
                  : selected.badgeTone === "lime"
                    ? "bg-lime/15 text-lime"
                    : "bg-white/[0.06] text-soft"
              )}
            >
              {selected.badge}
            </span>
          )}
        </span>
        <ChevronDown
          className={cn(
            "h-3.5 w-3.5 shrink-0 text-muted transition-transform duration-200",
            open && "rotate-180 text-white"
          )}
        />
      </button>

      {open && (
        <div
          id={listId}
          role="listbox"
          aria-label={ariaLabel}
          className={cn(
            "scroll-thin absolute top-full z-40 mt-2 max-h-72 min-w-[230px] overflow-y-auto rounded-2xl border border-white/[0.08] bg-[#131313]/95 p-1.5 shadow-[0_24px_60px_-12px_rgba(0,0,0,0.85)] backdrop-blur-xl",
            align === "right" ? "right-0" : "left-0",
            menuClassName
          )}
        >
          {options.map((opt) => {
            const isActive = opt.value === value;
            return (
              <button
                key={opt.value}
                type="button"
                role="option"
                aria-selected={isActive}
                onClick={() => {
                  onChange(opt.value);
                  setOpen(false);
                }}
                className={cn(
                  "flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2 text-left transition-colors",
                  isActive
                    ? "bg-white/[0.07] text-white"
                    : "text-soft hover:bg-white/[0.04] hover:text-white"
                )}
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  {opt.icon && (
                    <span className={cn("shrink-0", isActive ? "text-accent" : "text-muted")}>
                      {opt.icon}
                    </span>
                  )}
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="truncate text-[12px] font-medium">{opt.label}</span>
                      {opt.badge && (
                        <span
                          className={cn(
                            "shrink-0 rounded-full px-1.5 py-0.5 text-[9px] font-semibold",
                            opt.badgeTone === "accent"
                              ? "bg-accent/15 text-accent"
                              : opt.badgeTone === "lime"
                                ? "bg-lime/15 text-lime"
                                : "bg-white/[0.06] text-muted"
                          )}
                        >
                          {opt.badge}
                        </span>
                      )}
                    </div>
                    {opt.description && (
                      <p className="truncate text-[10px] text-muted">{opt.description}</p>
                    )}
                  </div>
                </div>
                {isActive && (
                  <Check className="h-3.5 w-3.5 shrink-0 text-accent" strokeWidth={2.5} />
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

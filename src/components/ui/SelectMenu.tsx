"use client";

import { useCallback, useEffect, useId, useRef, useState, type ReactNode } from "react";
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

interface MenuCoords {
  top: number;
  left: number;
  minWidth: number;
  maxHeight: number;
}

function computeMenuCoords(
  button: HTMLButtonElement | null,
  align: "left" | "right"
): MenuCoords | null {
  if (!button || typeof window === "undefined") return null;
  const rect = button.getBoundingClientRect();
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const width = Math.min(Math.max(rect.width, 236), vw - 24);
  const rawLeft = align === "right" ? rect.right - width : rect.left;
  const left = Math.max(12, Math.min(rawLeft, vw - width - 12));
  const top = rect.bottom + 8;
  const maxHeight = Math.max(160, Math.min(288, vh - top - 16));
  return { top, left, minWidth: width, maxHeight };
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
  const [coords, setCoords] = useState<MenuCoords | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const listId = useId();

  const selected = options.find((o) => o.value === value) ?? options[0];

  const syncPosition = useCallback(() => {
    setCoords(computeMenuCoords(buttonRef.current, align));
  }, [align]);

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
    window.addEventListener("resize", syncPosition);
    window.addEventListener("scroll", syncPosition, true);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("resize", syncPosition);
      window.removeEventListener("scroll", syncPosition, true);
    };
  }, [open, syncPosition]);

  const handleToggle = () => {
    if (!open) {
      syncPosition();
      setOpen(true);
    } else {
      setOpen(false);
    }
  };

  return (
    <div ref={rootRef} className={cn("relative inline-block", className)}>
      <button
        ref={buttonRef}
        type="button"
        disabled={disabled}
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        onClick={handleToggle}
        className={cn(
          "flex h-9 items-center justify-between gap-2 rounded-full border border-white/[0.08] bg-[#111111] px-3.5 text-[12px] font-medium text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.04)] transition-all hover:border-white/[0.16] hover:bg-[#161616] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/50 disabled:opacity-50",
          open && "border-accent/50 bg-[#161616]",
          triggerClassName
        )}
      >
        <span className="flex min-w-0 items-center gap-1.5 sm:gap-2">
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
          style={
            coords
              ? {
                  position: "fixed",
                  top: coords.top,
                  left: coords.left,
                  minWidth: coords.minWidth,
                  maxHeight: coords.maxHeight,
                  maxWidth: "calc(100vw - 24px)",
                }
              : undefined
          }
          className={cn(
            "scroll-thin z-50 overflow-y-auto rounded-2xl border border-white/[0.08] bg-[#131313]/95 p-1.5 shadow-[0_24px_60px_-12px_rgba(0,0,0,0.85)] backdrop-blur-xl",
            !coords && "absolute top-full mt-2 max-h-72 min-w-[230px] max-w-[calc(100vw-24px)]",
            !coords && (align === "right" ? "right-0" : "left-0"),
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

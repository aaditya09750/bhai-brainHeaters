"use client";

import { useEffect, type ReactNode } from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/utils/cn";

export function DrawerShell({
  open,
  onClose,
  title,
  eyebrow,
  side = "right",
  maxWidthClass = "sm:max-w-xl",
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  eyebrow?: string;
  side?: "left" | "right";
  maxWidthClass?: string;
  children: ReactNode;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={onClose}
      className={cn(
        "fixed inset-0 z-50 flex bg-black/75 backdrop-blur-sm",
        side === "right" ? "justify-end" : "justify-start"
      )}
    >
      <aside
        onClick={(e) => e.stopPropagation()}
        className={cn(
          "scroll-thin flex h-full w-full flex-col overflow-y-auto bg-ink p-4 shadow-2xl sm:p-6",
          side === "right" ? "border-l border-white/[0.08]" : "border-r border-white/[0.08]",
          maxWidthClass
        )}
      >
        <div className="flex items-center justify-between border-b border-white/[0.07] pb-4">
          <div>
            {eyebrow && (
              <p className="text-[10px] font-semibold uppercase tracking-wider text-accent">
                {eyebrow}
              </p>
            )}
            <h2 className="mt-0.5 text-[16px] font-semibold tracking-tight text-white">{title}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={`Close ${title}`}
            className="grid h-10 w-10 place-items-center rounded-full border border-white/[0.08] bg-panel text-soft transition-colors hover:border-white/[0.16] hover:text-white sm:h-9 sm:w-9"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="mt-4 flex-1">{children}</div>
      </aside>
    </div>
  );
}

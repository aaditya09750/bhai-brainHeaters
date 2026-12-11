"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowLeft } from "lucide-react";
import { BhaiMark } from "@/components/ui/BhaiMark";

interface SubpageHeaderProps {
  sectionLabel: string;
  backHref?: string;
  backLabel?: string;
  showBack?: boolean;
  contextBadge?: ReactNode;
  actions?: ReactNode;
}

/** Shared top navigation bar for subpages matching the workspace TopBar aesthetic. */
export function SubpageHeader({
  sectionLabel,
  backHref = "/",
  backLabel = "Back to Workspace",
  showBack = true,
  contextBadge,
  actions,
}: SubpageHeaderProps) {
  return (
    <header className="mx-auto flex w-full max-w-5xl items-center justify-between gap-2 pb-4 sm:gap-3 sm:pb-6">
      <div className="flex min-w-0 items-center gap-2.5">
        <Link
          href="/"
          className="group flex min-w-0 items-center gap-2.5 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/60"
        >
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl border border-white/[0.08] bg-panel shadow-[inset_0_1px_0_rgba(255,255,255,0.05)] transition-colors group-hover:border-white/[0.18]">
            <BhaiMark className="h-5 w-5" />
          </span>
          <span className="text-[15px] font-semibold tracking-tight text-white">Bhai</span>
        </Link>

        <span className="hidden text-muted/60 min-[420px]:inline" aria-hidden="true">
          /
        </span>
        <span className="hidden max-w-[160px] truncate rounded-full border border-white/[0.07] bg-panel px-2.5 py-0.5 text-[11px] font-medium text-soft min-[420px]:inline-flex sm:max-w-none">
          {sectionLabel}
        </span>
      </div>

      <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
        {contextBadge && <div className="hidden md:flex">{contextBadge}</div>}
        {actions}
        {showBack && (
          <Link
            href={backHref}
            className="inline-flex h-8 items-center gap-1.5 whitespace-nowrap rounded-full border border-white/[0.08] bg-panel px-2.5 text-[11px] font-medium text-soft transition-colors hover:border-white/[0.18] hover:text-white sm:h-9 sm:px-3.5 sm:text-[12px]"
          >
            <ArrowLeft className="h-3.5 w-3.5 shrink-0" strokeWidth={1.8} />
            <span className="hidden sm:inline">{backLabel}</span>
            <span className="sm:hidden">Workspace</span>
          </Link>
        )}
      </div>
    </header>
  );
}

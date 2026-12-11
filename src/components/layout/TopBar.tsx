"use client";

import { useEffect, useRef, useState } from "react";
import { Activity, Bug, FlaskConical, History, Plus, SlidersHorizontal, User } from "lucide-react";
import { BhaiMark, SelectMenu, type SelectMenuOption } from "@/components/ui";
import { cn } from "@/lib/utils/cn";
import type { StudentSummary } from "@/types/student";

interface TopBarProps {
  personas: StudentSummary[];
  activeStudent: StudentSummary;
  onSelectPersona: (slug: string) => void;
  switchingPersona: boolean;
  aiModeLabel: string;
  simulateFallback: boolean;
  onToggleSimulateFallback: () => void;
  showDevControls: boolean;
  onOpenTraceDrawer: () => void;
  hasLatestTrace: boolean;
  onNewConversation: () => void;
  conversationCount: number;
  onToggleConversations: () => void;
}

export function TopBar({
  personas,
  activeStudent,
  onSelectPersona,
  switchingPersona,
  aiModeLabel,
  simulateFallback,
  onToggleSimulateFallback,
  showDevControls,
  onOpenTraceDrawer,
  hasLatestTrace,
  onNewConversation,
  conversationCount,
  onToggleConversations,
}: TopBarProps) {
  const [devOpen, setDevOpen] = useState(false);
  const devRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!devOpen) return;
    const onPointerDown = (e: PointerEvent) => {
      if (devRef.current && !devRef.current.contains(e.target as Node)) {
        setDevOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setDevOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("keydown", onKey);
    };
  }, [devOpen]);

  const personaOptions: SelectMenuOption[] = personas.map((p) => {
    const tag = p.slug === "rohan" ? "ATKT" : p.slug === "priya" ? "Exams" : "Regular";
    return {
      value: p.slug,
      label: p.name.split(" ")[0] ?? p.name,
      description: `Sem ${p.semester} · ${p.university}`,
      badge: tag,
      badgeTone: p.slug === "rohan" ? "accent" : p.slug === "priya" ? "lime" : "muted",
      icon: <User className="h-3.5 w-3.5" />,
    };
  });

  return (
    <header className="relative z-30 flex items-center justify-between gap-2 pb-3 lg:grid lg:grid-cols-[1fr_auto_1fr] lg:gap-4">
      {/* Brand */}
      <div className="flex min-w-0 items-center gap-2.5">
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl border border-white/[0.08] bg-panel shadow-[inset_0_1px_0_rgba(255,255,255,0.05)]">
          <BhaiMark className="h-5 w-5" />
        </span>
        <div className="flex min-w-0 items-center gap-2">
          <span className="text-[15px] font-semibold tracking-tight text-white">Bhai</span>
          <span className="hidden items-center gap-1.5 rounded-full border border-white/[0.07] bg-panel px-2.5 py-0.5 text-[10px] font-medium text-soft sm:inline-flex">
            <span className="h-1.5 w-1.5 rounded-full bg-up" />
            {aiModeLabel}
          </span>
        </div>
      </div>

      {/* Center Persona Switcher Pill Bar (Desktop) */}
      <nav
        aria-label="Student Persona Switcher"
        className="hidden items-center justify-self-center gap-1 rounded-full border border-white/[0.07] bg-panel p-1 lg:flex"
      >
        {personas.map((p) => {
          const isActive = p.id === activeStudent.id;
          const firstName = p.name.split(" ")[0] ?? p.name;
          const tag = p.slug === "rohan" ? "ATKT" : p.slug === "priya" ? "Exams" : "Sem 4";
          return (
            <button
              key={p.id}
              type="button"
              disabled={switchingPersona}
              onClick={() => onSelectPersona(p.slug)}
              aria-pressed={isActive}
              className={cn(
                "flex items-center gap-2 whitespace-nowrap rounded-full border px-3.5 py-1.5 text-[12px] font-medium transition-all duration-200",
                isActive
                  ? "border-[#383838] bg-[#0d0d0d] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.05)]"
                  : "border-transparent text-soft hover:bg-white/[0.04] hover:text-white"
              )}
            >
              {isActive && <span className="h-1.5 w-1.5 rounded-full bg-accent" />}
              <span>{firstName}</span>
              <span className="text-[10px] text-muted">{tag}</span>
            </button>
          );
        })}
      </nav>

      {/* Right Actions */}
      <div className="flex shrink-0 items-center justify-end gap-1 sm:gap-2">
        {/* Custom Mobile/Tablet Persona Dropdown */}
        <SelectMenu
          ariaLabel="Switch student persona"
          value={activeStudent.slug}
          options={personaOptions}
          onChange={onSelectPersona}
          disabled={switchingPersona}
          align="right"
          triggerClassName="h-8 max-w-[144px] px-2.5 text-[11px] sm:h-9 sm:max-w-none sm:px-3.5 sm:text-[12px]"
          className="lg:hidden"
        />

        <button
          type="button"
          onClick={onToggleConversations}
          title="Saved conversations"
          className="flex h-8 items-center gap-1 rounded-full border border-white/[0.08] bg-panel px-2.5 text-[11px] text-soft transition-colors hover:border-white/[0.16] hover:text-white sm:h-9 sm:gap-1.5 sm:px-3 sm:text-[12px]"
        >
          <History className="h-3.5 w-3.5 shrink-0" strokeWidth={1.8} />
          <span className="hidden sm:inline">History</span>
          <span className="tabular-nums text-[10px] text-muted">({conversationCount})</span>
        </button>

        <button
          type="button"
          onClick={onNewConversation}
          title="Start new conversation"
          className="flex h-8 items-center gap-1 rounded-full border border-white/[0.08] bg-panel px-2.5 text-[11px] text-soft transition-colors hover:border-white/[0.16] hover:text-white sm:h-9 sm:px-3 sm:text-[12px]"
        >
          <Plus className="h-3.5 w-3.5 shrink-0" strokeWidth={2} />
          <span className="hidden sm:inline">New</span>
        </button>

        {showDevControls && (
          <div ref={devRef} className="relative">
            <button
              type="button"
              aria-expanded={devOpen}
              aria-label="Developer tools"
              onClick={() => setDevOpen((o) => !o)}
              className={cn(
                "flex h-8 items-center gap-1.5 rounded-full border px-2.5 text-[11px] font-medium transition-colors sm:h-9 sm:px-3 sm:text-[12px]",
                simulateFallback || devOpen
                  ? "border-accent/50 bg-accent/10 text-accent"
                  : "border-white/[0.08] bg-panel text-soft hover:border-white/[0.16] hover:text-white"
              )}
            >
              <SlidersHorizontal className="h-3.5 w-3.5" strokeWidth={1.8} />
              <span className="hidden md:inline">Dev</span>
              {(simulateFallback || hasLatestTrace) && (
                <span
                  className={cn(
                    "h-1.5 w-1.5 rounded-full",
                    simulateFallback ? "bg-accent" : "bg-lime"
                  )}
                />
              )}
            </button>

            {devOpen && (
              <div className="absolute right-0 top-full z-40 mt-2 w-64 max-w-[calc(100vw-24px)] rounded-2xl border border-white/[0.08] bg-[#131313]/95 p-2 shadow-[0_24px_60px_-12px_rgba(0,0,0,0.85)] backdrop-blur-xl">
                <p className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-muted">
                  Observability &amp; Testing
                </p>

                <button
                  type="button"
                  onClick={onToggleSimulateFallback}
                  className="mt-1 flex w-full items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-left text-[12px] transition-colors hover:bg-white/[0.04]"
                >
                  <span className="flex items-center gap-2 text-soft">
                    <FlaskConical
                      className={cn("h-3.5 w-3.5", simulateFallback ? "text-accent" : "text-muted")}
                    />
                    <span>Simulate Fallback</span>
                  </span>
                  <span
                    className={cn(
                      "rounded-full px-2 py-0.5 text-[10px] font-semibold",
                      simulateFallback ? "bg-accent text-[#171717]" : "bg-white/[0.07] text-muted"
                    )}
                  >
                    {simulateFallback ? "ON" : "OFF"}
                  </span>
                </button>

                <button
                  type="button"
                  disabled={!hasLatestTrace}
                  onClick={() => {
                    setDevOpen(false);
                    onOpenTraceDrawer();
                  }}
                  className="mt-0.5 flex w-full items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-left text-[12px] text-soft transition-colors hover:bg-white/[0.04] disabled:opacity-40"
                >
                  <span className="flex items-center gap-2">
                    <Bug className="h-3.5 w-3.5 text-lime" />
                    <span>Open Trace Drawer</span>
                  </span>
                  <Activity className="h-3.5 w-3.5 text-muted" />
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </header>
  );
}

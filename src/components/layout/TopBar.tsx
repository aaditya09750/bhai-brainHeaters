"use client";

import { Activity, Bug, FlaskConical, History, Sparkles } from "lucide-react";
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
  return (
    <header className="flex flex-col gap-3 border-b border-line/70 pb-4 lg:grid lg:grid-cols-[1fr_auto_1fr] lg:items-center lg:gap-4">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl border border-accent/40 bg-accent/15 text-accent">
            <Sparkles className="h-4 w-4" strokeWidth={2} />
          </span>
          <div className="leading-tight">
            <div className="flex items-center gap-2">
              <span className="text-[15px] font-semibold tracking-tight text-white">Bhai</span>
              <span className="rounded-full border border-line bg-[#111111] px-2 py-0.5 text-[10px] font-medium text-soft">
                {aiModeLabel}
              </span>
            </div>
            <p className="text-[11px] text-muted">BrainHeaters Agentic Study Orchestrator</p>
          </div>
        </div>

        {/* Compact mobile persona switcher */}
        <div className="flex items-center gap-2 lg:hidden">
          <select
            aria-label="Switch student persona"
            value={activeStudent.slug}
            disabled={switchingPersona}
            onChange={(e) => onSelectPersona(e.target.value)}
            className="h-9 rounded-full border border-line bg-panel px-3 text-[12px] font-medium text-white outline-none focus:border-accent"
          >
            {personas.map((p) => (
              <option key={p.id} value={p.slug}>
                {p.name.split(" ")[0]} · Sem {p.semester}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Desktop 1-click Persona Switcher Pill Bar (Dashboard Opus Nav Style) */}
      <nav
        aria-label="Student Persona Switcher"
        className="hidden items-center justify-self-center gap-1 rounded-full border border-line bg-panel p-1 lg:flex"
      >
        {personas.map((p) => {
          const isActive = p.id === activeStudent.id;
          const firstName = p.name.split(" ")[0] ?? p.name;
          const badge = p.slug === "rohan" ? "ATKT" : p.slug === "priya" ? "Exam Week" : "Regular";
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
                  ? "border-[#3a3a3a] bg-[#0d0d0d] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.05)]"
                  : "border-transparent text-soft hover:bg-white/[0.04] hover:text-white"
              )}
            >
              {isActive && <span className="h-1.5 w-1.5 rounded-full bg-accent" />}
              <span>{firstName}</span>
              <span className="text-[10px] text-muted">
                Sem {p.semester} · {badge}
              </span>
            </button>
          );
        })}
      </nav>

      {/* Right actions */}
      <div className="flex flex-wrap items-center justify-between gap-2 lg:justify-end">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onToggleConversations}
            className="flex h-9 items-center gap-1.5 rounded-full border border-line bg-panel px-3 text-[12px] text-soft transition-colors hover:border-[#3d3d3d] hover:text-white"
          >
            <History className="h-3.5 w-3.5" />
            <span>History ({conversationCount})</span>
          </button>
          <button
            type="button"
            onClick={onNewConversation}
            className="flex h-9 items-center gap-1.5 rounded-full border border-line bg-panel px-3 text-[12px] text-soft transition-colors hover:border-[#3d3d3d] hover:text-white"
          >
            <span>+ New Chat</span>
          </button>
        </div>

        {showDevControls && (
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onToggleSimulateFallback}
              title="Developer mode: simulate primary provider timeout to test automatic fallback"
              className={cn(
                "flex h-9 items-center gap-1.5 rounded-full border px-3 text-[11px] font-medium transition-colors",
                simulateFallback
                  ? "border-accent/60 bg-accent/15 text-accent"
                  : "border-line bg-panel text-muted hover:text-white"
              )}
            >
              <FlaskConical className="h-3.5 w-3.5" />
              <span>{simulateFallback ? "Fallback Sim: ON" : "Simulate Fallback"}</span>
            </button>

            <button
              type="button"
              disabled={!hasLatestTrace}
              onClick={onOpenTraceDrawer}
              className="flex h-9 items-center gap-1.5 rounded-full border border-line bg-panel px-3 text-[11px] font-medium text-soft transition-colors hover:border-accent/40 hover:text-white disabled:opacity-40"
            >
              <Bug className="h-3.5 w-3.5 text-lime" />
              <Activity className="hidden h-3 w-3 sm:inline" />
              <span>Trace</span>
            </button>
          </div>
        )}
      </div>
    </header>
  );
}

"use client";

import { useState } from "react";
import { AlertTriangle, CheckCircle2, ChevronDown, Loader2, ShieldAlert } from "lucide-react";
import { useRouter } from "next/navigation";
import { cn } from "@/lib/utils/cn";
import type { AutopilotIntervention } from "@/types/student";

interface AutopilotBannerProps {
  interventions: AutopilotIntervention[];
  onApproveAction: (
    type: "SCHEDULE_REVISION" | "OPEN_PLUTO_NOTE" | "OPEN_KABIR_PACK" | "START_QUIZ",
    payload: Record<string, unknown>
  ) => Promise<{ ok: boolean; message: string; redirectUrl?: string }>;
}

export function AutopilotBanner({ interventions, onApproveAction }: AutopilotBannerProps) {
  const router = useRouter();
  const [expanded, setExpanded] = useState(false);
  const [runningId, setRunningId] = useState<string | null>(null);
  const [doneMap, setDoneMap] = useState<Record<string, string>>({});
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (interventions.length === 0) return null;

  const primary = interventions[0]!;
  const remaining = interventions.slice(1);

  const handleApprove = async (item: AutopilotIntervention) => {
    if (!item.recommendedAction || runningId) return;
    setRunningId(item.id);
    setErrorMsg(null);
    try {
      const res = await onApproveAction(
        item.recommendedAction.type,
        item.recommendedAction.payload
      );
      setDoneMap((prev) => ({ ...prev, [item.id]: res.message }));
      if (res.ok && res.redirectUrl) {
        router.push(res.redirectUrl);
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Could not complete action");
    } finally {
      setRunningId(null);
    }
  };

  return (
    <section
      aria-label="Bhai Autopilot Alerts"
      className="shrink-0 rounded-[18px] border border-accent/25 bg-[#171311] px-3.5 py-2.5"
    >
      {/* Compact Primary Alert Row */}
      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 flex-1 items-start gap-2.5 sm:items-center">
          <span className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-accent/15 text-accent sm:mt-0">
            <ShieldAlert className="h-3.5 w-3.5" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="line-clamp-2 text-[12px] font-medium leading-snug text-white sm:truncate">
              {primary.title}
            </p>
            <p className="mt-0.5 line-clamp-2 text-[11px] leading-snug text-muted sm:mt-0 sm:truncate">
              {primary.message}
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center justify-end gap-1.5 sm:justify-start">
          {primary.recommendedAction &&
            (doneMap[primary.id] ? (
              <span className="inline-flex items-center gap-1 text-[11px] font-medium text-up">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Done
              </span>
            ) : (
              <button
                type="button"
                disabled={runningId === primary.id}
                onClick={() => handleApprove(primary)}
                className="inline-flex h-7 items-center gap-1 rounded-full bg-accent px-3 text-[11px] font-semibold text-[#141414] transition-colors hover:bg-accent-hover disabled:opacity-50"
              >
                {runningId === primary.id && <Loader2 className="h-3 w-3 animate-spin" />}
                <span>Approve</span>
              </button>
            ))}

          {remaining.length > 0 && (
            <button
              type="button"
              aria-expanded={expanded}
              onClick={() => setExpanded((e) => !e)}
              className="inline-flex h-7 items-center gap-1 rounded-full border border-white/[0.08] bg-panel px-2.5 text-[11px] text-soft transition-colors hover:text-white"
            >
              <span>+{remaining.length}</span>
              <ChevronDown
                className={cn(
                  "h-3 w-3 transition-transform duration-200",
                  expanded && "rotate-180"
                )}
              />
            </button>
          )}
        </div>
      </div>

      {errorMsg && <p className="mt-2 text-[11px] font-medium text-down">{errorMsg}</p>}

      {/* Expandable Secondary Alerts */}
      {expanded && remaining.length > 0 && (
        <div className="mt-2.5 space-y-2 border-t border-white/[0.06] pt-2.5">
          {remaining.map((item) => {
            const doneMsg = doneMap[item.id];
            const isRunning = runningId === item.id;
            return (
              <div
                key={item.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-black/25 px-3 py-2"
              >
                <div className="flex min-w-0 flex-1 items-start gap-2">
                  <AlertTriangle
                    className={cn(
                      "mt-0.5 h-3.5 w-3.5 shrink-0",
                      item.severity === "critical" ? "text-down" : "text-accent"
                    )}
                  />
                  <div className="min-w-0">
                    <p className="text-[11px] font-medium text-white">{item.title}</p>
                    <p className="text-[10px] text-muted">{item.message}</p>
                  </div>
                </div>

                {item.recommendedAction &&
                  (doneMsg ? (
                    <span className="inline-flex items-center gap-1 text-[10px] font-medium text-up">
                      <CheckCircle2 className="h-3 w-3" />
                      Done
                    </span>
                  ) : (
                    <button
                      type="button"
                      disabled={isRunning}
                      onClick={() => handleApprove(item)}
                      className="inline-flex h-7 shrink-0 items-center gap-1 rounded-full border border-white/[0.1] bg-panel px-2.5 text-[10px] font-medium text-white transition-colors hover:border-accent/50 hover:text-accent"
                    >
                      {isRunning && <Loader2 className="h-3 w-3 animate-spin" />}
                      <span>{item.recommendedAction.label}</span>
                    </button>
                  ))}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}

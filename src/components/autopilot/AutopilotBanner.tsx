"use client";

import { useState } from "react";
import { AlertTriangle, CheckCircle2, Loader2, ShieldAlert } from "lucide-react";
import { useRouter } from "next/navigation";
import { PanelCard } from "@/components/ui/Primitives";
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
  const [runningId, setRunningId] = useState<string | null>(null);
  const [doneMap, setDoneMap] = useState<Record<string, string>>({});

  if (interventions.length === 0) return null;

  const handleApprove = async (item: AutopilotIntervention) => {
    if (!item.recommendedAction || runningId) return;
    setRunningId(item.id);
    try {
      const res = await onApproveAction(
        item.recommendedAction.type,
        item.recommendedAction.payload
      );
      setDoneMap((prev) => ({ ...prev, [item.id]: res.message }));
      if (res.ok && res.redirectUrl) {
        router.push(res.redirectUrl);
      }
    } finally {
      setRunningId(null);
    }
  };

  return (
    <PanelCard className="border-accent/30 bg-gradient-to-br from-[#1b1614] to-panel">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <ShieldAlert className="h-4 w-4 text-accent" />
          <h2 className="text-[13px] font-semibold text-white">Bhai Autopilot</h2>
        </div>
        <span className="rounded-full border border-line bg-[#111111] px-2 py-0.5 text-[10px] text-muted">
          Snapshot Rule Check · Approval Required
        </span>
      </div>

      <div className="mt-3 space-y-2.5">
        {interventions.map((item) => {
          const completedMsg = doneMap[item.id];
          const isRunning = runningId === item.id;
          return (
            <div
              key={item.id}
              className={cn(
                "rounded-2xl border p-3",
                item.severity === "critical"
                  ? "border-down/35 bg-down/[0.06]"
                  : "border-line bg-[#121212]"
              )}
            >
              <div className="flex items-start gap-2">
                <AlertTriangle
                  className={cn(
                    "mt-0.5 h-3.5 w-3.5 shrink-0",
                    item.severity === "critical" ? "text-down" : "text-accent"
                  )}
                />
                <div className="min-w-0 flex-1">
                  <p className="text-[12px] font-semibold text-white">{item.title}</p>
                  <p className="mt-0.5 text-[11px] leading-snug text-soft">{item.message}</p>
                  <p className="mt-1 text-[10px] text-muted">{item.reason}</p>

                  {item.recommendedAction && (
                    <div className="mt-2">
                      {completedMsg ? (
                        <span className="inline-flex items-center gap-1 text-[11px] font-medium text-up">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          {completedMsg}
                        </span>
                      ) : (
                        <button
                          type="button"
                          disabled={isRunning}
                          onClick={() => handleApprove(item)}
                          className="inline-flex h-8 items-center gap-1.5 rounded-full bg-accent px-3 text-[11px] font-semibold text-[#171717] transition-colors hover:bg-accent-hover disabled:opacity-50"
                        >
                          {isRunning && <Loader2 className="h-3 w-3 animate-spin" />}
                          <span>{item.recommendedAction.label}</span>
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </PanelCard>
  );
}

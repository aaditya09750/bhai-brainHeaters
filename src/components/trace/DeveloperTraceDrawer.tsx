"use client";

import { useEffect } from "react";
import { Cpu, Database, Layers, ShieldCheck, X, Zap } from "lucide-react";
import { cn } from "@/lib/utils/cn";
import type { AgentTraceRecord } from "@/types/trace";

interface DeveloperTraceDrawerProps {
  open: boolean;
  trace: AgentTraceRecord | null;
  onClose: () => void;
}

export function DeveloperTraceDrawer({ open, trace, onClose }: DeveloperTraceDrawerProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open || !trace) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Developer Agent Execution Trace"
      onClick={onClose}
      className="fixed inset-0 z-50 flex justify-end bg-black/75 backdrop-blur-sm"
    >
      <aside
        onClick={(e) => e.stopPropagation()}
        className="scroll-thin flex h-full w-full max-w-xl flex-col overflow-y-auto border-l border-line bg-ink p-4 shadow-2xl sm:p-6"
      >
        <div className="flex items-center justify-between border-b border-line pb-4">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-lime">
              Developer Observability
            </p>
            <h2 className="mt-0.5 text-[16px] font-semibold text-white">Agent Execution Trace</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close trace drawer"
            className="grid h-9 w-9 place-items-center rounded-full border border-line bg-panel text-soft hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Overview Grid */}
        <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
          <MetricBox label="Total Latency" value={`${trace.totalLatencyMs} ms`} />
          <MetricBox label="Tools Executed" value={`${trace.toolsCalled.length}`} />
          <MetricBox
            label="Cache Hit"
            value={trace.cacheHit ? "true" : "false"}
            highlight={trace.cacheHit ? "lime" : undefined}
          />
          <MetricBox
            label="Tokens"
            value={trace.tokenUsage ? `${trace.tokenUsage.totalTokens}` : "Unavailable"}
          />
          <MetricBox
            label="Estimated Cost"
            value={
              trace.estimatedCostUsd !== null
                ? `$${trace.estimatedCostUsd.toFixed(6)}`
                : "Unavailable"
            }
          />
          <MetricBox
            label="Fallback Triggered"
            value={trace.fallbackTriggered ? "true" : "false"}
            highlight={trace.fallbackTriggered ? "accent" : undefined}
          />
        </div>

        <div className="mt-3 rounded-2xl border border-line bg-panel p-3 text-[11px] text-muted">
          <p>
            Request ID: <code className="text-soft">{trace.requestId}</code>
          </p>
          <p className="mt-0.5">
            Trace ID: <code className="text-soft">{trace.id}</code>
          </p>
        </div>

        {/* Provider & Fallback Chain */}
        <div className="mt-4 rounded-2xl border border-line bg-panel p-4">
          <div className="flex items-center gap-2 text-[12px] font-semibold text-white">
            <Cpu className="h-4 w-4 text-accent" />
            <span>LLM Provider &amp; Failover Info</span>
          </div>
          <div className="mt-2.5 space-y-1.5 text-[12px] text-soft">
            <p>
              <span className="text-muted">AI Mode:</span>{" "}
              <span className="font-medium text-white">{trace.aiMode}</span>
            </p>
            <p>
              <span className="text-muted">Primary Provider:</span> {trace.primaryProvider}
            </p>
            {trace.fallbackProvider && (
              <p>
                <span className="text-muted">Fallback Provider:</span>{" "}
                <span className="font-semibold text-accent">{trace.fallbackProvider}</span>
              </p>
            )}
            {trace.fallbackReason && (
              <p className="rounded-xl border border-accent/30 bg-accent/10 px-2.5 py-1.5 text-[11px] text-accent">
                Failover Reason: {trace.fallbackReason}
              </p>
            )}
          </div>
        </div>

        {/* Tool Execution Timeline */}
        <div className="mt-4 rounded-2xl border border-line bg-panel p-4">
          <div className="flex items-center gap-2 text-[12px] font-semibold text-white">
            <Database className="h-4 w-4 text-lime" />
            <span>Tool Execution Timeline ({trace.toolsCalled.length})</span>
          </div>
          <div className="mt-3 space-y-2.5">
            {trace.toolsCalled.map((tool, i) => (
              <div
                key={`${tool.toolName}-${i}`}
                className="rounded-xl border border-line/70 bg-[#111111] p-3 text-[11px]"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono font-semibold text-white">{tool.toolName}</span>
                  <div className="flex items-center gap-1.5">
                    {tool.cacheHit && (
                      <span className="rounded bg-lime/15 px-1.5 py-0.5 text-[10px] font-semibold text-lime">
                        cacheHit: true
                      </span>
                    )}
                    <span className="tabular-nums text-muted">{tool.latencyMs}ms</span>
                    <span
                      className={cn(
                        "rounded-full px-2 py-0.5 text-[10px] font-semibold",
                        tool.status === "completed" ? "bg-up/15 text-up" : "bg-down/15 text-down"
                      )}
                    >
                      {tool.status}
                    </span>
                  </div>
                </div>
                <p className="mt-1.5 text-soft">{tool.outputSummary}</p>
                <pre className="scroll-thin mt-2 overflow-x-auto rounded-lg bg-ink p-2 font-mono text-[10px] text-muted">
                  {JSON.stringify(tool.arguments, null, 2)}
                </pre>
              </div>
            ))}
          </div>
        </div>

        {/* Specialist Delegations */}
        <div className="mt-4 rounded-2xl border border-line bg-panel p-4">
          <div className="flex items-center gap-2 text-[12px] font-semibold text-white">
            <Layers className="h-4 w-4 text-accent" />
            <span>Specialist Delegations ({trace.specialistHandoffs.length})</span>
          </div>
          {trace.specialistHandoffs.length === 0 ? (
            <p className="mt-2 text-[12px] text-muted">
              No specialist handoff required for this query.
            </p>
          ) : (
            <div className="mt-3 space-y-2">
              {trace.specialistHandoffs.map((sp, i) => (
                <div
                  key={`${sp.specialist}-${i}`}
                  className="rounded-xl border border-line/70 bg-[#111111] p-3 text-[11px]"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-accent">{sp.specialist}</span>
                    <span className="tabular-nums text-muted">{sp.latencyMs}ms</span>
                  </div>
                  <p className="mt-1 text-muted">{sp.reason}</p>
                  <p className="mt-1 text-soft">{sp.resultSummary}</p>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="mt-4 flex items-center gap-2 text-[11px] text-muted">
          <ShieldCheck className="h-4 w-4 text-up" />
          <span>API keys and untrusted artifact payloads are redacted from traces.</span>
          <Zap className="ml-auto h-3.5 w-3.5 text-lime" />
        </div>
      </aside>
    </div>
  );
}

function MetricBox({
  label,
  value,
  highlight,
}: {
  label: string;
  value: string;
  highlight?: "lime" | "accent";
}) {
  return (
    <div className="rounded-2xl border border-line bg-panel p-3">
      <p className="text-[10px] text-muted">{label}</p>
      <p
        className={cn(
          "mt-1 text-[14px] font-semibold tabular-nums",
          highlight === "lime" ? "text-lime" : highlight === "accent" ? "text-accent" : "text-white"
        )}
      >
        {value}
      </p>
    </div>
  );
}

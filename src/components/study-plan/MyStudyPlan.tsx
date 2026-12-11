"use client";

import { useState } from "react";
import { CalendarPlus, Check, Clock, RotateCcw, Trash2 } from "lucide-react";
import { PanelCard } from "@/components/ui/Primitives";
import { cn } from "@/lib/utils/cn";
import type { StudentSnapshotPayload, StudyTaskSummary } from "@/types/student";

interface MyStudyPlanProps {
  studyPlan: StudentSnapshotPayload["studyPlan"];
  onMutateTask: (
    taskId: string,
    actionType: "COMPLETE_TASK" | "REOPEN_TASK" | "RESCHEDULE_TASK" | "CANCEL_TASK" | "UNDO_TASK",
    scheduledAt?: string
  ) => Promise<void>;
}

export function MyStudyPlan({ studyPlan, onMutateTask }: MyStudyPlanProps) {
  const [busyTaskId, setBusyTaskId] = useState<string | null>(null);

  const runAction = async (
    taskId: string,
    actionType: "COMPLETE_TASK" | "REOPEN_TASK" | "RESCHEDULE_TASK" | "CANCEL_TASK" | "UNDO_TASK",
    scheduledAt?: string
  ) => {
    if (busyTaskId) return;
    setBusyTaskId(taskId);
    try {
      await onMutateTask(taskId, actionType, scheduledAt);
    } finally {
      setBusyTaskId(null);
    }
  };

  const groups: Array<{
    key: string;
    label: string;
    items: StudyTaskSummary[];
    tone: string;
  }> = [
    { key: "overdue", label: "Overdue", items: studyPlan.overdue, tone: "text-down" },
    { key: "today", label: "Today", items: studyPlan.today, tone: "text-accent" },
    { key: "upcoming", label: "Upcoming", items: studyPlan.upcoming, tone: "text-lime" },
    { key: "completed", label: "Completed", items: studyPlan.completed, tone: "text-up" },
  ];

  const totalActive = studyPlan.overdue.length + studyPlan.today.length + studyPlan.upcoming.length;

  return (
    <PanelCard>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-[13px] font-semibold text-white">My Study Plan</h2>
          <p className="text-[11px] text-muted">
            {totalActive} active task(s) · updates live &amp; survives refresh
          </p>
        </div>
        <div className="flex items-center gap-1.5 text-[10px] text-muted">
          {studyPlan.availableSlots.slice(0, 2).map((slot) => (
            <span
              key={slot.dateKey}
              className="rounded-full border border-line bg-[#111111] px-2 py-0.5"
            >
              {slot.label}: {slot.availableMinutes}m free
            </span>
          ))}
        </div>
      </div>

      <div className="mt-3 space-y-3">
        {groups
          .filter((g) => g.items.length > 0)
          .map((group) => (
            <div key={group.key} className="space-y-1.5">
              <p className={cn("text-[10px] font-semibold uppercase tracking-wider", group.tone)}>
                {group.label} ({group.items.length})
              </p>

              {group.items.map((task) => {
                const isDone = task.status === "COMPLETED";
                const isBusy = busyTaskId === task.id;
                const formattedDate = new Intl.DateTimeFormat("en-IN", {
                  timeZone: "Asia/Kolkata",
                  month: "short",
                  day: "numeric",
                  hour: "2-digit",
                  minute: "2-digit",
                }).format(new Date(task.scheduledAt));

                return (
                  <div
                    key={task.id}
                    className={cn(
                      "rounded-2xl border p-3 transition-colors",
                      task.isOverdue
                        ? "border-down/35 bg-down/[0.05]"
                        : isDone
                          ? "border-line/40 bg-[#101010] opacity-75"
                          : "border-line/60 bg-[#121212]"
                    )}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex min-w-0 items-start gap-2.5">
                        <button
                          type="button"
                          disabled={isBusy}
                          aria-label={isDone ? `Reopen ${task.title}` : `Complete ${task.title}`}
                          onClick={() =>
                            runAction(task.id, isDone ? "REOPEN_TASK" : "COMPLETE_TASK")
                          }
                          className={cn(
                            "mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-md border transition-colors",
                            isDone
                              ? "border-up bg-up text-[#0d0d0d]"
                              : "border-[#4a4a4a] hover:border-accent"
                          )}
                        >
                          {isDone && <Check className="h-3 w-3" strokeWidth={3} />}
                        </button>

                        <div className="min-w-0">
                          <p
                            className={cn(
                              "text-[12px] font-medium leading-snug",
                              isDone ? "line-through text-muted" : "text-white"
                            )}
                          >
                            {task.title}
                          </p>
                          <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[10px] text-muted">
                            <span className="inline-flex items-center gap-1">
                              <Clock className="h-3 w-3" />
                              {formattedDate} ({task.durationMinutes}m)
                            </span>
                            {task.subjectName && <span>{task.subjectName}</span>}
                            {task.source === "BHAI_ACTION" && (
                              <span className="rounded bg-accent/15 px-1.5 py-0.5 text-[9px] font-semibold text-accent">
                                Bhai Plan
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-1">
                        {task.canUndo && (
                          <button
                            type="button"
                            disabled={isBusy}
                            title="Undo last change"
                            onClick={() => runAction(task.id, "UNDO_TASK")}
                            className="grid h-7 w-7 place-items-center rounded-full border border-line text-lime transition-colors hover:border-lime/50"
                          >
                            <RotateCcw className="h-3 w-3" />
                          </button>
                        )}
                        {!isDone && (
                          <button
                            type="button"
                            disabled={isBusy}
                            title="Reschedule +1 day"
                            onClick={() => {
                              const nextDay = new Date(Date.now() + 86_400_000).toISOString();
                              runAction(task.id, "RESCHEDULE_TASK", nextDay);
                            }}
                            className="grid h-7 w-7 place-items-center rounded-full border border-line text-soft transition-colors hover:border-accent/40 hover:text-white"
                          >
                            <CalendarPlus className="h-3 w-3" />
                          </button>
                        )}
                        <button
                          type="button"
                          disabled={isBusy}
                          title="Cancel task"
                          onClick={() => runAction(task.id, "CANCEL_TASK")}
                          className="grid h-7 w-7 place-items-center rounded-full border border-line text-muted transition-colors hover:border-down/50 hover:text-down"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ))}

        {groups.every((g) => g.items.length === 0) && (
          <p className="py-4 text-center text-[12px] text-muted">
            No scheduled tasks yet. Ask Bhai to build a study plan!
          </p>
        )}
      </div>
    </PanelCard>
  );
}

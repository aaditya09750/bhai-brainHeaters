"use client";

import { useState } from "react";
import { CalendarPlus, Check, Clock, RotateCcw, Trash2 } from "lucide-react";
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
    dotClass: string;
  }> = [
    { key: "overdue", label: "Overdue", items: studyPlan.overdue, dotClass: "bg-down" },
    { key: "today", label: "Today", items: studyPlan.today, dotClass: "bg-accent" },
    { key: "upcoming", label: "Upcoming", items: studyPlan.upcoming, dotClass: "bg-lime" },
    { key: "completed", label: "Completed", items: studyPlan.completed, dotClass: "bg-up" },
  ];

  const totalActive = studyPlan.overdue.length + studyPlan.today.length + studyPlan.upcoming.length;

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <h3 className="text-[13px] font-semibold text-white">My Study Plan</h3>
          <span className="rounded-full bg-white/[0.06] px-2 py-0.5 text-[10px] tabular-nums text-soft">
            {totalActive} active
          </span>
        </div>
        <div className="flex items-center gap-1.5 text-[10px] text-muted">
          {studyPlan.availableSlots.slice(0, 2).map((slot) => (
            <span
              key={slot.dateKey}
              className="rounded-full border border-white/[0.06] bg-[#101010] px-2 py-0.5"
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
            <div key={group.key}>
              <p className="mb-1 flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-muted">
                <span className={cn("h-1.5 w-1.5 rounded-full", group.dotClass)} />
                {group.label} ({group.items.length})
              </p>

              <div className="divide-y divide-white/[0.05]">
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
                        "group flex items-start justify-between gap-2 py-2.5 transition-colors",
                        isDone && "opacity-65"
                      )}
                    >
                      <div className="flex min-w-0 items-start gap-2.5">
                        <button
                          type="button"
                          disabled={isBusy}
                          aria-label={isDone ? `Reopen ${task.title}` : `Complete ${task.title}`}
                          onClick={() =>
                            runAction(task.id, isDone ? "REOPEN_TASK" : "COMPLETE_TASK")
                          }
                          className={cn(
                            "relative mt-0.5 grid h-4 w-4 shrink-0 place-items-center rounded-[5px] border transition-colors before:absolute before:-inset-2",
                            isDone
                              ? "border-up bg-up text-[#0d0d0d]"
                              : task.isOverdue
                                ? "border-down/60 hover:border-accent"
                                : "border-[#4a4a4a] hover:border-accent"
                          )}
                        >
                          {isDone && <Check className="h-2.5 w-2.5" strokeWidth={3} />}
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
                          <div className="mt-0.5 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[10px] text-muted">
                            <span
                              className={cn(
                                "inline-flex items-center gap-1",
                                task.isOverdue && !isDone && "text-down"
                              )}
                            >
                              <Clock className="h-3 w-3" />
                              {formattedDate} · {task.durationMinutes}m
                            </span>
                            {task.subjectName && <span>{task.subjectName}</span>}
                            {task.source === "BHAI_ACTION" && (
                              <span className="rounded bg-accent/15 px-1.5 py-0.2 text-[9px] font-semibold text-accent">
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
                            className="grid h-7 w-7 place-items-center rounded-full text-lime transition-colors hover:bg-white/[0.06]"
                          >
                            <RotateCcw className="h-3.5 w-3.5" />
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
                            className="grid h-7 w-7 place-items-center rounded-full text-soft transition-colors hover:bg-white/[0.06] hover:text-white"
                          >
                            <CalendarPlus className="h-3.5 w-3.5" />
                          </button>
                        )}
                        <button
                          type="button"
                          disabled={isBusy}
                          title="Cancel task"
                          onClick={() => runAction(task.id, "CANCEL_TASK")}
                          className="grid h-7 w-7 place-items-center rounded-full text-muted transition-colors hover:bg-white/[0.06] hover:text-down"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}

        {groups.every((g) => g.items.length === 0) && (
          <p className="py-6 text-center text-[12px] text-muted">
            No scheduled tasks yet. Ask Bhai to build a study plan!
          </p>
        )}
      </div>
    </div>
  );
}

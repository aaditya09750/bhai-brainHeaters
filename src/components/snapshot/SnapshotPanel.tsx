"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  BookOpen,
  CalendarClock,
  Flame,
  GraduationCap,
  Layers,
  Play,
} from "lucide-react";
import { StudyAnalyticsCard } from "@/components/analytics/StudyAnalyticsCard";
import { MyStudyPlan } from "@/components/study-plan/MyStudyPlan";
import {
  CountUp,
  PanelCard,
  PillTabs,
  ProgressBar,
  SeverityBadge,
  StatTile,
  type PillTabItem,
} from "@/components/ui";
import type { StudentSnapshotPayload } from "@/types/student";

type RightTab = "plan" | "gaps" | "saved";

interface SnapshotPanelProps {
  snapshot: StudentSnapshotPayload;
  onMutateTask: (
    taskId: string,
    actionType: "COMPLETE_TASK" | "REOPEN_TASK" | "RESCHEDULE_TASK" | "CANCEL_TASK" | "UNDO_TASK",
    scheduledAt?: string
  ) => Promise<void>;
}

export function SnapshotPanel({ snapshot, onMutateTask }: SnapshotPanelProps) {
  const [tab, setTab] = useState<RightTab>("plan");
  const { student, subjects, weakModules, artifacts, analytics, studyPlan } = snapshot;

  const pluto = artifacts.filter((a) => a.agentType === "PLUTO");
  const kabir = artifacts.filter((a) => a.agentType === "KABIR");
  const lilic = artifacts.filter((a) => a.agentType === "LILIC");

  const activeTasksCount =
    studyPlan.overdue.length + studyPlan.today.length + studyPlan.upcoming.length;
  const weakCount = weakModules.filter(
    (m) => m.dataAvailable && (m.quizScore ?? m.labScore ?? 100) < 60
  ).length;

  const tabs: PillTabItem<RightTab>[] = [
    { value: "plan", label: "Plan & Progress", count: activeTasksCount },
    { value: "gaps", label: "Gaps & Stats", count: weakCount },
    { value: "saved", label: "Saved Work", count: artifacts.length },
  ];

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3">
      {/* Compact Student Snapshot Header */}
      <PanelCard className="shrink-0 p-4 sm:p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h2 className="truncate text-[15px] font-semibold text-white">{student.name}</h2>
              <span className="text-[11px] text-muted">Sem {student.semester}</span>
            </div>
            <p className="truncate text-[11px] text-muted">
              {student.branch} · {student.university} ({student.regulationYear})
            </p>
          </div>
          {analytics.nearestExamDays !== null && (
            <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-accent/35 bg-accent/12 px-2.5 py-1 text-[11px] font-medium text-accent">
              <CalendarClock className="h-3.5 w-3.5" />
              {analytics.nearestExamSubject}: {analytics.nearestExamDays}d left
            </span>
          )}
        </div>

        {/* Borderless Dashboard Opus-style KPI Strip */}
        <div className="mt-3.5 grid grid-cols-2 gap-3 border-t border-white/[0.06] pt-3.5 min-[420px]:grid-cols-3">
          <StatTile
            icon={<GraduationCap className="h-4 w-4" strokeWidth={1.7} />}
            label="Completion"
            value={
              <>
                <CountUp value={analytics.overallCompletionPercent} />%
              </>
            }
            tone="accent"
          />
          <StatTile
            icon={<Flame className="h-4 w-4" strokeWidth={1.7} />}
            label="Streak"
            value={
              <>
                <CountUp value={analytics.studyStreakDays} />d
              </>
            }
            tone="lime"
          />
          <StatTile
            icon={<Layers className="h-4 w-4" strokeWidth={1.7} />}
            label="Week Hrs"
            value={`${(analytics.weeklyStudyMinutes / 60).toFixed(1)}h`}
            tone="up"
            className="col-span-2 min-[420px]:col-span-1"
          />
        </div>
      </PanelCard>

      {/* Unified Tabbed Workspace Card */}
      <PanelCard className="flex min-h-0 flex-1 flex-col overflow-hidden p-0 sm:p-0">
        <div className="scroll-thin shrink-0 overflow-x-auto border-b border-white/[0.06] px-4 py-2.5">
          <PillTabs
            ariaLabel="Right workspace sections"
            items={tabs}
            value={tab}
            onChange={setTab}
            fullWidth
          />
        </div>

        <div className="scroll-thin min-h-0 flex-1 space-y-5 overflow-y-auto p-4 sm:p-5">
          {tab === "plan" && (
            <>
              <MyStudyPlan studyPlan={studyPlan} onMutateTask={onMutateTask} />

              <div className="border-t border-white/[0.06] pt-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-[13px] font-semibold text-white">Subject Progress</h3>
                  <span className="text-[11px] text-muted">{subjects.length} enrolled</span>
                </div>

                <div className="mt-2.5 divide-y divide-white/[0.05]">
                  {subjects.map((s) => (
                    <div key={s.subjectId} className="py-3 first:pt-1 last:pb-0">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex min-w-0 items-center gap-2">
                          <span className="truncate text-[12px] font-medium text-white">
                            {s.name}
                          </span>
                          {s.atktStatus && (
                            <span className="shrink-0 rounded-full bg-[#3a1f1b] px-2 py-0.5 text-[9px] font-semibold text-[#f58a76]">
                              ATKT
                            </span>
                          )}
                        </div>
                        <span className="shrink-0 text-[12px] font-semibold tabular-nums text-white">
                          {s.completionPercent}%
                        </span>
                      </div>

                      <div className="mt-2">
                        <ProgressBar
                          value={s.completionPercent}
                          tone={s.completionPercent >= 70 ? "up" : s.atktStatus ? "accent" : "lime"}
                        />
                      </div>

                      <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2 text-[10px] text-muted">
                        <span>
                          {s.remainingPages}p left ({s.completedPages}/{s.totalPages} BH Notes)
                        </span>
                        <span>
                          PYQs {s.pyqCompleted}/{s.pyqTotal}
                          {s.vivaTotal > 0 && ` · VIVA ${s.vivaCompleted}/${s.vivaTotal}`}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}

          {tab === "gaps" && (
            <>
              <div>
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-[13px] font-semibold text-white">Module Weak Topics</h3>
                  <span className="text-[10px] text-muted">App Priority Bands</span>
                </div>

                <div className="mt-2 divide-y divide-white/[0.05]">
                  {weakModules.map((m) => (
                    <div
                      key={m.id}
                      className="flex items-center justify-between gap-2 py-2.5 first:pt-1 last:pb-0"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-[12px] font-medium text-white">
                          Mod {m.moduleNumber}: {m.moduleName}
                        </p>
                        <p className="text-[10px] text-muted">
                          {m.subjectName} ·{" "}
                          {m.dataAvailable
                            ? `Quiz ${m.quizScore ?? "N/A"}%${m.labScore !== null ? ` · Lab ${m.labScore}%` : ""}`
                            : "Not attempted yet"}
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-2">
                        <SeverityBadge band={m.band} />
                        <Link
                          href={`/quiz/${m.id}?studentId=${encodeURIComponent(student.id)}`}
                          title={`Practice ${m.moduleName}`}
                          className="grid h-7 w-7 place-items-center rounded-full border border-white/[0.08] bg-[#101010] text-soft transition-colors hover:border-accent/50 hover:text-accent"
                        >
                          <Play className="h-3 w-3" />
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="border-t border-white/[0.06] pt-4">
                <StudyAnalyticsCard
                  dailyMinutes={analytics.dailyMinutes}
                  weeklyMinutes={analytics.weeklyStudyMinutes}
                  weeklyTargetMinutes={analytics.weeklyTargetMinutes}
                />
              </div>
            </>
          )}

          {tab === "saved" && (
            <div className="space-y-4">
              {artifacts.length === 0 ? (
                <p className="py-8 text-center text-[12px] text-muted">
                  No saved Pluto, Kabir, or Lilic artifacts yet.
                </p>
              ) : (
                [
                  {
                    label: "Pluto Notes",
                    items: pluto,
                    badgeClass: "text-lime bg-lime/10",
                  },
                  {
                    label: "Kabir Packs",
                    items: kabir,
                    badgeClass: "text-accent bg-accent/10",
                  },
                  {
                    label: "Lilic Doubts",
                    items: lilic,
                    badgeClass: "text-[#8fb2ef] bg-[#8fb2ef]/10",
                  },
                ]
                  .filter((g) => g.items.length > 0)
                  .map((group) => (
                    <div key={group.label}>
                      <p className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-muted">
                        {group.label}
                      </p>
                      <div className="divide-y divide-white/[0.05]">
                        {group.items.map((item) => (
                          <Link
                            key={item.id}
                            href={`/artifacts/${item.id}?studentId=${encodeURIComponent(student.id)}`}
                            className="group flex items-center justify-between gap-2 py-2.5 transition-colors"
                          >
                            <div className="flex min-w-0 items-center gap-2.5">
                              <BookOpen className="h-3.5 w-3.5 shrink-0 text-muted group-hover:text-accent" />
                              <div className="min-w-0">
                                <p className="truncate text-[12px] font-medium text-white group-hover:text-accent">
                                  {item.title}
                                </p>
                                <p className="truncate text-[10px] text-muted">
                                  {item.subjectName} · {item.description}
                                </p>
                              </div>
                            </div>
                            <div className="flex shrink-0 items-center gap-1.5">
                              <span
                                className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${group.badgeClass}`}
                              >
                                {item.agentType}
                              </span>
                              <ArrowUpRight className="h-3.5 w-3.5 text-muted group-hover:text-white" />
                            </div>
                          </Link>
                        ))}
                      </div>
                    </div>
                  ))
              )}
            </div>
          )}
        </div>
      </PanelCard>
    </div>
  );
}

"use client";

import Link from "next/link";
import { BookOpen, CalendarClock, Flame, GraduationCap, Layers, Play } from "lucide-react";
import { CountUp } from "@/components/ui/Motion";
import { PanelCard, ProgressBar, SeverityBadge } from "@/components/ui/Primitives";
import type { StudentSnapshotPayload } from "@/types/student";

export function SnapshotPanel({ snapshot }: { snapshot: StudentSnapshotPayload }) {
  const { student, subjects, weakModules, artifacts, analytics } = snapshot;

  const pluto = artifacts.filter((a) => a.agentType === "PLUTO");
  const kabir = artifacts.filter((a) => a.agentType === "KABIR");
  const lilic = artifacts.filter((a) => a.agentType === "LILIC");

  return (
    <div className="space-y-4">
      {/* Student Snapshot KPI Card */}
      <PanelCard>
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <p className="text-[11px] font-medium text-accent">
              Sem {student.semester} · {student.branch}
            </p>
            <h2 className="mt-0.5 text-[16px] font-semibold text-white">{student.name}</h2>
            <p className="text-[11px] text-muted">
              {student.university} ({student.regulationYear})
            </p>
          </div>
          {analytics.nearestExamDays !== null && (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-accent/40 bg-accent/15 px-3 py-1 text-[11px] font-semibold text-accent">
              <CalendarClock className="h-3.5 w-3.5" />
              {analytics.nearestExamSubject}: {analytics.nearestExamDays}d left
            </span>
          )}
        </div>

        <div className="mt-4 grid grid-cols-3 gap-2.5">
          <div className="rounded-2xl border border-line/70 bg-[#111111] p-3">
            <div className="flex items-center gap-1.5 text-[10px] text-muted">
              <GraduationCap className="h-3.5 w-3.5 text-accent" />
              <span>Completion</span>
            </div>
            <p className="mt-1.5 text-[20px] font-semibold leading-none tabular-nums text-white">
              <CountUp value={analytics.overallCompletionPercent} />%
            </p>
          </div>

          <div className="rounded-2xl border border-line/70 bg-[#111111] p-3">
            <div className="flex items-center gap-1.5 text-[10px] text-muted">
              <Flame className="h-3.5 w-3.5 text-lime" />
              <span>Streak</span>
            </div>
            <p className="mt-1.5 text-[20px] font-semibold leading-none tabular-nums text-white">
              <CountUp value={analytics.studyStreakDays} />d
            </p>
          </div>

          <div className="rounded-2xl border border-line/70 bg-[#111111] p-3">
            <div className="flex items-center gap-1.5 text-[10px] text-muted">
              <Layers className="h-3.5 w-3.5 text-up" />
              <span>Week Hrs</span>
            </div>
            <p className="mt-1.5 text-[20px] font-semibold leading-none tabular-nums text-white">
              {(analytics.weeklyStudyMinutes / 60).toFixed(1)}h
            </p>
          </div>
        </div>
      </PanelCard>

      {/* Subject & Material Progress */}
      <PanelCard>
        <div className="flex items-center justify-between">
          <h2 className="text-[13px] font-semibold text-white">Subject &amp; Material Progress</h2>
          <span className="text-[11px] text-muted">{subjects.length} subject(s)</span>
        </div>

        <div className="mt-3 space-y-3.5">
          {subjects.map((s) => (
            <div key={s.subjectId} className="rounded-2xl border border-line/60 bg-[#121212] p-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex min-w-0 items-center gap-2">
                  <span className="truncate text-[13px] font-semibold text-white">{s.name}</span>
                  {s.atktStatus && (
                    <span className="shrink-0 rounded-full bg-[#3a1f1b] px-2 py-0.5 text-[10px] font-semibold text-[#f58a76]">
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

              <div className="mt-2 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-[11px] text-muted">
                <span>
                  {s.remainingPages} pages left ({s.completedPages}/{s.totalPages} BH Notes)
                </span>
                <span>
                  PYQs:{" "}
                  <strong className="text-soft">
                    {s.pyqCompleted}/{s.pyqTotal}
                  </strong>
                  {s.vivaTotal > 0 && (
                    <>
                      {" "}
                      · VIVA:{" "}
                      <strong className="text-soft">
                        {s.vivaCompleted}/{s.vivaTotal}
                      </strong>
                    </>
                  )}
                </span>
              </div>
            </div>
          ))}
        </div>
      </PanelCard>

      {/* Weak Subjects & Modules */}
      <PanelCard>
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-[13px] font-semibold text-white">
            Module Performance &amp; Weak Gaps
          </h2>
          <span className="text-[10px] text-muted">App Priority Bands</span>
        </div>

        <div className="mt-3 space-y-2">
          {weakModules.slice(0, 6).map((m) => (
            <div
              key={m.id}
              className="flex items-center justify-between gap-2 rounded-2xl border border-line/60 bg-[#121212] px-3 py-2.5"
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
                  className="grid h-7 w-7 place-items-center rounded-full border border-line bg-panel text-soft transition-colors hover:border-accent/50 hover:text-accent"
                >
                  <Play className="h-3 w-3" />
                </Link>
              </div>
            </div>
          ))}
        </div>
      </PanelCard>

      {/* Saved Agent Work */}
      <PanelCard>
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-[13px] font-semibold text-white">Saved Agent Work</h2>
          <span className="text-[11px] text-muted">{artifacts.length} items</span>
        </div>

        {artifacts.length === 0 ? (
          <p className="mt-2 text-[12px] text-muted">
            No saved Pluto, Kabir, or Lilic artifacts yet.
          </p>
        ) : (
          <div className="mt-3 space-y-2.5">
            {[
              {
                label: "Pluto Notes",
                items: pluto,
                badgeClass: "text-lime border-lime/30 bg-lime/10",
              },
              {
                label: "Kabir Packs",
                items: kabir,
                badgeClass: "text-accent border-accent/30 bg-accent/10",
              },
              {
                label: "Lilic Doubts",
                items: lilic,
                badgeClass: "text-[#8fb2ef] border-[#8fb2ef]/30 bg-[#8fb2ef]/10",
              },
            ]
              .filter((g) => g.items.length > 0)
              .map((group) => (
                <div key={group.label} className="space-y-1.5">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-muted">
                    {group.label}
                  </p>
                  {group.items.map((item) => (
                    <Link
                      key={item.id}
                      href={`/artifacts/${item.id}?studentId=${encodeURIComponent(student.id)}`}
                      className="flex items-center justify-between gap-2 rounded-2xl border border-line/60 bg-[#121212] px-3 py-2 transition-colors hover:border-[#3d3d3d] hover:bg-panel-2"
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <BookOpen className="h-3.5 w-3.5 shrink-0 text-soft" />
                        <div className="min-w-0">
                          <p className="truncate text-[12px] font-medium text-white">
                            {item.title}
                          </p>
                          <p className="truncate text-[10px] text-muted">{item.subjectName}</p>
                        </div>
                      </div>
                      <span
                        className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-medium ${group.badgeClass}`}
                      >
                        {item.agentType}
                      </span>
                    </Link>
                  ))}
                </div>
              ))}
          </div>
        )}
      </PanelCard>
    </div>
  );
}

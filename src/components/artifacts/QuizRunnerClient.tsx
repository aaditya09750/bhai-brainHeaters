"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Award,
  CheckCircle2,
  ClipboardCheck,
  Loader2,
  RotateCcw,
  Target,
} from "lucide-react";
import { SubpageHeader } from "@/components/layout/SubpageHeader";
import {
  PanelCard,
  ProgressBar,
  QuizOptionRow,
  SeverityBadge,
  StatTile,
  type QuizOptionReviewState,
} from "@/components/ui";
import { classifyScoreBand } from "@/lib/constants/grading";
import { cn } from "@/lib/utils/cn";

interface QuizQuestion {
  id: string;
  prompt: string;
  options: string[];
  correctIndex: number;
  rationale: string;
}

const OPTION_LETTERS = ["A", "B", "C", "D"] as const;

function buildModuleQuestions(moduleName: string, subjectName: string): QuizQuestion[] {
  const lower = moduleName.toLowerCase();
  if (lower.includes("deadlock")) {
    return [
      {
        id: "q1",
        prompt: "Which set represents all 4 Coffman conditions required for a deadlock?",
        options: [
          "Mutual Exclusion, Hold & Wait, No Preemption, Circular Wait",
          "Paging, Segmentation, Thrashing, Starvation",
          "FCFS, SJF, Round Robin, Priority",
          "Fork, Exec, Wait, Exit",
        ],
        correctIndex: 0,
        rationale:
          "Deadlock requires all four Coffman conditions simultaneously: Mutual Exclusion, Hold & Wait, No Preemption, and Circular Wait.",
      },
      {
        id: "q2",
        prompt: "In Banker's Algorithm, how is the Need matrix computed?",
        options: [
          "Need = Available + Allocation",
          "Need = Max - Allocation",
          "Need = Allocation - Max",
          "Need = Work - Max",
        ],
        correctIndex: 1,
        rationale:
          "Remaining resource demand equals maximum declared need minus currently allocated units (Need = Max - Allocation).",
      },
      {
        id: "q3",
        prompt: "If a cycle exists in a Resource Allocation Graph with single-instance resources:",
        options: [
          "A deadlock is impossible",
          "A deadlock definitely exists",
          "The system is guaranteed safe",
          "Preemption occurred automatically",
        ],
        correctIndex: 1,
        rationale:
          "With single-instance resource types, a cycle in the RAG is both necessary and sufficient for deadlock.",
      },
      {
        id: "q4",
        prompt: "Which strategy breaks the Hold and Wait condition?",
        options: [
          "Assigning numeric ordering to resource types",
          "Requiring a process to request all resources before execution",
          "Running Banker's safety check every second",
          "Killing the highest-priority process",
        ],
        correctIndex: 1,
        rationale:
          "Allocating all needed resources up front ensures a process never holds one resource while waiting for another.",
      },
      {
        id: "q5",
        prompt: "What does a safe sequence in Banker's Algorithm prove about the system state?",
        options: [
          "Every process can finish without deadlock under available + released resources",
          "All processes are currently blocked on I/O",
          "CPU utilization is strictly 100%",
          "Preemption is enabled on all mutexes",
        ],
        correctIndex: 0,
        rationale:
          "A safe state guarantees at least one execution order <P1, P2, ...> where every process gets enough resources to complete.",
      },
    ];
  }

  return [
    {
      id: "q1",
      prompt: `What is the primary engineering goal of ${moduleName} in ${subjectName}?`,
      options: [
        "Improving correctness, throughput, and predictable resource behavior",
        "Disabling all error handling to maximize speed",
        "Eliminating test cases before compilation",
        "Hardcoding single-user values",
      ],
      correctIndex: 0,
      rationale:
        "Core computer engineering modules balance correctness, predictable latency/memory bounds, and scalable throughput.",
    },
    {
      id: "q2",
      prompt: `Which exam strategy maximizes marks on ${moduleName} numericals?`,
      options: [
        "Skipping intermediate tables and writing only final output",
        "Showing step-by-step state transitions, formulas, and boundary checks",
        "Ignoring constraints and edge cases",
        "Guessing thresholds without verification",
      ],
      correctIndex: 1,
      rationale:
        "University answer keys award step marks for formulas, transition tables, base cases, and edge-condition checks.",
    },
    {
      id: "q3",
      prompt: `When reviewing weak concepts in ${moduleName}, what should you combine first?`,
      options: [
        "Saved Pluto notes + Kabir practice drills + PYQ timing",
        "Reading random unrelated chapters",
        "Skipping lab experiments",
        "Relying only on passive reading without practice",
      ],
      correctIndex: 0,
      rationale:
        "Pairing concept notes with targeted practice questions and timed PYQs closes recall and application gaps fastest.",
    },
    {
      id: "q4",
      prompt: `Why should boundary inputs and edge cases be checked explicitly in ${moduleName}?`,
      options: [
        "Edge cases only apply during compilation",
        "Boundary states expose off-by-one errors, base cases, and worst-case bottlenecks",
        "They can be safely assumed without testing",
        "They decrease exam readability",
      ],
      correctIndex: 1,
      rationale:
        "Empty inputs, zero capacities, tie conditions, and worst-case inputs reveal where naive logic fails.",
    },
    {
      id: "q5",
      prompt: `After finishing this ${moduleName} practice quiz, what happens in Bhai?`,
      options: [
        "Nothing is saved",
        "Your updated module quiz score persists in PostgreSQL and updates Weak Topics",
        "All other student personas are overwritten",
        "Previous study tasks are deleted",
      ],
      correctIndex: 1,
      rationale:
        "Submitting writes your verified score and a 15-minute study session directly into PostgreSQL for your active persona.",
    },
  ];
}

export function QuizRunnerClient({
  studentId,
  studentName,
  studentSemester,
  moduleId,
  moduleName,
  subjectName,
  subjectCode,
  currentScore,
  quizAttempts,
}: {
  studentId: string;
  studentName: string;
  studentSemester: number;
  moduleId: string;
  moduleName: string;
  subjectName: string;
  subjectCode: string;
  currentScore: number | null;
  quizAttempts: number;
}) {
  const router = useRouter();
  const questions = buildModuleQuestions(moduleName, subjectName);
  const [previousScore, setPreviousScore] = useState(currentScore);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [submitting, setSubmitting] = useState(false);
  const [submittedScore, setSubmittedScore] = useState<number | null>(null);
  const [savedAttempts, setSavedAttempts] = useState(quizAttempts);
  const [error, setError] = useState<string | null>(null);

  const answeredCount = questions.filter((q) => answers[q.id] !== undefined).length;
  const allAnswered = answeredCount === questions.length;
  const remainingCount = questions.length - answeredCount;
  const completionPct = Math.round((answeredCount / questions.length) * 100);
  const correctCount = questions.filter((q) => answers[q.id] === q.correctIndex).length;
  const effectiveScore = submittedScore ?? previousScore;
  const activeBand = classifyScoreBand(effectiveScore);
  const firstName = studentName.split(" ")[0] ?? studentName;

  const scoreDelta =
    submittedScore !== null && previousScore !== null ? submittedScore - previousScore : null;

  const scrollToQuestion = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "center" });
  };

  const handleReset = () => {
    if (submittedScore !== null) {
      setPreviousScore(submittedScore);
    }
    setAnswers({});
    setSubmittedScore(null);
    setError(null);
  };

  const handleSubmit = async () => {
    if (!allAnswered || submitting) return;
    setSubmitting(true);
    setError(null);

    const scorePercent = Math.round((correctCount / questions.length) * 100);

    try {
      const res = await fetch("/api/actions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          studentId,
          actionType: "SUBMIT_QUIZ_ATTEMPT",
          payload: { moduleId, scorePercent },
        }),
      });
      if (!res.ok) {
        throw new Error("Failed to save quiz score");
      }
      setSubmittedScore(scorePercent);
      setSavedAttempts((prev) => prev + 1);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Submission failed");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto w-full max-w-5xl">
      <SubpageHeader
        sectionLabel="Practice Drill"
        contextBadge={
          <span className="inline-flex h-9 items-center gap-1.5 rounded-full border border-white/[0.07] bg-panel px-3 text-[11px] font-medium text-soft">
            <span className="h-1.5 w-1.5 rounded-full bg-accent" />
            {firstName} · Sem {studentSemester}
          </span>
        }
      />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1fr_300px] lg:items-start xl:grid-cols-[1fr_320px]">
        {/* Main Question Stream */}
        <PanelCard className="p-5 sm:p-7">
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-white/[0.06] pb-5">
            <div className="min-w-0">
              <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-accent">
                {subjectCode} · {subjectName}
              </p>
              <h1 className="mt-1 text-[21px] font-semibold tracking-tight text-white sm:text-[24px]">
                {moduleName}
              </h1>
              <p className="mt-1.5 text-[12px] text-muted">
                {questions.length}-question diagnostic drill · Persists mastery directly to
                PostgreSQL
              </p>
            </div>
            <div className="flex items-center gap-2">
              <SeverityBadge band={activeBand} />
              <span className="rounded-full border border-white/[0.08] bg-[#101010] px-2.5 py-1 text-[11px] font-medium tabular-nums text-soft">
                {effectiveScore !== null ? `${effectiveScore}%` : "Unattempted"}
              </span>
            </div>
          </div>

          <div className="divide-y divide-white/[0.06]">
            {questions.map((q, idx) => {
              const selectedIdx = answers[q.id];
              const isSubmitted = submittedScore !== null;
              const isQuestionCorrect = isSubmitted && selectedIdx === q.correctIndex;

              return (
                <fieldset key={q.id} id={q.id} className="py-5 first:pt-6 last:pb-1 sm:py-6">
                  <legend className="sr-only">
                    Question {idx + 1}: {q.prompt}
                  </legend>
                  <div className="flex items-start gap-3">
                    <span
                      className={cn(
                        "mt-0.5 inline-flex h-6 min-w-7 shrink-0 items-center justify-center rounded-md border px-1.5 font-mono text-[11px] font-semibold tabular-nums",
                        isSubmitted
                          ? isQuestionCorrect
                            ? "border-up/40 bg-up/15 text-up"
                            : "border-down/40 bg-down/15 text-down"
                          : selectedIdx !== undefined
                            ? "border-accent/40 bg-accent/15 text-accent"
                            : "border-white/[0.08] bg-[#101010] text-muted"
                      )}
                    >
                      {String(idx + 1).padStart(2, "0")}
                    </span>
                    <p className="text-[14px] font-medium leading-relaxed text-white sm:text-[15px]">
                      {q.prompt}
                    </p>
                  </div>

                  <div
                    role="radiogroup"
                    aria-label={`Question ${idx + 1}`}
                    className="mt-3.5 space-y-2 sm:pl-10"
                  >
                    {q.options.map((opt, optIdx) => {
                      const selected = selectedIdx === optIdx;
                      let reviewState: QuizOptionReviewState = "neutral";
                      if (isSubmitted) {
                        if (selected && optIdx === q.correctIndex) reviewState = "correct";
                        else if (selected && optIdx !== q.correctIndex) reviewState = "wrong";
                        else if (optIdx === q.correctIndex) reviewState = "missed-correct";
                      }

                      return (
                        <QuizOptionRow
                          key={opt}
                          letter={OPTION_LETTERS[optIdx] ?? String(optIdx + 1)}
                          label={opt}
                          selected={selected}
                          disabled={isSubmitted}
                          reviewState={reviewState}
                          onSelect={() => setAnswers((prev) => ({ ...prev, [q.id]: optIdx }))}
                        />
                      );
                    })}

                    {isSubmitted && (
                      <div className="mt-2.5 rounded-xl border border-white/[0.06] bg-[#101010] px-3.5 py-2.5 text-[12px] leading-relaxed text-soft">
                        <span className="font-semibold text-white">Key takeaway: </span>
                        {q.rationale}
                      </div>
                    )}
                  </div>
                </fieldset>
              );
            })}
          </div>

          {submittedScore === null && (
            <div className="mt-6 space-y-2 border-t border-white/[0.06] pt-5 lg:hidden">
              {error && (
                <p className="rounded-xl border border-down/35 bg-down/10 px-3 py-2 text-[12px] text-down">
                  {error}
                </p>
              )}
              <button
                type="button"
                disabled={!allAnswered || submitting}
                onClick={handleSubmit}
                className="flex h-11 w-full items-center justify-center gap-2 rounded-full bg-accent px-4 text-[13px] font-semibold text-[#171717] transition-colors hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-40"
              >
                {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                <span>
                  {submitting
                    ? "Saving to PostgreSQL..."
                    : allAnswered
                      ? "Submit Quiz & Save Score"
                      : `Answer ${remainingCount} more question${remainingCount === 1 ? "" : "s"}`}
                </span>
              </button>
            </div>
          )}
        </PanelCard>

        {/* Sticky Drill Telemetry & Action Rail */}
        <aside className="lg:sticky lg:top-5">
          <PanelCard className="space-y-5 p-5">
            <div className="flex items-center justify-between gap-2">
              <p className="text-[12px] font-semibold uppercase tracking-[0.12em] text-soft">
                {submittedScore !== null ? "Drill Summary" : "Drill Progress"}
              </p>
              <span
                className={cn(
                  "rounded-full border px-2.5 py-0.5 text-[10px] font-semibold",
                  submittedScore !== null
                    ? "border-up/40 bg-up/10 text-up"
                    : "border-white/[0.08] bg-[#101010] text-muted"
                )}
              >
                {submittedScore !== null ? "Saved to DB" : "Live"}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3 border-y border-white/[0.06] py-4">
              <StatTile
                icon={
                  submittedScore !== null ? (
                    <Award className="h-4 w-4" strokeWidth={1.8} />
                  ) : (
                    <Target className="h-4 w-4" strokeWidth={1.8} />
                  )
                }
                tone={submittedScore !== null ? "up" : "accent"}
                label={submittedScore !== null ? "New Score" : "Previous"}
                value={effectiveScore !== null ? `${effectiveScore}%` : "—"}
                sublabel={
                  scoreDelta !== null ? `${scoreDelta >= 0 ? "+" : ""}${scoreDelta}%` : undefined
                }
              />
              <StatTile
                icon={<ClipboardCheck className="h-4 w-4" strokeWidth={1.8} />}
                tone={allAnswered ? "up" : "lime"}
                label={submittedScore !== null ? "Correct" : "Answered"}
                value={
                  submittedScore !== null
                    ? `${correctCount}/${questions.length}`
                    : `${answeredCount}/${questions.length}`
                }
                sublabel={`${savedAttempts} run${savedAttempts === 1 ? "" : "s"}`}
              />
            </div>

            <div>
              <div className="mb-2 flex items-center justify-between text-[11px]">
                <span className="text-muted">Completion</span>
                <span className="font-mono tabular-nums text-soft">
                  {submittedScore !== null ? "100%" : `${completionPct}%`}
                </span>
              </div>
              <ProgressBar
                value={submittedScore !== null ? 100 : completionPct}
                tone={
                  submittedScore !== null
                    ? submittedScore >= 75
                      ? "up"
                      : submittedScore >= 50
                        ? "lime"
                        : "accent"
                    : allAnswered
                      ? "up"
                      : "accent"
                }
              />
            </div>

            {/* Question Jump Map */}
            <div>
              <p className="mb-2 text-[11px] font-medium text-muted">Question Map</p>
              <div className="grid grid-cols-5 gap-1.5">
                {questions.map((q, idx) => {
                  const chosen = answers[q.id];
                  const isAnswered = chosen !== undefined;
                  const isSubmitted = submittedScore !== null;
                  const isRight = isSubmitted && chosen === q.correctIndex;

                  return (
                    <button
                      key={q.id}
                      type="button"
                      onClick={() => scrollToQuestion(q.id)}
                      className={cn(
                        "flex h-9 items-center justify-center rounded-xl border font-mono text-[11px] font-semibold tabular-nums transition-colors",
                        isSubmitted
                          ? isRight
                            ? "border-up/45 bg-up/15 text-up"
                            : "border-down/45 bg-down/15 text-down"
                          : isAnswered
                            ? "border-accent/50 bg-accent/15 text-accent"
                            : "border-white/[0.07] bg-[#101010] text-muted hover:border-white/[0.18] hover:text-white"
                      )}
                    >
                      {String(idx + 1).padStart(2, "0")}
                    </button>
                  );
                })}
              </div>
            </div>

            {error && (
              <p className="rounded-xl border border-down/35 bg-down/10 px-3 py-2 text-[12px] text-down">
                {error}
              </p>
            )}

            {submittedScore !== null ? (
              <div className="space-y-2.5 border-t border-white/[0.06] pt-4">
                <div className="flex items-start gap-2.5 rounded-2xl border border-up/35 bg-up/[0.07] p-3">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-up" strokeWidth={2} />
                  <p className="text-[12px] leading-relaxed text-soft">
                    Updated <strong className="text-white">{moduleName}</strong> score to{" "}
                    <strong className="text-white">{submittedScore}%</strong> and logged a 15-minute
                    practice session.
                  </p>
                </div>

                <Link
                  href="/"
                  className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-full bg-accent px-4 text-[12px] font-semibold text-[#171717] transition-colors hover:bg-accent-hover"
                >
                  <ArrowLeft className="h-3.5 w-3.5" strokeWidth={2} />
                  <span>Return to Updated Snapshot</span>
                </Link>

                <button
                  type="button"
                  onClick={handleReset}
                  className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-full border border-white/[0.08] bg-[#101010] px-4 text-[12px] font-medium text-soft transition-colors hover:border-white/[0.18] hover:text-white"
                >
                  <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.8} />
                  <span>Retake Drill</span>
                </button>
              </div>
            ) : (
              <div className="space-y-2 border-t border-white/[0.06] pt-4">
                <button
                  type="button"
                  disabled={!allAnswered || submitting}
                  onClick={handleSubmit}
                  className="flex h-11 w-full items-center justify-center gap-2 rounded-full bg-accent px-4 text-[13px] font-semibold text-[#171717] transition-colors hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-40"
                >
                  {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                  <span>
                    {submitting
                      ? "Saving to PostgreSQL..."
                      : allAnswered
                        ? "Submit Quiz & Save Score"
                        : `Answer ${remainingCount} more question${remainingCount === 1 ? "" : "s"}`}
                  </span>
                </button>
                <p className="text-center text-[11px] text-muted">
                  Weak Topics and Study Snapshot update automatically on submit.
                </p>
              </div>
            )}
          </PanelCard>
        </aside>
      </div>
    </div>
  );
}

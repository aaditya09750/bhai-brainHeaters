"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, CheckCircle2, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils/cn";

interface QuizQuestion {
  id: string;
  prompt: string;
  options: string[];
  correctIndex: number;
}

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
    },
    {
      id: "q4",
      prompt: `After finishing this ${moduleName} practice quiz, what happens in Bhai?`,
      options: [
        "Nothing is saved",
        "Your updated module quiz score persists in PostgreSQL and updates Weak Topics",
        "All other student personas are overwritten",
        "Previous study tasks are deleted",
      ],
      correctIndex: 1,
    },
  ];
}

export function QuizRunnerClient({
  studentId,
  moduleId,
  moduleName,
  subjectName,
  currentScore,
}: {
  studentId: string;
  moduleId: string;
  moduleName: string;
  subjectName: string;
  currentScore: number | null;
}) {
  const questions = buildModuleQuestions(moduleName, subjectName);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [submitting, setSubmitting] = useState(false);
  const [submittedScore, setSubmittedScore] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  const allAnswered = questions.every((q) => answers[q.id] !== undefined);

  const handleSubmit = async () => {
    if (!allAnswered || submitting) return;
    setSubmitting(true);
    setError(null);

    const correct = questions.filter((q) => answers[q.id] === q.correctIndex).length;
    const scorePercent = Math.round((correct / questions.length) * 100);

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
    } catch (err) {
      setError(err instanceof Error ? err.message : "Submission failed");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl">
      <Link
        href="/"
        className="inline-flex items-center gap-2 rounded-full border border-line bg-panel px-4 py-2 text-xs font-medium text-soft transition-colors hover:border-[#3d3d3d] hover:text-white"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to Workspace
      </Link>

      <div className="mt-5 rounded-[24px] border border-line bg-panel p-5 sm:p-7">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line/70 pb-4">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-accent">
              {subjectName} · Practice Drill
            </p>
            <h1 className="mt-1 text-xl font-semibold text-white">{moduleName}</h1>
          </div>
          <span className="rounded-full border border-line bg-[#111111] px-3 py-1 text-xs text-soft">
            Previous Score: {currentScore !== null ? `${currentScore}%` : "Unattempted"}
          </span>
        </div>

        <div className="mt-5 space-y-5">
          {questions.map((q, idx) => (
            <div key={q.id} className="rounded-2xl border border-line/70 bg-[#121212] p-4">
              <p className="text-[13px] font-medium text-white">
                {idx + 1}. {q.prompt}
              </p>
              <div className="mt-3 space-y-2">
                {q.options.map((opt, optIdx) => {
                  const selected = answers[q.id] === optIdx;
                  const isCorrect = submittedScore !== null && optIdx === q.correctIndex;
                  return (
                    <button
                      key={opt}
                      type="button"
                      disabled={submittedScore !== null}
                      onClick={() => setAnswers((prev) => ({ ...prev, [q.id]: optIdx }))}
                      className={cn(
                        "flex w-full items-center justify-between rounded-xl border px-3.5 py-2.5 text-left text-[12px] transition-colors",
                        isCorrect
                          ? "border-up/60 bg-up/15 text-white"
                          : selected
                            ? "border-accent bg-accent/15 text-white"
                            : "border-line bg-panel text-soft hover:border-[#3d3d3d]"
                      )}
                    >
                      <span>{opt}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>

        {error && <p className="mt-4 text-xs text-down">{error}</p>}

        {submittedScore !== null ? (
          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-up/40 bg-up/10 p-4">
            <div className="flex items-center gap-2.5">
              <CheckCircle2 className="h-5 w-5 text-up" />
              <div>
                <p className="text-sm font-semibold text-white">Quiz Saved: {submittedScore}%</p>
                <p className="text-xs text-soft">
                  PostgreSQL module score &amp; study session have been updated.
                </p>
              </div>
            </div>
            <Link
              href="/"
              className="rounded-full bg-accent px-5 py-2 text-xs font-semibold text-[#171717]"
            >
              Return to Updated Snapshot
            </Link>
          </div>
        ) : (
          <button
            type="button"
            disabled={!allAnswered || submitting}
            onClick={handleSubmit}
            className="mt-6 flex h-11 w-full items-center justify-center gap-2 rounded-full bg-accent text-[13px] font-semibold text-[#171717] transition-colors hover:bg-accent-hover disabled:opacity-40"
          >
            {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
            <span>Submit Quiz &amp; Save Score to DB</span>
          </button>
        )}
      </div>
    </div>
  );
}

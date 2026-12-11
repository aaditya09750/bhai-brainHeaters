import { prisma } from "@/lib/database/prisma";
import { classifyScoreBand } from "@/lib/constants/grading";
import { matchesSubject } from "@/lib/database/repositories/progress.repo";
import type { ModulePerformanceSummary } from "@/types/student";

function computeCombinedScore(quizScore: number | null, labScore: number | null): number | null {
  if (quizScore !== null && labScore !== null) {
    return Math.round(quizScore * 0.7 + labScore * 0.3);
  }
  return quizScore ?? labScore;
}

export async function getWeakTopicsData(studentId: string, subjectQuery?: string) {
  const rows = await prisma.modulePerformance.findMany({
    where: { studentId },
    include: {
      subject: true,
    },
    orderBy: [{ subject: { atktStatus: "desc" } }, { moduleNumber: "asc" }],
  });

  const filtered = rows.filter((r) => matchesSubject(r.subject.name, r.subject.code, subjectQuery));

  const modules: ModulePerformanceSummary[] = filtered.map((m) => {
    const combinedScore = computeCombinedScore(m.quizScore, m.labScore);
    // Primary ranking follows quizScore when present, otherwise labScore
    const primaryScore = m.quizScore ?? m.labScore;
    const dataAvailable = m.quizScore !== null || m.labScore !== null;
    return {
      id: m.id,
      subjectId: m.subjectId,
      subjectName: m.subject.name,
      moduleNumber: m.moduleNumber,
      moduleName: m.moduleName,
      quizScore: m.quizScore,
      labScore: m.labScore,
      combinedScore,
      quizAttempts: m.quizAttempts,
      labAttempts: m.labAttempts,
      band: classifyScoreBand(primaryScore),
      dataAvailable,
    };
  });

  const ranked = [...modules].sort((a, b) => {
    if (a.dataAvailable !== b.dataAvailable) {
      return a.dataAvailable ? -1 : 1;
    }
    const as = a.quizScore ?? a.labScore ?? 999;
    const bs = b.quizScore ?? b.labScore ?? 999;
    return as - bs;
  });

  // Aggregate subject-wise average across modules that have actual scores
  const subjectMap = new Map<
    string,
    { subjectId: string; subjectName: string; scores: number[]; atktStatus: boolean }
  >();

  for (const row of filtered) {
    const score = row.quizScore ?? row.labScore;
    const entry = subjectMap.get(row.subjectId) ?? {
      subjectId: row.subjectId,
      subjectName: row.subject.name,
      scores: [],
      atktStatus: row.subject.atktStatus,
    };
    if (score !== null) entry.scores.push(score);
    subjectMap.set(row.subjectId, entry);
  }

  const subjectRanking = Array.from(subjectMap.values())
    .map((s) => {
      const avg =
        s.scores.length > 0
          ? Math.round(s.scores.reduce((sum, n) => sum + n, 0) / s.scores.length)
          : null;
      return {
        subjectId: s.subjectId,
        subjectName: s.subjectName,
        atktStatus: s.atktStatus,
        averageScore: avg,
        band: classifyScoreBand(avg),
        assessedModulesCount: s.scores.length,
      };
    })
    .sort((a, b) => (a.averageScore ?? 999) - (b.averageScore ?? 999));

  return {
    modules: ranked,
    weakestModules: ranked.filter(
      (m) => m.dataAvailable && (m.quizScore ?? m.labScore ?? 100) < 60
    ),
    subjectRanking,
  };
}

export async function getModuleForStudent(studentId: string, moduleId: string) {
  return prisma.modulePerformance.findFirst({
    where: { id: moduleId, studentId },
    include: { subject: true, student: true },
  });
}

export async function recordQuizAttemptForStudent(
  studentId: string,
  moduleId: string,
  scorePercent: number
) {
  return prisma.$transaction(async (tx) => {
    const existing = await tx.modulePerformance.findFirst({
      where: { id: moduleId, studentId },
    });
    if (!existing) return null;

    const updated = await tx.modulePerformance.update({
      where: { id: existing.id },
      data: {
        quizScore: scorePercent,
        quizAttempts: { increment: 1 },
      },
      include: { subject: true },
    });

    await tx.studySession.create({
      data: {
        studentId,
        subjectId: existing.subjectId,
        startedAt: new Date(Date.now() - 15 * 60_000),
        endedAt: new Date(),
        durationMinutes: 15,
        sessionType: "QUIZ",
      },
    });

    return updated;
  });
}

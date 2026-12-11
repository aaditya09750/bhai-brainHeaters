import { prisma } from "@/lib/database/prisma";
import {
  DEFAULT_TIMEZONE,
  getDaysUntil,
  getZonedDayBounds,
  toZonedDateKey,
} from "@/lib/constants/timezone";
import type {
  DailyStudyAnalyticsPoint,
  MaterialProgressSummary,
  SubjectProgressSummary,
} from "@/types/student";

function matchesSubject(subjectName: string, subjectCode: string, query?: string): boolean {
  if (!query || !query.trim()) return true;
  const q = query.trim().toLowerCase();
  const name = subjectName.toLowerCase();
  const code = subjectCode.toLowerCase();
  if (name.includes(q) || code.includes(q)) return true;
  // Common abbreviations
  if (q === "os" && name.includes("operating system")) return true;
  if (q === "dbms" && name.includes("database")) return true;
  if (q === "cn" && name.includes("computer network")) return true;
  if (q === "se" && name.includes("software engineering")) return true;
  if (q === "dm" && name.includes("data mining")) return true;
  if (q === "daa" && name.includes("algorithms")) return true;
  if (q === "mp" && name.includes("microprocessor")) return true;
  return false;
}

function calculateStreakDays(sessionDates: Date[], now: Date, timeZone: string): number {
  const uniqueDays = new Set(sessionDates.map((d) => toZonedDateKey(d, timeZone)));
  let streak = 0;

  for (let offset = 0; offset < 30; offset++) {
    const { dateKey } = getZonedDayBounds(now, -offset, timeZone);
    if (uniqueDays.has(dateKey)) {
      streak++;
    } else if (offset === 0) {
      // Allow streak to continue if today hasn't had a session yet, as long as yesterday did
      continue;
    } else {
      break;
    }
  }
  return streak;
}

export async function getStudentProgressData(studentId: string, subjectQuery?: string) {
  const student = await prisma.student.findUnique({
    where: { id: studentId },
    include: {
      subjects: {
        orderBy: [{ atktStatus: "desc" }, { examDate: "asc" }, { name: "asc" }],
        include: {
          materials: {
            orderBy: [{ materialType: "asc" }, { title: "asc" }],
          },
        },
      },
      studySessions: {
        orderBy: { startedAt: "desc" },
      },
    },
  });

  if (!student) {
    return null;
  }

  const now = new Date();
  const tz = student.timezone || DEFAULT_TIMEZONE;

  const filteredSubjects = student.subjects.filter((s) =>
    matchesSubject(s.name, s.code, subjectQuery)
  );

  const subjectSummaries: SubjectProgressSummary[] = filteredSubjects.map((subj) => {
    const materials: MaterialProgressSummary[] = subj.materials.map((m) => {
      const remainingPages = Math.max(0, m.totalPages - m.completedPages);
      const remainingItems = Math.max(0, m.totalItems - m.completedItems);
      const completionPercent =
        m.totalPages > 0
          ? Math.round((m.completedPages / m.totalPages) * 100)
          : m.totalItems > 0
            ? Math.round((m.completedItems / m.totalItems) * 100)
            : 0;

      return {
        id: m.id,
        subjectId: subj.id,
        subjectName: subj.name,
        materialType: m.materialType,
        title: m.title,
        totalPages: m.totalPages,
        completedPages: m.completedPages,
        remainingPages,
        totalItems: m.totalItems,
        completedItems: m.completedItems,
        remainingItems,
        completionPercent,
        lastAccessedAt: m.lastAccessedAt ? m.lastAccessedAt.toISOString() : null,
      };
    });

    const pageMaterials = materials.filter((m) => m.totalPages > 0);
    const totalPages = pageMaterials.reduce((acc, m) => acc + m.totalPages, 0);
    const completedPages = pageMaterials.reduce((acc, m) => acc + m.completedPages, 0);
    const remainingPages = Math.max(0, totalPages - completedPages);

    const pyqMaterials = materials.filter((m) => m.materialType === "PYQ");
    const pyqTotal = pyqMaterials.reduce((acc, m) => acc + m.totalItems, 0);
    const pyqCompleted = pyqMaterials.reduce((acc, m) => acc + m.completedItems, 0);

    const vivaMaterials = materials.filter((m) => m.materialType === "VIVA_IMP");
    const vivaTotal = vivaMaterials.reduce((acc, m) => acc + m.totalItems, 0);
    const vivaCompleted = vivaMaterials.reduce((acc, m) => acc + m.completedItems, 0);

    // Subject completion aligns directly with BH_NOTES page progress when page materials exist
    const bhNotes = materials.filter((m) => m.materialType === "BH_NOTES" && m.totalPages > 0);
    const completionPercent =
      bhNotes.length > 0
        ? Math.round(
            (bhNotes.reduce((a, m) => a + m.completedPages, 0) /
              bhNotes.reduce((a, m) => a + m.totalPages, 0)) *
              100
          )
        : totalPages > 0
          ? Math.round((completedPages / totalPages) * 100)
          : materials.length > 0
            ? Math.round(materials.reduce((a, m) => a + m.completionPercent, 0) / materials.length)
            : 0;

    return {
      subjectId: subj.id,
      name: subj.name,
      code: subj.code,
      atktStatus: subj.atktStatus,
      examDate: subj.examDate ? subj.examDate.toISOString() : null,
      daysRemaining: getDaysUntil(subj.examDate, now, tz),
      completionPercent,
      totalPages,
      completedPages,
      remainingPages,
      pyqCompleted,
      pyqTotal,
      vivaCompleted,
      vivaTotal,
      materials,
    };
  });

  const weekStart = getZonedDayBounds(now, -6, tz).start;
  const recentSessions = student.studySessions.filter((s) => s.startedAt >= weekStart);
  const weeklyStudyMinutes = recentSessions.reduce((acc, s) => acc + s.durationMinutes, 0);
  const weeklyTargetMinutes = student.dailyTargetMinutes * 7;
  const studyStreakDays = calculateStreakDays(
    student.studySessions.map((s) => s.startedAt),
    now,
    tz
  );

  const dailyMinutes: DailyStudyAnalyticsPoint[] = Array.from({ length: 7 }, (_, idx) => {
    const offset = idx - 6;
    const { start, end, dateKey } = getZonedDayBounds(now, offset, tz);
    const dayLabel = new Intl.DateTimeFormat("en-US", {
      timeZone: tz,
      weekday: "short",
    }).format(start);
    const minutes = student.studySessions
      .filter((s) => s.startedAt >= start && s.startedAt <= end)
      .reduce((sum, s) => sum + s.durationMinutes, 0);
    return { dateKey, dayLabel, minutes };
  });

  const overallCompletionPercent =
    subjectSummaries.length > 0
      ? Math.round(
          subjectSummaries.reduce((acc, s) => acc + s.completionPercent, 0) /
            subjectSummaries.length
        )
      : 0;

  return {
    student: {
      id: student.id,
      slug: student.slug,
      name: student.name,
      email: student.email,
      semester: student.semester,
      branch: student.branch,
      university: student.university,
      regulationYear: student.regulationYear,
      dailyTargetMinutes: student.dailyTargetMinutes,
      timezone: tz,
    },
    subjects: subjectSummaries,
    weeklyStudyMinutes,
    weeklyTargetMinutes,
    studyStreakDays,
    overallCompletionPercent,
    dailyMinutes,
  };
}

export { matchesSubject };

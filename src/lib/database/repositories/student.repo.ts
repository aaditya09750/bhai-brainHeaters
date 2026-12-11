import { prisma } from "@/lib/database/prisma";
import type { StudentSummary } from "@/types/student";

const PERSONA_ORDER: Record<string, number> = {
  rohan: 0,
  priya: 1,
  arjun: 2,
};

export async function listAllPersonas(): Promise<StudentSummary[]> {
  const rows = await prisma.student.findMany({
    select: {
      id: true,
      slug: true,
      name: true,
      email: true,
      semester: true,
      branch: true,
      university: true,
      regulationYear: true,
      dailyTargetMinutes: true,
      timezone: true,
    },
  });

  return rows.sort((a, b) => (PERSONA_ORDER[a.slug] ?? 99) - (PERSONA_ORDER[b.slug] ?? 99));
}

export async function getStudentByIdOrSlug(idOrSlug: string): Promise<StudentSummary | null> {
  const clean = idOrSlug.trim();
  if (!clean) return null;

  return prisma.student.findFirst({
    where: {
      OR: [{ id: clean }, { slug: clean.toLowerCase() }],
    },
    select: {
      id: true,
      slug: true,
      name: true,
      email: true,
      semester: true,
      branch: true,
      university: true,
      regulationYear: true,
      dailyTargetMinutes: true,
      timezone: true,
    },
  });
}

export async function getStudentSubjects(studentId: string) {
  return prisma.subject.findMany({
    where: { studentId },
    orderBy: [{ atktStatus: "desc" }, { examDate: "asc" }, { name: "asc" }],
  });
}

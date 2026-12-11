import { prisma } from "@/lib/database/prisma";
import { matchesSubject } from "@/lib/database/repositories/progress.repo";
import type { AgentTypeValue, ArtifactSummary, ArtifactTypeValue } from "@/types/student";

export async function getArtifactsForStudent(
  studentId: string,
  subjectQuery?: string
): Promise<ArtifactSummary[]> {
  const rows = await prisma.agentArtifact.findMany({
    where: { studentId },
    include: { subject: true },
    orderBy: { createdAt: "desc" },
  });

  return rows
    .filter((r) => matchesSubject(r.subject.name, r.subject.code, subjectQuery))
    .map((r) => ({
      id: r.id,
      subjectId: r.subjectId,
      subjectName: r.subject.name,
      agentType: r.agentType,
      artifactType: r.artifactType,
      title: r.title,
      description: r.description,
      isAiGenerated: r.isAiGenerated,
      deepLink: `/artifacts/${r.id}`,
      createdAt: r.createdAt.toISOString(),
      updatedAt: r.updatedAt.toISOString(),
    }));
}

export async function getArtifactByIdForStudent(studentId: string, artifactId: string) {
  return prisma.agentArtifact.findFirst({
    where: { id: artifactId, studentId },
    include: { subject: true, student: true },
  });
}

export async function getArtifactByIdPublic(artifactId: string) {
  return prisma.agentArtifact.findUnique({
    where: { id: artifactId },
    include: { subject: true, student: true },
  });
}

export async function upsertGeneratedArtifact(params: {
  studentId: string;
  subjectId: string;
  agentType: AgentTypeValue;
  artifactType: ArtifactTypeValue;
  title: string;
  description: string;
  content: string;
  metadata?: Record<string, unknown>;
  isAiGenerated: boolean;
}) {
  const created = await prisma.agentArtifact.upsert({
    where: {
      studentId_agentType_artifactType_title: {
        studentId: params.studentId,
        agentType: params.agentType,
        artifactType: params.artifactType,
        title: params.title,
      },
    },
    update: {
      description: params.description,
      content: params.content,
      metadata: params.metadata ? (params.metadata as object) : undefined,
      isAiGenerated: params.isAiGenerated,
    },
    create: {
      studentId: params.studentId,
      subjectId: params.subjectId,
      agentType: params.agentType,
      artifactType: params.artifactType,
      title: params.title,
      description: params.description,
      content: params.content,
      metadata: params.metadata ? (params.metadata as object) : undefined,
      isAiGenerated: params.isAiGenerated,
      deepLink: "/artifacts/pending",
    },
    include: { subject: true },
  });

  if (created.deepLink !== `/artifacts/${created.id}`) {
    return prisma.agentArtifact.update({
      where: { id: created.id },
      data: { deepLink: `/artifacts/${created.id}` },
      include: { subject: true },
    });
  }

  return created;
}

import { agentReadCache } from "@/lib/cache/ttl-cache";
import {
  getArtifactsForStudent,
  upsertGeneratedArtifact,
} from "@/lib/database/repositories/artifact.repo";
import { getStudentSubjects } from "@/lib/database/repositories/student.repo";

export interface KabirSpecialistInput {
  studentId: string;
  subjectName?: string;
  topicFocus?: string;
  forceGenerateNew?: boolean;
}

export interface KabirSpecialistResult {
  reusedExisting: boolean;
  artifactId: string;
  title: string;
  deepLink: string;
  isAiGenerated: boolean;
  summary: string;
}

export async function runKabirSpecialist(
  input: KabirSpecialistInput
): Promise<KabirSpecialistResult> {
  const subjects = await getStudentSubjects(input.studentId);
  const targetSubject =
    subjects.find((s) =>
      input.subjectName
        ? s.name.toLowerCase().includes(input.subjectName.toLowerCase())
        : s.atktStatus
    ) ?? subjects[0];

  if (!targetSubject) {
    throw new Error("No enrolled subject found for this student to build a Kabir practice pack.");
  }

  const existing = await getArtifactsForStudent(input.studentId, targetSubject.name);
  const kabirExisting = existing.filter((a) => a.agentType === "KABIR");

  const topicLower = input.topicFocus?.toLowerCase() ?? "";
  const matchingExisting = kabirExisting.find(
    (a) => !topicLower || a.title.toLowerCase().includes(topicLower)
  );

  if (matchingExisting && !input.forceGenerateNew) {
    return {
      reusedExisting: true,
      artifactId: matchingExisting.id,
      title: matchingExisting.title,
      deepLink: matchingExisting.deepLink,
      isAiGenerated: matchingExisting.isAiGenerated,
      summary: `Reused existing Kabir pack "${matchingExisting.title}" (${matchingExisting.description}) rather than generating a duplicate.`,
    };
  }

  const topicLabel = input.topicFocus?.trim() || "High-Yield Exam Prep";
  const title = `${targetSubject.name}: ${topicLabel} Practice QBank`;
  const content = [
    `# Kabir AI-Generated Practice QBank — ${targetSubject.name} (${topicLabel})`,
    "",
    "> **Disclaimer**: AI-generated practice questions created for targeted revision — **not official university PYQs**.",
    "",
    "## High-Priority Questions",
    `1. **[Core Concept · 5 Marks]** Explain the foundational principles and failure/edge cases of **${topicLabel}** in ${targetSubject.name}.`,
    `2. **[Application / Numerical · 10 Marks]** Solve a full step-by-step exam-style problem covering **${topicLabel}** showing every intermediate state/table.`,
    `3. **[Comparison · 5 Marks]** Compare the key algorithms or trade-offs inside **${topicLabel}** with time/resource implications.`,
    `4. **[Rapid VIVA Check · 2 Marks each]** Identify two common pitfalls students make in **${topicLabel}** and how to verify correctness.`,
  ].join("\n");

  const saved = await upsertGeneratedArtifact({
    studentId: input.studentId,
    subjectId: targetSubject.id,
    agentType: "KABIR",
    artifactType: "QBANK",
    title,
    description: `AI-Generated Practice QBank · 4 structured exam drills for ${topicLabel}`,
    content,
    metadata: {
      subjectCode: targetSubject.code,
      topicFocus: topicLabel,
      questionCount: 4,
      difficulty: "Exam-Focused",
    },
    isAiGenerated: true,
  });

  agentReadCache.invalidateStudent(input.studentId);

  return {
    reusedExisting: false,
    artifactId: saved.id,
    title: saved.title,
    deepLink: saved.deepLink,
    isAiGenerated: true,
    summary: `Generated and saved new AI-practice QBank "${saved.title}" (marked AI-generated, not an official PYQ).`,
  };
}

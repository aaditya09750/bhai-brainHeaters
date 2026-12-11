import { z } from "zod";
import { agentReadCache } from "@/lib/cache/ttl-cache";
import {
  getArtifactsForStudent,
  upsertGeneratedArtifact,
} from "@/lib/database/repositories/artifact.repo";
import { getStudentSubjects } from "@/lib/database/repositories/student.repo";
import { generateStructuredWithFallback } from "@/lib/providers/client";

export interface LilicSpecialistInput {
  studentId: string;
  question: string;
  subjectName?: string;
}

export interface LilicSpecialistResult {
  referencedDoubtTitle: string | null;
  referencedDeepLink: string | null;
  savedArtifactId?: string;
  savedDeepLink?: string;
  explanation: string;
}

const LilicDoubtSchema = z.object({
  title: z.string().min(5).max(120),
  description: z.string().min(10).max(200),
  explanationMarkdown: z.string().min(40).max(2500),
});

export async function runLilicSpecialist(
  input: LilicSpecialistInput
): Promise<LilicSpecialistResult> {
  const [existing, subjects] = await Promise.all([
    getArtifactsForStudent(input.studentId, input.subjectName),
    getStudentSubjects(input.studentId),
  ]);
  const lilicDoubts = existing.filter((a) => a.agentType === "LILIC");
  const prior = lilicDoubts[0] ?? null;

  const targetSubject =
    subjects.find((s) =>
      input.subjectName
        ? s.name.toLowerCase().includes(input.subjectName.toLowerCase())
        : s.atktStatus
    ) ?? subjects[0];

  const liveExplanation = await generateStructuredWithFallback({
    schema: LilicDoubtSchema,
    requestTag: "LILIC_DOUBT",
    system:
      "You are Lilic, Concept Doubt Specialist for BrainHeaters. Break down engineering concepts step by step with formulas, worked checks, and exam pitfalls.",
    prompt: [
      `Student Question: ${input.question}`,
      `Subject Context: ${targetSubject?.name ?? input.subjectName ?? "Computer Engineering"}`,
      prior
        ? `Previous Lilic Doubt: ${prior.title} — ${prior.description}`
        : "Previous Doubts: None",
    ].join("\n"),
  });

  if (liveExplanation && targetSubject) {
    const saved = await upsertGeneratedArtifact({
      studentId: input.studentId,
      subjectId: targetSubject.id,
      agentType: "LILIC",
      artifactType: "DOUBT",
      title: liveExplanation.title,
      description: liveExplanation.description,
      content: `# ${liveExplanation.title}\n\n${liveExplanation.explanationMarkdown}`,
      metadata: {
        subjectCode: targetSubject.code,
        referencedPrior: prior?.title ?? null,
        generatedMode: "live",
      },
      isAiGenerated: true,
    });
    agentReadCache.invalidateStudent(input.studentId);

    const priorNote = prior
      ? `\n\nReferenced your previous Lilic doubt: **${prior.title}** (${prior.description}).`
      : "";

    return {
      referencedDoubtTitle: prior?.title ?? null,
      referencedDeepLink: prior?.deepLink ?? null,
      savedArtifactId: saved.id,
      savedDeepLink: saved.deepLink,
      explanation: `${liveExplanation.explanationMarkdown}${priorNote}`,
    };
  }

  const qLower = input.question.toLowerCase();

  let conceptBreakdown =
    "Break the topic into 3 parts: (1) core definition and why the mechanism exists, (2) step-by-step state transition or formula flow, and (3) one concrete numerical or edge-case check.";

  if (qLower.includes("deadlock") || qLower.includes("banker")) {
    conceptBreakdown = [
      "**Step-by-Step Breakdown (Deadlocks & Banker's Algorithm):**",
      "1. **Deadlock vs Safe State**: A system is deadlocked when all four Coffman conditions hold simultaneously (Mutual Exclusion, Hold & Wait, No Preemption, Circular Wait). An *unsafe* state is not yet deadlocked, but cannot guarantee a safe completion sequence.",
      "2. **Banker's Algorithm Check**: Compute `Need = Max - Allocation`. Find a process whose `Need <= Work` (`Work` starts as `Available`), simulate finishing it (`Work += Allocation`), and repeat until all finish.",
      "3. **Exam Tip**: Always write the `Need` matrix cleanly first—if any single request exceeds `Available` or `Need`, reject it immediately.",
    ].join("\n");
  } else if (
    qLower.includes("thrashing") ||
    qLower.includes("memory") ||
    qLower.includes("paging")
  ) {
    conceptBreakdown = [
      "**Step-by-Step Breakdown (Memory Management & Thrashing):**",
      "1. **Page Fault**: Occurs when an accessed virtual page is not mapped to a physical RAM frame (`valid-invalid bit = i`).",
      "2. **Thrashing**: Happens when active processes lack enough frames for their working set, causing constant disk swapping and collapsing CPU utilization.",
      "3. **Prevention**: Use Working-Set Model or Page Fault Frequency (PFF) bounds to suspend processes when fault rate spikes above threshold.",
    ].join("\n");
  }

  const priorNote = prior
    ? `\n\nReferenced your previous Lilic doubt: **${prior.title}** (${prior.description}).`
    : "";

  return {
    referencedDoubtTitle: prior?.title ?? null,
    referencedDeepLink: prior?.deepLink ?? null,
    explanation: `${conceptBreakdown}${priorNote}`,
  };
}

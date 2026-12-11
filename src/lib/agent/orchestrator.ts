import { randomUUID } from "crypto";
import {
  buildCompactEvidenceContext,
  type CollectedToolEvidence,
} from "@/lib/agent/context-builder";
import {
  extractGroundedEvidence,
  validateResponseAgainstEvidence,
} from "@/lib/agent/evidence-validator";
import { BHAI_SYSTEM_PROMPT } from "@/lib/agent/prompts";
import {
  buildActionCardsFromEvidence,
  formatGroundedMockResponse,
} from "@/lib/agent/response-formatter";
import { routeUserQuery, type RoutingDecision } from "@/lib/agent/router";
import { runKabirSpecialist } from "@/lib/agent/specialists/kabir";
import { runLilicSpecialist } from "@/lib/agent/specialists/lilic";
import { runUziSpecialist } from "@/lib/agent/specialists/uzi";
import {
  appendChatMessage,
  createConversationForStudent,
} from "@/lib/database/repositories/conversation.repo";
import { getStudentByIdOrSlug, getStudentSubjects } from "@/lib/database/repositories/student.repo";
import { saveAgentTrace } from "@/lib/database/repositories/trace.repo";
import { logEvent } from "@/lib/observability/logger";
import { generateWithProviderFallback } from "@/lib/providers/fallback";
import { executeReadTool } from "@/lib/tools";
import { buildLiveBhaiToolSet } from "@/lib/tools/ai-sdk-tools";
import type {
  GetAgentArtifactsOutputSchema,
  GetStudentProgressOutputSchema,
  GetStudyPlanOutputSchema,
  GetWeakTopicsOutputSchema,
} from "@/lib/tools/schemas/tool-schemas";
import type {
  ActionCardPayload,
  AssistantMessageMetadata,
  GroundedEvidenceItem,
  SpecialistHandoffEvent,
  StreamServerEvent,
  ToolStepEvent,
} from "@/types/agent";
import type { SpecialistTraceEntry, ToolTraceEntry } from "@/types/trace";
import type { z } from "zod";

export interface OrchestrateTurnInput {
  studentIdOrSlug: string;
  query: string;
  conversationId?: string;
  selectedSubjectName?: string;
  simulateFallback?: boolean;
  skipCache?: boolean;
  persistMessages?: boolean;
  onEvent?: (event: StreamServerEvent) => void;
}

export interface OrchestrateTurnResult {
  requestId: string;
  conversationId: string;
  assistantMessageId: string;
  traceId: string;
  decision: RoutingDecision;
  responseText: string;
  toolSteps: ToolStepEvent[];
  toolsCalled: ToolTraceEntry[];
  specialistHandoffs: SpecialistTraceEntry[];
  evidence: GroundedEvidenceItem[];
  actionCards: ActionCardPayload[];
  fallbackTriggered: boolean;
  cacheHit: boolean;
  aiMode: "mock" | "live";
  providerLabel: string;
}

const TOOL_LABELS: Record<
  "get_student_progress" | "get_weak_topics" | "get_agent_artifacts" | "get_study_plan",
  string
> = {
  get_student_progress: "Checking study material progress & remaining pages",
  get_weak_topics: "Analyzing quiz & lab performance across modules",
  get_agent_artifacts: "Looking up saved Pluto notes, Kabir packs & Lilic doubts",
  get_study_plan: "Inspecting upcoming tasks, overdue items & study slots",
};

export async function orchestrateBhaiTurn(
  input: OrchestrateTurnInput
): Promise<OrchestrateTurnResult> {
  const requestStart = Date.now();
  const requestId = `req_${randomUUID().slice(0, 12)}`;
  const emit = input.onEvent ?? (() => {});
  const persist = input.persistMessages ?? true;

  const student = await getStudentByIdOrSlug(input.studentIdOrSlug);
  if (!student) {
    throw new Error(`Student not found: ${input.studentIdOrSlug}`);
  }

  const subjects = await getStudentSubjects(student.id);
  const subjectNames = subjects.map((s) => s.name);

  let conversationId = input.conversationId ?? "";
  let userMessageId = "";
  if (persist) {
    if (!conversationId) {
      const conv = await createConversationForStudent({
        studentId: student.id,
        title: input.query.slice(0, 72),
        defaultSubjectId: subjects[0]?.id ?? null,
      });
      conversationId = conv.id;
    }
    const userMsg = await appendChatMessage({
      conversationId,
      role: "USER",
      content: input.query,
    });
    userMessageId = userMsg.id;
  }

  emit({ type: "meta", conversationId, userMessageId, requestId });

  const decision = routeUserQuery({
    query: input.query,
    subjectNames,
    selectedSubjectName: input.selectedSubjectName,
  });

  const evidence: CollectedToolEvidence = {};
  const toolSteps: ToolStepEvent[] = decision.toolsToRun.map((toolName, i) => ({
    id: `step-${i}-${toolName}`,
    toolName,
    label: TOOL_LABELS[toolName],
    status: "waiting",
  }));

  for (const step of toolSteps) {
    emit({ type: "tool_status", step });
  }

  const toolsCalled: ToolTraceEntry[] = [];

  // Run independent read-only tools concurrently
  await Promise.all(
    decision.toolsToRun.map(async (toolName, idx) => {
      const step = toolSteps[idx]!;
      step.status = "running";
      emit({ type: "tool_status", step: { ...step } });

      try {
        if (toolName === "get_student_progress") {
          const res = await executeReadTool<z.infer<typeof GetStudentProgressOutputSchema>>({
            toolName,
            studentId: student.id,
            args: decision.targetSubjectName ? { subject: decision.targetSubjectName } : {},
            requestId,
            skipCache: input.skipCache,
            summarize: (out) =>
              `${out.subjects.length} subject(s), overall ${out.overallCompletionPercent}%`,
          });
          evidence.progress = res.data;
          toolsCalled.push(res.trace);
          step.status = "completed";
          step.latencyMs = res.trace.latencyMs;
          step.cacheHit = res.trace.cacheHit;
          step.summary = res.trace.outputSummary;
        } else if (toolName === "get_weak_topics") {
          const res = await executeReadTool<z.infer<typeof GetWeakTopicsOutputSchema>>({
            toolName,
            studentId: student.id,
            args: decision.targetSubjectName ? { subject: decision.targetSubjectName } : {},
            requestId,
            skipCache: input.skipCache,
            summarize: (out) =>
              `${out.modules.length} module(s) evaluated, ${out.weakestModules.length} weak`,
          });
          evidence.weakTopics = res.data;
          toolsCalled.push(res.trace);
          step.status = "completed";
          step.latencyMs = res.trace.latencyMs;
          step.cacheHit = res.trace.cacheHit;
          step.summary = res.trace.outputSummary;
        } else if (toolName === "get_agent_artifacts") {
          const res = await executeReadTool<z.infer<typeof GetAgentArtifactsOutputSchema>>({
            toolName,
            studentId: student.id,
            args: decision.targetSubjectName ? { subject: decision.targetSubjectName } : {},
            requestId,
            skipCache: input.skipCache,
            summarize: (out) => `${out.artifacts.length} saved artifact(s)`,
          });
          evidence.artifacts = res.data;
          toolsCalled.push(res.trace);
          step.status = "completed";
          step.latencyMs = res.trace.latencyMs;
          step.cacheHit = res.trace.cacheHit;
          step.summary = res.trace.outputSummary;
        } else {
          const res = await executeReadTool<z.infer<typeof GetStudyPlanOutputSchema>>({
            toolName,
            studentId: student.id,
            args: { range: decision.planRange },
            requestId,
            skipCache: input.skipCache,
            summarize: (out) =>
              `${out.overdue.length} overdue, ${out.today.length} today, ${out.upcoming.length} upcoming`,
          });
          evidence.studyPlan = res.data;
          toolsCalled.push(res.trace);
          step.status = "completed";
          step.latencyMs = res.trace.latencyMs;
          step.cacheHit = res.trace.cacheHit;
          step.summary = res.trace.outputSummary;
        }
        emit({ type: "tool_status", step: { ...step } });
      } catch (err) {
        const msg = err instanceof Error ? err.message : "Tool execution failed";
        step.status = "failed";
        step.error = msg;
        emit({ type: "tool_status", step: { ...step } });
      }
    })
  );

  // Specialist Delegation
  const specialistHandoffs: SpecialistTraceEntry[] = [];
  const uiHandoffs: SpecialistHandoffEvent[] = [];

  for (const specialist of decision.specialists) {
    const startSp = Date.now();
    const title =
      specialist === "UZI"
        ? "Routing to Uzi — University Rules Specialist"
        : specialist === "KABIR"
          ? "Delegating to Kabir — Question Bank Specialist"
          : "Consulting Lilic — Concept Doubt Specialist";
    const reason =
      specialist === "UZI"
        ? "Verify university ATKT/passing rules before recommending recovery"
        : specialist === "KABIR"
          ? "Check existing practice packs or generate a targeted AI QBank"
          : "Break down conceptual doubt using saved student history";

    const liveEvent: SpecialistHandoffEvent = {
      specialist,
      title,
      reason,
      status: "running",
    };
    emit({ type: "specialist_handoff", handoff: liveEvent });

    if (specialist === "UZI") {
      const uzi = await runUziSpecialist({
        studentId: student.id,
        question: input.query,
      });
      evidence.uzi = uzi;
      const latencyMs = Math.max(1, Date.now() - startSp);
      const summary = uzi.verified
        ? `Matched official rules for ${uzi.university}`
        : `No verified official ordinance for ${uzi.university} (${uzi.regulationYear})`;

      liveEvent.status = "completed";
      liveEvent.latencyMs = latencyMs;
      liveEvent.summary = summary;
      emit({ type: "specialist_handoff", handoff: { ...liveEvent } });

      uiHandoffs.push(liveEvent);
      specialistHandoffs.push({
        specialist,
        reason,
        inputSummary: `${student.university} (${student.regulationYear})`,
        status: "completed",
        latencyMs,
        resultSummary: summary,
      });
    } else if (specialist === "KABIR") {
      const qLower = input.query.toLowerCase();
      const forceGenerateNew =
        /\b(new|fresh)\b/.test(qLower) &&
        (qLower.includes("qbank") || qLower.includes("question bank") || qLower.includes("pack"));
      const kabir = await runKabirSpecialist({
        studentId: student.id,
        subjectName: decision.targetSubjectName,
        topicFocus: decision.topicFocus,
        forceGenerateNew,
      });
      evidence.kabir = kabir;
      const latencyMs = Math.max(1, Date.now() - startSp);
      liveEvent.status = "completed";
      liveEvent.latencyMs = latencyMs;
      liveEvent.summary = kabir.summary;
      emit({ type: "specialist_handoff", handoff: { ...liveEvent } });

      uiHandoffs.push(liveEvent);
      specialistHandoffs.push({
        specialist,
        reason,
        inputSummary: `subject=${decision.targetSubjectName ?? "priority"}, topic=${decision.topicFocus ?? "general"}`,
        status: "completed",
        latencyMs,
        resultSummary: kabir.summary,
      });
    } else {
      const lilic = await runLilicSpecialist({
        studentId: student.id,
        question: input.query,
        subjectName: decision.targetSubjectName,
      });
      evidence.lilic = lilic;
      const latencyMs = Math.max(1, Date.now() - startSp);
      const summary = lilic.referencedDoubtTitle
        ? `Referenced prior Lilic doubt: ${lilic.referencedDoubtTitle}`
        : "Generated step-by-step concept breakdown";
      liveEvent.status = "completed";
      liveEvent.latencyMs = latencyMs;
      liveEvent.summary = summary;
      emit({ type: "specialist_handoff", handoff: { ...liveEvent } });

      uiHandoffs.push(liveEvent);
      specialistHandoffs.push({
        specialist,
        reason,
        inputSummary: `subject=${decision.targetSubjectName ?? "general"}`,
        status: "completed",
        latencyMs,
        resultSummary: summary,
      });
    }
  }

  const evidenceContext = buildCompactEvidenceContext(evidence);
  const groundedMock = formatGroundedMockResponse({
    query: input.query,
    decision,
    evidence,
  });

  const liveTools = buildLiveBhaiToolSet({
    studentId: student.id,
    requestId,
    evidence,
    toolSteps,
    toolsCalled,
    uiHandoffs,
    specialistHandoffs,
    emit,
  });

  const generation = await generateWithProviderFallback({
    requestId,
    studentId: student.id,
    systemPrompt: BHAI_SYSTEM_PROMPT,
    userPrompt: input.query,
    evidenceContext,
    fallbackMockText: groundedMock,
    tools: liveTools,
    simulateFallback: input.simulateFallback,
    onDelta: (delta) => emit({ type: "text_delta", delta }),
  });

  // Grounding verification
  const validation = validateResponseAgainstEvidence(generation.fullText, evidence);
  let finalResponseText = generation.fullText;
  if (!validation.valid && generation.aiMode === "live") {
    logEvent("warn", "evidence.unsupported_claims_detected", {
      requestId,
      studentId: student.id,
      unsupported: validation.unsupportedPercentages,
    });
    finalResponseText = `${generation.fullText}\n\n_Note: Some figures were cross-checked against your database evidence._`;
  }

  const evidenceItems = extractGroundedEvidence(evidence);
  emit({ type: "evidence", items: evidenceItems });

  const actionCards = buildActionCardsFromEvidence({
    studentId: student.id,
    studentSlug: student.slug,
    decision,
    evidence,
  });
  emit({ type: "action_cards", cards: actionCards });

  const anyCacheHit = toolsCalled.some((t) => t.cacheHit);
  const totalLatencyMs = Math.max(1, Date.now() - requestStart);
  const providerLabel = generation.fallbackTriggered
    ? `${generation.fallbackProvider ?? "fallback"} (Failover)`
    : generation.aiMode === "mock"
      ? "Demo AI Mode (Grounded)"
      : generation.primaryProvider;

  let assistantMessageId = "";
  let traceId = "";

  if (persist) {
    const metadata: AssistantMessageMetadata = {
      toolSteps,
      specialistHandoffs: uiHandoffs,
      evidence: evidenceItems,
      actionCards,
      aiMode: generation.aiMode,
      providerLabel,
      fallbackTriggered: generation.fallbackTriggered,
    };

    const assistantMsg = await appendChatMessage({
      conversationId,
      role: "ASSISTANT",
      content: finalResponseText,
      metadata,
    });
    assistantMessageId = assistantMsg.id;

    const savedTrace = await saveAgentTrace({
      requestId,
      studentId: student.id,
      conversationId,
      messageId: assistantMsg.id,
      toolsCalled,
      specialistHandoffs,
      totalLatencyMs,
      tokenUsage: generation.tokenUsage,
      estimatedCostUsd: generation.estimatedCostUsd,
      primaryProvider: generation.primaryProvider,
      fallbackProvider: generation.fallbackProvider,
      fallbackTriggered: generation.fallbackTriggered,
      fallbackReason: generation.fallbackReason,
      cacheHit: anyCacheHit,
      aiMode: generation.aiMode,
      status: toolSteps.some((s) => s.status === "failed") ? "PARTIAL" : "SUCCESS",
    });
    traceId = savedTrace.id;
  }

  emit({
    type: "trace",
    traceId,
    assistantMessageId,
    fallbackTriggered: generation.fallbackTriggered,
    aiMode: generation.aiMode,
    providerLabel,
  });

  return {
    requestId,
    conversationId,
    assistantMessageId,
    traceId,
    decision,
    responseText: finalResponseText,
    toolSteps,
    toolsCalled,
    specialistHandoffs,
    evidence: evidenceItems,
    actionCards,
    fallbackTriggered: generation.fallbackTriggered,
    cacheHit: anyCacheHit,
    aiMode: generation.aiMode,
    providerLabel,
  };
}

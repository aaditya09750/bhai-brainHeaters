import { tool, type ToolSet } from "ai";
import { z } from "zod";
import type { CollectedToolEvidence } from "@/lib/agent/context-builder";
import { runUziSpecialist } from "@/lib/agent/specialists/uzi";
import { executeReadTool } from "@/lib/tools";
import type {
  GetAgentArtifactsOutputSchema,
  GetStudentProgressOutputSchema,
  GetStudyPlanOutputSchema,
  GetWeakTopicsOutputSchema,
} from "@/lib/tools/schemas/tool-schemas";
import type { SpecialistHandoffEvent, StreamServerEvent, ToolStepEvent } from "@/types/agent";
import type { SpecialistTraceEntry, ToolTraceEntry } from "@/types/trace";

/**
 * Creates a student-scoped Vercel AI SDK ToolSet so live LLM runs can invoke
 * read tools and specialists autonomously with Zod schema checks and live trace streaming.
 */
export function buildLiveBhaiToolSet(params: {
  studentId: string;
  requestId: string;
  evidence: CollectedToolEvidence;
  toolSteps: ToolStepEvent[];
  toolsCalled: ToolTraceEntry[];
  uiHandoffs: SpecialistHandoffEvent[];
  specialistHandoffs: SpecialistTraceEntry[];
  emit: (event: StreamServerEvent) => void;
}) {
  const {
    studentId,
    requestId,
    evidence,
    toolSteps,
    toolsCalled,
    uiHandoffs,
    specialistHandoffs,
    emit,
  } = params;
  let dynamicStepSeq = 0;

  const nextStepId = (toolName: string) => `llm-step-${++dynamicStepSeq}-${toolName}`;

  async function runScopedReadTool<T>(
    toolName: "get_student_progress" | "get_weak_topics" | "get_agent_artifacts" | "get_study_plan",
    label: string,
    args: Record<string, unknown>,
    summarize: (out: T) => string,
    assign: (data: T) => void
  ): Promise<T> {
    const step: ToolStepEvent = {
      id: nextStepId(toolName),
      toolName,
      label,
      status: "running",
    };
    toolSteps.push(step);
    emit({ type: "tool_status", step: { ...step } });

    try {
      const res = await executeReadTool<T>({
        toolName,
        studentId,
        args,
        requestId,
        summarize,
      });
      assign(res.data);
      toolsCalled.push(res.trace);
      step.status = "completed";
      step.latencyMs = res.trace.latencyMs;
      step.cacheHit = res.trace.cacheHit;
      step.summary = res.trace.outputSummary;
      emit({ type: "tool_status", step: { ...step } });
      return res.data;
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Tool execution failed";
      step.status = "failed";
      step.error = msg;
      emit({ type: "tool_status", step: { ...step } });
      throw err;
    }
  }

  const tools = {
    get_student_progress: tool({
      description:
        "Fetch this student's real study material completion %, remaining pages, PYQs, VIVA counts, weekly hours, and study streak.",
      inputSchema: z.object({
        subject: z.string().trim().optional().describe("Optional subject name or code filter"),
      }),
      execute: async ({ subject }) =>
        runScopedReadTool<z.infer<typeof GetStudentProgressOutputSchema>>(
          "get_student_progress",
          "LLM tool: Checking study material progress & remaining pages",
          subject ? { subject } : {},
          (out) => `${out.subjects.length} subject(s), overall ${out.overallCompletionPercent}%`,
          (data) => {
            evidence.progress = data;
          }
        ),
    }),

    get_weak_topics: tool({
      description:
        "Analyze module quiz scores, lab scores, priority bands, and weakest topics across subjects.",
      inputSchema: z.object({
        subject: z.string().trim().optional().describe("Optional subject filter"),
      }),
      execute: async ({ subject }) =>
        runScopedReadTool<z.infer<typeof GetWeakTopicsOutputSchema>>(
          "get_weak_topics",
          "LLM tool: Analyzing quiz & lab scores across modules",
          subject ? { subject } : {},
          (out) => `${out.modules.length} module(s) evaluated, ${out.weakestModules.length} weak`,
          (data) => {
            evidence.weakTopics = data;
          }
        ),
    }),

    get_agent_artifacts: tool({
      description:
        "Retrieve saved Pluto notes, Kabir QBanks/PYQ packs, and Lilic doubts already owned by this student.",
      inputSchema: z.object({
        subject: z.string().trim().optional().describe("Optional subject filter"),
      }),
      execute: async ({ subject }) =>
        runScopedReadTool<z.infer<typeof GetAgentArtifactsOutputSchema>>(
          "get_agent_artifacts",
          "LLM tool: Looking up saved Pluto, Kabir & Lilic work",
          subject ? { subject } : {},
          (out) => `${out.artifacts.length} saved artifact(s)`,
          (data) => {
            evidence.artifacts = data;
          }
        ),
    }),

    get_study_plan: tool({
      description:
        "Retrieve overdue, today, and upcoming study plan tasks plus available daily study slots (Asia/Kolkata).",
      inputSchema: z.object({
        range: z.enum(["today", "3days", "week"]).default("3days"),
      }),
      execute: async ({ range }) =>
        runScopedReadTool<z.infer<typeof GetStudyPlanOutputSchema>>(
          "get_study_plan",
          "LLM tool: Inspecting study tasks & open slots",
          { range },
          (out) =>
            `${out.overdue.length} overdue, ${out.today.length} today, ${out.upcoming.length} upcoming`,
          (data) => {
            evidence.studyPlan = data;
          }
        ),
    }),

    consult_uzi_rules: tool({
      description:
        "Delegate a university passing threshold, ATKT eligibility, grace marks, or backlog question to Uzi specialist.",
      inputSchema: z.object({
        question: z.string().min(3).max(400),
        ruleType: z
          .enum(["ATKT_ELIGIBILITY", "PASSING_THRESHOLD", "GRACE_MARKS", "BACKLOG_CARRY"])
          .optional(),
      }),
      execute: async ({ question, ruleType }) => {
        const startSp = Date.now();
        const handoffEvent: SpecialistHandoffEvent = {
          specialist: "UZI",
          title: "Routing to Uzi — University Rules Specialist",
          reason: "LLM delegated university ATKT/passing regulation check",
          status: "running",
        };
        emit({ type: "specialist_handoff", handoff: { ...handoffEvent } });
        const uzi = await runUziSpecialist({ studentId, question, ruleType });
        evidence.uzi = uzi;
        const latencyMs = Math.max(1, Date.now() - startSp);
        const summary = uzi.verified
          ? `Matched official rules for ${uzi.university}`
          : `No verified official ordinance for ${uzi.university} (${uzi.regulationYear})`;

        handoffEvent.status = "completed";
        handoffEvent.latencyMs = latencyMs;
        handoffEvent.summary = summary;
        emit({ type: "specialist_handoff", handoff: { ...handoffEvent } });
        uiHandoffs.push(handoffEvent);
        specialistHandoffs.push({
          specialist: "UZI",
          reason: "LLM delegated university regulation query",
          inputSummary: `${uzi.university} (${uzi.regulationYear})`,
          status: "completed",
          latencyMs,
          resultSummary: summary,
        });
        return uzi;
      },
    }),
  } satisfies ToolSet;

  return tools;
}

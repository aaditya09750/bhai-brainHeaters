import { agentReadCache } from "@/lib/cache/ttl-cache";
import { logEvent } from "@/lib/observability/logger";
import { runGetAgentArtifacts } from "@/lib/tools/agent-artifacts";
import { runMutateAction } from "@/lib/tools/mutate-action";
import { runGetStudentProgress } from "@/lib/tools/student-progress";
import { runGetStudyPlan } from "@/lib/tools/study-plan";
import { runGetWeakTopics } from "@/lib/tools/weak-topics";
import type { ToolTraceEntry } from "@/types/trace";

export type AllowlistedToolName =
  | "get_student_progress"
  | "get_weak_topics"
  | "get_agent_artifacts"
  | "get_study_plan"
  | "mutate_study_plan_or_recommend_action";

const READ_TOOLS: Record<
  Exclude<AllowlistedToolName, "mutate_study_plan_or_recommend_action">,
  (input: unknown) => Promise<unknown>
> = {
  get_student_progress: runGetStudentProgress,
  get_weak_topics: runGetWeakTopics,
  get_agent_artifacts: runGetAgentArtifacts,
  get_study_plan: runGetStudyPlan,
};

async function withTimeout<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
  let timer: NodeJS.Timeout | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise<T>((_, reject) => {
        timer = setTimeout(() => reject(new Error(`Tool ${label} timed out after ${ms}ms`)), ms);
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

export interface ExecutedToolResult<T> {
  data: T;
  trace: ToolTraceEntry;
}

export async function executeReadTool<T>(params: {
  toolName: Exclude<AllowlistedToolName, "mutate_study_plan_or_recommend_action">;
  studentId: string;
  args: Record<string, unknown>;
  requestId: string;
  summarize: (output: T) => string;
  timeoutMs?: number;
  skipCache?: boolean;
}): Promise<ExecutedToolResult<T>> {
  const startedAt = new Date();
  const startMs = Date.now();
  const fn = READ_TOOLS[params.toolName];
  if (!fn) {
    throw new Error(`Tool ${params.toolName} is not allowlisted`);
  }

  const inputPayload = { ...params.args, studentId: params.studentId };

  if (!params.skipCache) {
    const cached = agentReadCache.get<T>(params.studentId, params.toolName, inputPayload);
    if (cached.hit && cached.value !== null) {
      const latencyMs = Math.max(1, Date.now() - startMs);
      const trace: ToolTraceEntry = {
        toolName: params.toolName,
        arguments: inputPayload,
        status: "completed",
        startedAt: startedAt.toISOString(),
        endedAt: new Date().toISOString(),
        latencyMs,
        outputSummary: params.summarize(cached.value),
        cacheHit: true,
      };
      return { data: cached.value, trace };
    }
  }

  let lastError: unknown;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const output = (await withTimeout(
        fn(inputPayload),
        params.timeoutMs ?? 12000,
        params.toolName
      )) as T;
      agentReadCache.set(params.studentId, params.toolName, inputPayload, output);
      const latencyMs = Math.max(1, Date.now() - startMs);
      logEvent("info", "tool.executed", {
        requestId: params.requestId,
        studentId: params.studentId,
        toolName: params.toolName,
        durationMs: latencyMs,
      });

      const trace: ToolTraceEntry = {
        toolName: params.toolName,
        arguments: inputPayload,
        status: "completed",
        startedAt: startedAt.toISOString(),
        endedAt: new Date().toISOString(),
        latencyMs,
        outputSummary: params.summarize(output),
        cacheHit: false,
      };
      return { data: output, trace };
    } catch (err) {
      lastError = err;
      const msg = err instanceof Error ? err.message : String(err);
      // Do not retry validation or not-found errors
      if (msg.includes("Zod") || msg.includes("not found")) {
        break;
      }
    }
  }

  const message = lastError instanceof Error ? lastError.message : "Unknown tool failure";
  logEvent("error", "tool.failed", {
    requestId: params.requestId,
    studentId: params.studentId,
    toolName: params.toolName,
    durationMs: Date.now() - startMs,
    errorCategory: "TOOL_EXECUTION_ERROR",
  });
  throw new Error(`${params.toolName} failed: ${message}`);
}

export {
  runGetAgentArtifacts,
  runGetStudentProgress,
  runGetStudyPlan,
  runGetWeakTopics,
  runMutateAction,
};

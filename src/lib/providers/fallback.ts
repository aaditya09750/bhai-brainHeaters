import { stepCountIs, streamText, type ToolSet } from "ai";
import { getEnv } from "@/lib/config/env";
import { logEvent } from "@/lib/observability/logger";
import { createLiveLanguageModel, type LiveProviderName } from "@/lib/providers/client";
import { estimateMockUsage, streamDeterministicMockText } from "@/lib/providers/mock-provider";
import { estimateCostUsd } from "@/lib/providers/pricing";
import type { TokenUsageRecord } from "@/types/trace";

export class ProviderTimeoutError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ProviderTimeoutError";
  }
}

export interface ProviderGenerationParams {
  requestId: string;
  studentId: string;
  systemPrompt: string;
  userPrompt: string;
  evidenceContext: string;
  fallbackMockText: string;
  tools?: ToolSet;
  simulateFallback?: boolean;
  onDelta: (delta: string) => void;
}

export interface ProviderGenerationResult {
  fullText: string;
  aiMode: "mock" | "live";
  primaryProvider: string;
  fallbackProvider: string | null;
  fallbackTriggered: boolean;
  fallbackReason: string | null;
  finalModel: string;
  tokenUsage: TokenUsageRecord | null;
  estimatedCostUsd: number | null;
}

function isFailoverEligibleError(err: unknown): boolean {
  if (err instanceof ProviderTimeoutError) return true;
  if (!(err instanceof Error)) return false;
  const statusCode =
    "statusCode" in err && typeof err.statusCode === "number" ? err.statusCode : undefined;
  if (statusCode !== undefined && [400, 404, 408, 429, 500, 502, 503, 504].includes(statusCode)) {
    return true;
  }
  const msg = err.message.toLowerCase();
  return (
    err.name === "AbortError" ||
    err.name === "TimeoutError" ||
    err.name === "AI_NoOutputGeneratedError" ||
    msg.includes("timeout") ||
    msg.includes("timed out") ||
    msg.includes("rate limit") ||
    msg.includes("no output generated") ||
    msg.includes("model_not_found") ||
    msg.includes("tool") ||
    msg.includes("429") ||
    msg.includes("502") ||
    msg.includes("503") ||
    msg.includes("504") ||
    msg.includes("fetch failed") ||
    msg.includes("network")
  );
}

async function consumeLiveStream(params: {
  providerName: LiveProviderName;
  modelId: string;
  apiKey: string;
  system: string;
  prompt: string;
  tools?: ToolSet;
  timeoutMs: number;
  onDelta: (chunk: string) => void;
}): Promise<{ text: string; usage: TokenUsageRecord }> {
  const model = createLiveLanguageModel({
    provider: params.providerName,
    modelId: params.modelId,
    apiKey: params.apiKey,
  });

  const result = streamText({
    model,
    system: params.system,
    prompt: params.prompt,
    ...(params.tools ? { tools: params.tools, stopWhen: stepCountIs(5) } : {}),
    maxRetries: 0,
    abortSignal: AbortSignal.timeout(params.timeoutMs),
  });

  let fullText = "";
  for await (const part of result.stream) {
    if (part.type === "text-delta" && part.text) {
      fullText += part.text;
      params.onDelta(part.text);
    }
  }

  const rawUsage = await result.usage;
  const promptTokens = rawUsage.inputTokens ?? 0;
  const completionTokens = rawUsage.outputTokens ?? 0;
  const totalTokens = rawUsage.totalTokens ?? promptTokens + completionTokens;

  return {
    text: fullText,
    usage: { promptTokens, completionTokens, totalTokens },
  };
}

async function runLiveProviderStream(params: {
  providerName: LiveProviderName;
  modelId: string;
  apiKey: string;
  system: string;
  prompt: string;
  tools?: ToolSet;
  timeoutMs: number;
  onDelta: (chunk: string) => void;
}): Promise<{ text: string; usage: TokenUsageRecord }> {
  let emittedAnyText = false;
  try {
    return await consumeLiveStream({
      ...params,
      onDelta: (chunk) => {
        emittedAnyText = true;
        params.onDelta(chunk);
      },
    });
  } catch (err) {
    // If an upstream model rejects function-calling before emitting text, retry cleanly over pre-fetched evidence
    const msg = err instanceof Error ? err.message.toLowerCase() : "";
    const statusCode =
      typeof err === "object" && err !== null && "statusCode" in err
        ? (err as { statusCode?: number }).statusCode
        : undefined;
    if (
      !emittedAnyText &&
      params.tools &&
      (statusCode === 400 || msg.includes("tool") || msg.includes("function"))
    ) {
      return await consumeLiveStream({ ...params, tools: undefined });
    }
    throw err;
  }
}

export async function generateWithProviderFallback(
  params: ProviderGenerationParams
): Promise<ProviderGenerationResult> {
  const env = getEnv();
  const fullPrompt = `${params.userPrompt}\n\nEVIDENCE CONTEXT:\n${params.evidenceContext}`;
  const simulateFailover = Boolean(params.simulateFallback && env.ENABLE_FALLBACK_SIMULATOR);

  const hasOpenRouter = Boolean(env.OPENROUTER_API_KEY.trim());
  const hasGroq = Boolean(env.GROQ_API_KEY.trim());

  // Deterministic Mock Mode when configured or when no live API keys are provided
  if (env.AI_MODE === "mock" || (!hasOpenRouter && !hasGroq)) {
    let fallbackTriggered = false;
    let fallbackReason: string | null = null;
    let primaryProvider = "deterministic-mock";
    let fallbackProvider: string | null = null;

    if (simulateFailover) {
      // Authentic simulated primary timeout -> deterministic failover path (kept offline in mock mode)
      primaryProvider = `${env.PRIMARY_PROVIDER} (${env.PRIMARY_MODEL})`;
      fallbackProvider = "deterministic-mock-fallback";
      fallbackTriggered = true;
      fallbackReason = "Simulated primary provider timeout (ENABLE_FALLBACK_SIMULATOR=true)";
      logEvent("warn", "provider.fallback_triggered", {
        requestId: params.requestId,
        studentId: params.studentId,
        provider: primaryProvider,
        fallbackProvider,
        errorCategory: "SIMULATED_TIMEOUT",
      });
    }

    let fullText = "";
    for await (const chunk of streamDeterministicMockText(params.fallbackMockText)) {
      fullText += chunk;
      params.onDelta(chunk);
    }
    const usage = estimateMockUsage(fullPrompt, fullText);
    return {
      fullText,
      aiMode: "mock",
      primaryProvider,
      fallbackProvider,
      fallbackTriggered,
      fallbackReason,
      finalModel: "deterministic-mock-v1",
      tokenUsage: usage,
      estimatedCostUsd: 0,
    };
  }

  // Live Multi-Provider Path: Primary (OpenRouter) -> Secondary (Groq) -> Grounded Fallback
  const primaryLabel = `${env.PRIMARY_PROVIDER} (${env.PRIMARY_MODEL})`;
  const secondaryLabel = `${env.FALLBACK_PROVIDER} (${env.FALLBACK_MODEL})`;

  try {
    if (simulateFailover) {
      throw new ProviderTimeoutError(
        `Simulated timeout on primary provider ${primaryLabel} after ${env.AI_REQUEST_TIMEOUT_MS}ms`
      );
    }
    if (!hasOpenRouter) {
      throw new ProviderTimeoutError("OPENROUTER_API_KEY missing for primary provider");
    }

    const res = await runLiveProviderStream({
      providerName: "openrouter",
      modelId: env.PRIMARY_MODEL,
      apiKey: env.OPENROUTER_API_KEY,
      system: params.systemPrompt,
      prompt: fullPrompt,
      tools: params.tools,
      timeoutMs: env.AI_REQUEST_TIMEOUT_MS,
      onDelta: params.onDelta,
    });

    return {
      fullText: res.text,
      aiMode: "live",
      primaryProvider: primaryLabel,
      fallbackProvider: null,
      fallbackTriggered: false,
      fallbackReason: null,
      finalModel: env.PRIMARY_MODEL,
      tokenUsage: res.usage,
      estimatedCostUsd: estimateCostUsd(env.PRIMARY_MODEL, res.usage),
    };
  } catch (primaryErr) {
    if (!isFailoverEligibleError(primaryErr)) {
      throw primaryErr;
    }

    const reason = primaryErr instanceof Error ? primaryErr.message : "Primary provider failure";
    logEvent("warn", "provider.primary_failed_switching", {
      requestId: params.requestId,
      studentId: params.studentId,
      provider: primaryLabel,
      errorCategory: "PROVIDER_FAILOVER",
    });

    if (hasGroq) {
      try {
        const res = await runLiveProviderStream({
          providerName: "groq",
          modelId: env.FALLBACK_MODEL,
          apiKey: env.GROQ_API_KEY,
          system: params.systemPrompt,
          prompt: fullPrompt,
          tools: params.tools,
          timeoutMs: env.AI_REQUEST_TIMEOUT_MS,
          onDelta: params.onDelta,
        });
        return {
          fullText: res.text,
          aiMode: "live",
          primaryProvider: primaryLabel,
          fallbackProvider: secondaryLabel,
          fallbackTriggered: true,
          fallbackReason: reason,
          finalModel: env.FALLBACK_MODEL,
          tokenUsage: res.usage,
          estimatedCostUsd: estimateCostUsd(env.FALLBACK_MODEL, res.usage),
        };
      } catch (secondaryErr) {
        logEvent("error", "provider.secondary_failed", {
          requestId: params.requestId,
          studentId: params.studentId,
          provider: secondaryLabel,
          errorCategory: "ALL_LIVE_PROVIDERS_FAILED",
          detail: secondaryErr instanceof Error ? secondaryErr.message : "Secondary failed",
        });
      }
    }

    // Final graceful degradation to grounded local synthesis when live providers fail
    let fullText = "";
    for await (const chunk of streamDeterministicMockText(params.fallbackMockText)) {
      fullText += chunk;
      params.onDelta(chunk);
    }
    const usage = estimateMockUsage(fullPrompt, fullText);
    return {
      fullText,
      aiMode: "mock",
      primaryProvider: primaryLabel,
      fallbackProvider: "deterministic-grounded-fallback",
      fallbackTriggered: true,
      fallbackReason: reason,
      finalModel: "deterministic-mock-v1",
      tokenUsage: usage,
      estimatedCostUsd: 0,
    };
  }
}

import { createGroq } from "@ai-sdk/groq";
import { createOpenAICompatible } from "@ai-sdk/openai-compatible";
import { generateText, Output, type LanguageModel } from "ai";
import type { z } from "zod";
import { getEnv } from "@/lib/config/env";
import { logEvent } from "@/lib/observability/logger";

export type LiveProviderName = "openrouter" | "groq";

export function createLiveLanguageModel(params: {
  provider: LiveProviderName;
  modelId: string;
  apiKey: string;
}): LanguageModel {
  if (params.provider === "openrouter") {
    return createOpenAICompatible({
      name: "openrouter",
      baseURL: "https://openrouter.ai/api/v1",
      apiKey: params.apiKey,
    })(params.modelId);
  }
  return createGroq({ apiKey: params.apiKey })(params.modelId);
}

/**
 * Generates a Zod-validated structured object in live mode using OpenRouter -> Groq failover.
 * Returns `null` when running in mock mode or when all live providers fail.
 */
export async function generateStructuredWithFallback<TOutput>(params: {
  schema: z.ZodType<TOutput>;
  system: string;
  prompt: string;
  requestTag: string;
}): Promise<TOutput | null> {
  const env = getEnv();
  if (env.AI_MODE === "mock") return null;

  const candidates: Array<{ provider: LiveProviderName; modelId: string; apiKey: string }> = [];
  if (env.OPENROUTER_API_KEY.trim()) {
    candidates.push({
      provider: "openrouter",
      modelId: env.PRIMARY_MODEL,
      apiKey: env.OPENROUTER_API_KEY,
    });
  }
  if (env.GROQ_API_KEY.trim()) {
    candidates.push({
      provider: "groq",
      modelId: env.FALLBACK_MODEL,
      apiKey: env.GROQ_API_KEY,
    });
  }

  for (const candidate of candidates) {
    try {
      const model = createLiveLanguageModel(candidate);
      const res = await generateText({
        model,
        system: params.system,
        prompt: params.prompt,
        output: Output.object({ schema: params.schema }),
        maxRetries: 0,
        abortSignal: AbortSignal.timeout(env.AI_REQUEST_TIMEOUT_MS),
      });
      return params.schema.parse(res.output);
    } catch (err) {
      logEvent("warn", "structured_generation.provider_failed", {
        provider: `${candidate.provider} (${candidate.modelId})`,
        errorCategory: params.requestTag,
        detail: err instanceof Error ? err.message : "Structured output failed",
      });
    }
  }

  return null;
}

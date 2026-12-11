import type { TokenUsageRecord } from "@/types/trace";

interface ModelPricePer1M {
  inputUsd: number;
  outputUsd: number;
}

/**
 * Documented reference pricing (USD per 1M tokens).
 * Unknown models return `null` rather than fabricating a number.
 */
const MODEL_PRICING_PER_1M: Record<string, ModelPricePer1M> = {
  "google/gemini-2.0-flash-001": { inputUsd: 0.1, outputUsd: 0.4 },
  "openai/gpt-4o-mini": { inputUsd: 0.15, outputUsd: 0.6 },
  "meta-llama/llama-3.3-70b-instruct": { inputUsd: 0.12, outputUsd: 0.3 },
  "llama-3.3-70b-versatile": { inputUsd: 0.59, outputUsd: 0.79 },
  "llama-3.1-8b-instant": { inputUsd: 0.05, outputUsd: 0.08 },
  "deterministic-mock-v1": { inputUsd: 0, outputUsd: 0 },
};

export function estimateCostUsd(model: string, usage: TokenUsageRecord | null): number | null {
  if (!usage) return null;
  const pricing = MODEL_PRICING_PER_1M[model];
  if (!pricing) return null;

  const inputCost = (usage.promptTokens / 1_000_000) * pricing.inputUsd;
  const outputCost = (usage.completionTokens / 1_000_000) * pricing.outputUsd;
  return Number((inputCost + outputCost).toFixed(6));
}

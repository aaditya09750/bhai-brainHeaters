import type { TokenUsageRecord } from "@/types/trace";

export async function* streamDeterministicMockText(text: string): AsyncGenerator<string> {
  const words = text.split(/(\s+)/);
  for (let i = 0; i < words.length; i += 3) {
    const chunk = words.slice(i, i + 3).join("");
    if (chunk) {
      yield chunk;
      await new Promise((resolve) => setTimeout(resolve, 12));
    }
  }
}

export function estimateMockUsage(promptText: string, completionText: string): TokenUsageRecord {
  const promptTokens = Math.max(40, Math.round(promptText.length / 4));
  const completionTokens = Math.max(20, Math.round(completionText.length / 4));
  return {
    promptTokens,
    completionTokens,
    totalTokens: promptTokens + completionTokens,
  };
}

import { getWeakTopicsData } from "@/lib/database/repositories/performance.repo";
import {
  GetWeakTopicsInputSchema,
  GetWeakTopicsOutputSchema,
} from "@/lib/tools/schemas/tool-schemas";

export async function runGetWeakTopics(rawInput: unknown) {
  const input = GetWeakTopicsInputSchema.parse(rawInput);
  const data = await getWeakTopicsData(input.studentId, input.subject);

  return GetWeakTopicsOutputSchema.parse({
    ...data,
    gradingBandPolicy:
      "Application-defined priority bands: <40% Critical, 40-59% Needs Improvement, 60-74% Moderate, >=75% Good (not official university passing thresholds).",
  });
}

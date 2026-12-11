import { getStudyPlanForStudent } from "@/lib/database/repositories/plan.repo";
import {
  GetStudyPlanInputSchema,
  GetStudyPlanOutputSchema,
} from "@/lib/tools/schemas/tool-schemas";

export async function runGetStudyPlan(rawInput: unknown) {
  const input = GetStudyPlanInputSchema.parse(rawInput);
  const plan = await getStudyPlanForStudent(input.studentId, input.range);

  if (!plan) {
    throw new Error(`Student not found for id: ${input.studentId}`);
  }

  return GetStudyPlanOutputSchema.parse(plan);
}

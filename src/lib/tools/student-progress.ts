import { getStudentProgressData } from "@/lib/database/repositories/progress.repo";
import {
  GetStudentProgressInputSchema,
  GetStudentProgressOutputSchema,
} from "@/lib/tools/schemas/tool-schemas";

export async function runGetStudentProgress(rawInput: unknown) {
  const input = GetStudentProgressInputSchema.parse(rawInput);
  const data = await getStudentProgressData(input.studentId, input.subject);

  if (!data) {
    throw new Error(`Student not found for id: ${input.studentId}`);
  }

  return GetStudentProgressOutputSchema.parse({
    student: {
      id: data.student.id,
      slug: data.student.slug,
      name: data.student.name,
      semester: data.student.semester,
      branch: data.student.branch,
      university: data.student.university,
      regulationYear: data.student.regulationYear,
      dailyTargetMinutes: data.student.dailyTargetMinutes,
      timezone: data.student.timezone,
    },
    subjects: data.subjects,
    weeklyStudyMinutes: data.weeklyStudyMinutes,
    weeklyTargetMinutes: data.weeklyTargetMinutes,
    studyStreakDays: data.studyStreakDays,
    overallCompletionPercent: data.overallCompletionPercent,
  });
}

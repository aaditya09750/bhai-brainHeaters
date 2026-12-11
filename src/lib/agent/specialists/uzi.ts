import type { UniversityRuleType } from "@prisma/client";
import { findUniversityRules } from "@/lib/database/repositories/rule.repo";
import { getStudentByIdOrSlug } from "@/lib/database/repositories/student.repo";

export interface UziSpecialistInput {
  studentId: string;
  question: string;
  ruleType?: UniversityRuleType;
}

export interface UziSpecialistResult {
  verified: boolean;
  isDemoData: boolean;
  university: string;
  regulationYear: string;
  answer: string;
  sourceTitle: string | null;
  missingDetails: string[];
}

function inferRuleType(
  question: string,
  explicit?: UniversityRuleType
): UniversityRuleType | undefined {
  if (explicit) return explicit;
  const q = question.toLowerCase();
  if (q.includes("grace")) return "GRACE_MARKS";
  if (q.includes("pass") || q.includes("cutoff") || q.includes("minimum marks"))
    return "PASSING_THRESHOLD";
  if (q.includes("backlog") || q.includes("carry")) return "BACKLOG_CARRY";
  if (q.includes("atkt") || q.includes("eligible") || q.includes("kt")) return "ATKT_ELIGIBILITY";
  return undefined;
}

export async function runUziSpecialist(input: UziSpecialistInput): Promise<UziSpecialistResult> {
  const student = await getStudentByIdOrSlug(input.studentId);
  if (!student) {
    return {
      verified: false,
      isDemoData: false,
      university: "Unknown",
      regulationYear: "Unknown",
      answer: "Unable to look up university regulations because the student profile was not found.",
      sourceTitle: null,
      missingDetails: ["Valid studentId", "University name", "Regulation year"],
    };
  }

  const ruleType = inferRuleType(input.question, input.ruleType);
  const exactRules = await findUniversityRules({
    university: student.university,
    regulationYear: student.regulationYear,
    ruleType,
  });

  // Never fabricate grace marks or unverified numeric cutoffs
  if (ruleType === "GRACE_MARKS" && exactRules.length === 0) {
    return {
      verified: false,
      isDemoData: false,
      university: student.university,
      regulationYear: student.regulationYear,
      answer: `I cannot confirm official grace-mark thresholds for ${student.university} (${student.regulationYear}) because no verified grace-mark ordinance record is stored in the rule repository. Please verify directly with your college examination cell or official ${student.university} circular.`,
      sourceTitle: null,
      missingDetails: [
        `Official ${student.university} ${student.regulationYear} grace-mark circular`,
        "Subject head marks breakdown (Theory vs Internal vs Oral)",
      ],
    };
  }

  const rules =
    exactRules.length > 0
      ? exactRules
      : await findUniversityRules({
          university: student.university,
          regulationYear: student.regulationYear,
        });

  if (rules.length === 0) {
    return {
      verified: false,
      isDemoData: false,
      university: student.university,
      regulationYear: student.regulationYear,
      answer: `I cannot confirm ATKT eligibility or passing rules for ${student.university} (${student.regulationYear}) because no verified regulation records exist for this university in the rule store. To check accurately, please share your official university syllabus ordinance or regulation circular.`,
      sourceTitle: null,
      missingDetails: [
        `Verified ${student.university} (${student.regulationYear}) ATKT/passing ordinance`,
        "Number of active backlog heads",
      ],
    };
  }

  const primaryRule = rules[0]!;
  const hasOfficial = rules.some((r) => r.isOfficial);
  const allDemo = rules.every((r) => r.isDemoData);

  const summaryLines = rules.map((r) => `- **${r.title}**: ${r.ruleText}`);

  return {
    verified: hasOfficial,
    isDemoData: allDemo,
    university: student.university,
    regulationYear: student.regulationYear,
    answer: `${summaryLines.join("\n")}\n\n${
      allDemo
        ? "Note: Stored entries are labelled demo fixtures (`isDemoData: true`), not official university circulars — verify final cutoff/grace-mark rules against your official exam cell notice."
        : ""
    }`.trim(),
    sourceTitle: primaryRule.sourceTitle,
    missingDetails: hasOfficial ? [] : ["Official university circular confirmation"],
  };
}

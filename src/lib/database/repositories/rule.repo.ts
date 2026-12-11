import { prisma } from "@/lib/database/prisma";
import type { UniversityRuleType } from "@prisma/client";

export async function findUniversityRules(params: {
  university: string;
  regulationYear: string;
  ruleType?: UniversityRuleType;
}) {
  return prisma.universityRule.findMany({
    where: {
      university: { equals: params.university, mode: "insensitive" },
      regulationYear: { equals: params.regulationYear, mode: "insensitive" },
      ...(params.ruleType ? { ruleType: params.ruleType } : {}),
    },
    orderBy: { createdAt: "desc" },
  });
}

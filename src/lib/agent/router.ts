import type { IntentType, SpecialistName } from "@/types/agent";

export interface RoutingDecision {
  intent: IntentType;
  targetSubjectName?: string;
  toolsToRun: Array<
    "get_student_progress" | "get_weak_topics" | "get_agent_artifacts" | "get_study_plan"
  >;
  specialists: SpecialistName[];
  planRange: "today" | "3days" | "week";
  topicFocus?: string;
}

const SUBJECT_ALIASES: Array<{ keywords: string[]; canonical: string }> = [
  { keywords: ["operating system", "operating systems", " os "], canonical: "Operating Systems" },
  { keywords: ["database", "dbms"], canonical: "Database Management Systems" },
  { keywords: ["computer network", "computer networks", " cn "], canonical: "Computer Networks" },
  { keywords: ["software engineering", " se "], canonical: "Software Engineering" },
  { keywords: ["data mining", " dm "], canonical: "Data Mining" },
  { keywords: ["algorithms", "daa"], canonical: "Design & Analysis of Algorithms" },
  { keywords: ["microprocessor", "microprocessors", " mp "], canonical: "Microprocessors" },
];

export function resolveSubjectFromQuery(
  query: string,
  subjectNames: string[],
  fallbackSubject?: string
): string | undefined {
  const padded = ` ${query.toLowerCase()} `;
  // Check exact student subject names first
  for (const name of subjectNames) {
    if (padded.includes(name.toLowerCase())) {
      return name;
    }
  }
  // Check common abbreviations scoped to enrolled subjects
  for (const alias of SUBJECT_ALIASES) {
    if (alias.keywords.some((kw) => padded.includes(kw))) {
      const matched = subjectNames.find((n) => n.toLowerCase() === alias.canonical.toLowerCase());
      if (matched) return matched;
    }
  }
  return fallbackSubject;
}

export function routeUserQuery(params: {
  query: string;
  subjectNames: string[];
  selectedSubjectName?: string;
}): RoutingDecision {
  const q = params.query.toLowerCase();
  const isCrossSubject =
    q.includes("where am i weak") ||
    q.includes("what should i fix first") ||
    q.includes("all subjects") ||
    q.includes("across subjects");

  const targetSubjectName = isCrossSubject
    ? undefined
    : resolveSubjectFromQuery(params.query, params.subjectNames, params.selectedSubjectName);

  const planRange: "today" | "3days" | "week" = q.includes("today")
    ? "today"
    : q.includes("week") || q.includes("7 day")
      ? "week"
      : "3days";

  const asksUniversityRule =
    q.includes("eligible") ||
    q.includes("grace mark") ||
    q.includes("passing rule") ||
    q.includes("passing mark") ||
    q.includes("university rule") ||
    q.includes("regulation") ||
    q.includes("uzi") ||
    /\b2 atkt\b|\bkt rule\b/.test(q);

  const asksNewQBank =
    ((q.includes("generate") || q.includes("create") || q.includes("make")) &&
      (q.includes("qbank") ||
        q.includes("question bank") ||
        q.includes("viva") ||
        q.includes("imp"))) ||
    q.includes("delegate to kabir") ||
    q.includes("ask kabir");

  const asksConceptDoubt =
    q.includes("explain") ||
    q.includes("how does") ||
    q.includes("why does") ||
    q.includes("difference between") ||
    q.includes("concept") ||
    q.includes("doubt") ||
    q.includes("lilic");

  if (asksUniversityRule && !q.includes("clear my atkt")) {
    return {
      intent: "UNIVERSITY_RULES",
      targetSubjectName,
      toolsToRun: ["get_student_progress", "get_study_plan"],
      specialists: ["UZI"],
      planRange,
    };
  }

  if (asksNewQBank) {
    return {
      intent: "QBANK_GENERATION",
      targetSubjectName,
      toolsToRun: ["get_student_progress", "get_weak_topics", "get_agent_artifacts"],
      specialists: ["KABIR"],
      planRange,
      topicFocus: q.includes("deadlock")
        ? "Deadlocks"
        : q.includes("memory")
          ? "Memory Management"
          : q.includes("dynamic programming")
            ? "Dynamic Programming"
            : undefined,
    };
  }

  if (asksConceptDoubt) {
    return {
      intent: "CONCEPT_DOUBT",
      targetSubjectName,
      toolsToRun: ["get_student_progress", "get_agent_artifacts"],
      specialists: ["LILIC"],
      planRange,
    };
  }

  if (q.includes("clear") && (q.includes("atkt") || q.includes("backlog"))) {
    return {
      intent: "ATKT_RECOVERY",
      targetSubjectName,
      toolsToRun: [
        "get_student_progress",
        "get_weak_topics",
        "get_agent_artifacts",
        "get_study_plan",
      ],
      specialists: ["UZI"],
      planRange: "3days",
    };
  }

  if (q.includes("plan") || q.includes("schedule") || q.includes("next 3 days")) {
    return {
      intent: "STUDY_PLANNING",
      targetSubjectName,
      toolsToRun: [
        "get_student_progress",
        "get_weak_topics",
        "get_agent_artifacts",
        "get_study_plan",
      ],
      specialists: [],
      planRange,
    };
  }

  if (q.includes("weak") || q.includes("fix first") || q.includes("score") || q.includes("quiz")) {
    return {
      intent: "WEAK_TOPICS",
      targetSubjectName: isCrossSubject ? undefined : targetSubjectName,
      toolsToRun: ["get_student_progress", "get_weak_topics", "get_agent_artifacts"],
      specialists: [],
      planRange,
    };
  }

  if (
    q.includes("note") ||
    q.includes("pluto") ||
    q.includes("kabir") ||
    q.includes("already made") ||
    q.includes("saved")
  ) {
    return {
      intent: "ARTIFACT_LOOKUP",
      targetSubjectName,
      toolsToRun: ["get_agent_artifacts", "get_student_progress"],
      specialists: [],
      planRange,
    };
  }

  if (
    q.includes("how much") ||
    q.includes("progress") ||
    q.includes("remaining") ||
    q.includes("what should i study")
  ) {
    return {
      intent: "PROGRESS_CHECK",
      targetSubjectName,
      toolsToRun: [
        "get_student_progress",
        "get_weak_topics",
        "get_agent_artifacts",
        "get_study_plan",
      ],
      specialists: [],
      planRange,
    };
  }

  return {
    intent: "GENERAL_STUDY",
    targetSubjectName,
    toolsToRun: [
      "get_student_progress",
      "get_weak_topics",
      "get_agent_artifacts",
      "get_study_plan",
    ],
    specialists: [],
    planRange,
  };
}

export type PerformanceBand =
  "CRITICAL" | "NEEDS_IMPROVEMENT" | "MODERATE" | "GOOD" | "UNATTEMPTED";

/**
 * Application-defined study priority bands (not official university passing rules).
 */
export function classifyScoreBand(score: number | null): PerformanceBand {
  if (score === null) return "UNATTEMPTED";
  if (score < 40) return "CRITICAL";
  if (score < 60) return "NEEDS_IMPROVEMENT";
  if (score < 75) return "MODERATE";
  return "GOOD";
}

export const BAND_LABELS: Record<PerformanceBand, string> = {
  CRITICAL: "Critical",
  NEEDS_IMPROVEMENT: "Needs Improvement",
  MODERATE: "Moderate",
  GOOD: "Good",
  UNATTEMPTED: "Unattempted",
};

export interface StarterPromptTemplate {
  id: string;
  template: string;
  requiresSubject: boolean;
}

export const STARTER_PROMPTS: StarterPromptTemplate[] = [
  {
    id: "plan-3-days",
    template: "Plan my next 3 days for [Subject Name]",
    requiresSubject: true,
  },
  {
    id: "what-to-study",
    template: "What should I study for [Subject Name]?",
    requiresSubject: true,
  },
  {
    id: "how-much-to-study",
    template: "How much should I study for [Subject Name]?",
    requiresSubject: true,
  },
  {
    id: "clear-atkt",
    template: "How can I clear my ATKT in [Subject Name]?",
    requiresSubject: true,
  },
  {
    id: "weakest-cross-subject",
    template: "Where am I weak right now and what should I fix first?",
    requiresSubject: false,
  },
  {
    id: "existing-artifacts",
    template: "What notes or Kabir packs have I already made for [Subject Name]?",
    requiresSubject: true,
  },
];

export function formatStarterPrompt(template: string, subjectName: string): string {
  return template.replaceAll("[Subject Name]", subjectName);
}

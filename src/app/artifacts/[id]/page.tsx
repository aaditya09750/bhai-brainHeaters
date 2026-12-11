import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  BookOpen,
  Bot,
  Calendar,
  FileQuestion,
  MessageSquareText,
  ShieldAlert,
  Sparkles,
} from "lucide-react";
import { MarkdownContent } from "@/components/chat/MarkdownContent";
import { SubpageHeader } from "@/components/layout/SubpageHeader";
import { CopyButton, PanelCard, StateCard, StatTile } from "@/components/ui";
import { getArtifactByIdForStudent } from "@/lib/database/repositories/artifact.repo";

export const dynamic = "force-dynamic";

const AGENT_META: Record<
  string,
  { label: string; role: string; tone: "accent" | "lime" | "default" }
> = {
  PLUTO: { label: "Pluto", role: "Notes Specialist", tone: "lime" },
  KABIR: { label: "Kabir", role: "QBank & PYQ Specialist", tone: "accent" },
  LILIC: { label: "Lilic", role: "Concept Doubt Specialist", tone: "default" },
};

const ARTIFACT_TYPE_LABELS: Record<string, string> = {
  NOTE: "Saved Note",
  QBANK: "Practice QBank",
  PYQ_PACK: "PYQ Pack",
  VIVA_IMP: "VIVA IMP",
  FORMULA_LIST: "Formula List",
  DOUBT: "Solved Doubt",
};

function formatIstDate(date: Date): string {
  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  }).format(date);
}

export default async function ArtifactViewerPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ studentId?: string }>;
}) {
  const { id } = await params;
  const { studentId } = await searchParams;

  if (!studentId) {
    return (
      <main className="safe-shell flex min-h-dvh w-full flex-col bg-ink text-white">
        <SubpageHeader sectionLabel="Saved Artifact" />
        <div className="flex flex-1 items-center justify-center py-8">
          <StateCard
            tone="down"
            icon={<ShieldAlert className="h-5 w-5" strokeWidth={1.8} />}
            eyebrow="Student Isolation"
            title="Missing Student Ownership Context"
            description="Saved Pluto notes, Kabir question banks, and Lilic doubt records require an explicit student ownership check before opening."
          />
        </div>
      </main>
    );
  }

  const artifact = await getArtifactByIdForStudent(studentId, id);
  if (!artifact) {
    notFound();
  }

  const agentInfo = AGENT_META[artifact.agentType] ?? {
    label: artifact.agentType,
    role: "Specialist Agent",
    tone: "default" as const,
  };
  const typeLabel = ARTIFACT_TYPE_LABELS[artifact.artifactType] ?? artifact.artifactType;
  const firstName = artifact.student.name.split(" ")[0] ?? artifact.student.name;
  const formattedUpdated = formatIstDate(artifact.updatedAt);

  const AgentIcon =
    artifact.agentType === "PLUTO"
      ? BookOpen
      : artifact.agentType === "KABIR"
        ? FileQuestion
        : MessageSquareText;

  return (
    <main className="safe-shell min-h-dvh w-full bg-ink text-white">
      <SubpageHeader
        sectionLabel={typeLabel}
        actions={<CopyButton text={artifact.content} />}
        contextBadge={
          <span className="inline-flex h-9 items-center gap-1.5 rounded-full border border-white/[0.07] bg-panel px-3 text-[11px] font-medium text-soft">
            <span className="h-1.5 w-1.5 rounded-full bg-lime" />
            {firstName} · Sem {artifact.student.semester}
          </span>
        }
      />

      <div className="mx-auto grid w-full max-w-5xl grid-cols-1 gap-4 lg:grid-cols-[1fr_280px] lg:items-start">
        {/* Document Reading Pane */}
        <PanelCard className="p-5 sm:p-8">
          <article>
            <header className="border-b border-white/[0.06] pb-5">
              <div className="flex flex-wrap items-center gap-2 text-[11px]">
                <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-accent">
                  {artifact.subject.code} · {artifact.subject.name}
                </span>
                <span className="text-muted/50" aria-hidden="true">
                  ·
                </span>
                <span className="inline-flex items-center gap-1 rounded-full border border-white/[0.08] bg-[#101010] px-2.5 py-0.5 font-medium text-soft">
                  <Bot className="h-3 w-3 text-accent" strokeWidth={1.8} />
                  {agentInfo.label} · {typeLabel}
                </span>
              </div>

              <h1 className="mt-2.5 text-[22px] font-semibold leading-snug tracking-tight text-white sm:text-[26px]">
                {artifact.title}
              </h1>

              {artifact.description && (
                <p className="mt-2 max-w-[65ch] text-[13px] leading-relaxed text-soft">
                  {artifact.description}
                </p>
              )}

              {artifact.isAiGenerated && (
                <div className="mt-4 inline-flex items-center gap-2 rounded-xl border border-lime/25 bg-lime/[0.06] px-3 py-1.5 text-[11px] font-medium text-lime">
                  <Sparkles className="h-3.5 w-3.5 shrink-0" strokeWidth={1.8} />
                  <span>
                    AI-generated study practice material — cross-check official university
                    circulars when verifying exam formats.
                  </span>
                </div>
              )}
            </header>

            <div className="mt-6 max-w-[70ch] [overflow-wrap:anywhere]">
              <MarkdownContent content={artifact.content} variant="article" />
            </div>
          </article>
        </PanelCard>

        {/* Artifact Metadata Rail */}
        <aside className="lg:sticky lg:top-5">
          <PanelCard className="space-y-4 p-5">
            <StatTile
              icon={<AgentIcon className="h-4 w-4" strokeWidth={1.8} />}
              tone={agentInfo.tone}
              label={agentInfo.role}
              value={<span className="text-[18px]">{agentInfo.label}</span>}
              sublabel={typeLabel}
            />

            <dl className="divide-y divide-white/[0.06] border-y border-white/[0.06] text-[12px]">
              <div className="flex items-center justify-between gap-2 py-2.5">
                <dt className="text-muted">Subject</dt>
                <dd className="text-right font-medium text-white">{artifact.subject.name}</dd>
              </div>
              <div className="flex items-center justify-between gap-2 py-2.5">
                <dt className="text-muted">Student</dt>
                <dd className="text-right font-medium text-soft">{artifact.student.name}</dd>
              </div>
              <div className="flex items-center justify-between gap-2 py-2.5">
                <dt className="inline-flex items-center gap-1.5 text-muted">
                  <Calendar className="h-3.5 w-3.5" strokeWidth={1.7} />
                  <span>Updated</span>
                </dt>
                <dd className="font-mono text-[11px] tabular-nums text-soft">
                  {formattedUpdated}
                </dd>
              </div>
            </dl>

            <div className="space-y-2 pt-1">
              <Link
                href="/"
                className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-full bg-accent px-4 text-[12px] font-semibold text-[#171717] transition-colors hover:bg-accent-hover"
              >
                <ArrowLeft className="h-3.5 w-3.5" strokeWidth={2} />
                <span>Back to Study Workspace</span>
              </Link>
              <p className="text-center text-[11px] leading-relaxed text-muted">
                Saved in your student workspace so Bhai reuses it without regenerating duplicates.
              </p>
            </div>
          </PanelCard>
        </aside>
      </div>
    </main>
  );
}

import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Bot, Sparkles } from "lucide-react";
import { MarkdownContent } from "@/components/chat/MarkdownContent";
import { getArtifactByIdForStudent } from "@/lib/database/repositories/artifact.repo";

export const dynamic = "force-dynamic";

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
      <main className="safe-shell flex min-h-dvh w-full items-center justify-center bg-ink text-white">
        <div className="max-w-md rounded-[22px] border border-line bg-panel p-6 text-center">
          <p className="text-sm font-semibold text-down">Missing Student Ownership Context</p>
          <p className="mt-1 text-xs text-muted">
            Artifacts require an explicit student ownership check before opening.
          </p>
          <Link
            href="/"
            className="mt-4 inline-flex items-center gap-2 rounded-full bg-accent px-4 py-2 text-xs font-semibold text-[#171717]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Return to Bhai
          </Link>
        </div>
      </main>
    );
  }

  const artifact = await getArtifactByIdForStudent(studentId, id);
  if (!artifact) {
    notFound();
  }

  return (
    <main className="safe-shell min-h-dvh w-full bg-ink text-white">
      <div className="mx-auto max-w-4xl">
        <Link
          href="/"
          className="inline-flex items-center gap-2 rounded-full border border-line bg-panel px-4 py-2 text-xs font-medium text-soft transition-colors hover:border-[#3d3d3d] hover:text-white"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Study Workspace
        </Link>

        <article className="mt-5 rounded-[24px] border border-line bg-panel p-5 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line/70 pb-4">
            <div>
              <div className="flex flex-wrap items-center gap-2 text-[11px]">
                <span className="inline-flex items-center gap-1 rounded-full bg-accent/15 px-2.5 py-0.5 font-semibold text-accent">
                  <Bot className="h-3 w-3" />
                  {artifact.agentType} · {artifact.artifactType}
                </span>
                <span className="rounded-full border border-line bg-[#111111] px-2.5 py-0.5 text-soft">
                  {artifact.subject.name}
                </span>
                {artifact.isAiGenerated && (
                  <span className="inline-flex items-center gap-1 rounded-full border border-lime/40 bg-lime/10 px-2.5 py-0.5 font-medium text-lime">
                    <Sparkles className="h-3 w-3" />
                    AI-Generated Practice Content
                  </span>
                )}
              </div>
              <h1 className="mt-2.5 text-xl font-semibold text-white sm:text-2xl">
                {artifact.title}
              </h1>
              <p className="mt-1 text-xs text-muted">
                Saved for {artifact.student.name} · {artifact.description}
              </p>
            </div>
          </div>

          <div className="mt-5">
            <MarkdownContent content={artifact.content} />
          </div>
        </article>
      </div>
    </main>
  );
}

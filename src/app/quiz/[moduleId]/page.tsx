import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { QuizRunnerClient } from "@/components/artifacts/QuizRunnerClient";
import { getModuleForStudent } from "@/lib/database/repositories/performance.repo";

export const dynamic = "force-dynamic";

export default async function ModuleQuizPage({
  params,
  searchParams,
}: {
  params: Promise<{ moduleId: string }>;
  searchParams: Promise<{ studentId?: string }>;
}) {
  const { moduleId } = await params;
  const { studentId } = await searchParams;

  if (!studentId) {
    return (
      <main className="safe-shell flex min-h-dvh w-full items-center justify-center bg-ink text-white">
        <div className="max-w-md rounded-[22px] border border-line bg-panel p-6 text-center">
          <p className="text-sm font-semibold text-down">Missing Student Context</p>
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

  const mod = await getModuleForStudent(studentId, moduleId);
  if (!mod) {
    notFound();
  }

  return (
    <main className="safe-shell min-h-dvh w-full bg-ink text-white">
      <QuizRunnerClient
        studentId={studentId}
        moduleId={mod.id}
        moduleName={mod.moduleName}
        subjectName={mod.subject.name}
        currentScore={mod.quizScore}
      />
    </main>
  );
}

import { notFound } from "next/navigation";
import { ShieldAlert } from "lucide-react";
import { QuizRunnerClient } from "@/components/artifacts/QuizRunnerClient";
import { SubpageHeader } from "@/components/layout/SubpageHeader";
import { StateCard } from "@/components/ui";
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
      <main className="safe-shell flex min-h-dvh w-full flex-col bg-ink text-white">
        <SubpageHeader sectionLabel="Practice Drill" />
        <div className="flex flex-1 items-center justify-center py-8">
          <StateCard
            tone="down"
            icon={<ShieldAlert className="h-5 w-5" strokeWidth={1.8} />}
            eyebrow="Student Isolation"
            title="Missing Student Context"
            description="Practice quizzes require a valid student context so updated module scores stay scoped to your active persona."
          />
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
        studentName={mod.student.name}
        studentSemester={mod.student.semester}
        moduleId={mod.id}
        moduleName={mod.moduleName}
        subjectName={mod.subject.name}
        subjectCode={mod.subject.code}
        currentScore={mod.quizScore}
        quizAttempts={mod.quizAttempts}
      />
    </main>
  );
}

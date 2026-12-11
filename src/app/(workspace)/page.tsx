import { BhaiWorkspaceClient } from "@/components/layout/BhaiWorkspaceClient";
import { getEnv } from "@/lib/config/env";
import { listConversationsForStudent } from "@/lib/database/repositories/conversation.repo";
import { getStudentSnapshotPayload } from "@/lib/database/repositories/snapshot.repo";
import { listAllPersonas } from "@/lib/database/repositories/student.repo";
import type { ConversationSummaryDto } from "@/types/api";
import type { StudentSnapshotPayload, StudentSummary } from "@/types/student";

export const dynamic = "force-dynamic";

export default async function WorkspacePage() {
  const env = getEnv();

  let personas: StudentSummary[] = [];
  let initialSnapshot: StudentSnapshotPayload | null = null;
  let initialConversations: ConversationSummaryDto[] = [];
  let dbError: string | null = null;

  try {
    personas = await listAllPersonas();
    if (personas.length > 0) {
      const firstId = personas[0]!.id;
      [initialSnapshot, initialConversations] = await Promise.all([
        getStudentSnapshotPayload(firstId),
        listConversationsForStudent(firstId),
      ]);
    }
  } catch (err) {
    dbError = err instanceof Error ? err.message : "Database not reachable yet";
  }

  if (!initialSnapshot || personas.length === 0) {
    return (
      <main className="safe-shell flex min-h-dvh w-full items-center justify-center bg-ink text-white">
        <div className="max-w-lg rounded-[24px] border border-line bg-panel p-6">
          <p className="text-xs font-semibold uppercase tracking-wider text-accent">
            Bhai Setup Required
          </p>
          <h1 className="mt-2 text-xl font-semibold">Database &amp; Seed Not Ready</h1>
          <p className="mt-2 text-sm text-soft">
            {dbError
              ? `Could not connect to PostgreSQL: ${dbError}`
              : "PostgreSQL is connected, but no student personas have been seeded yet."}
          </p>
          <pre className="mt-4 overflow-x-auto rounded-xl border border-line bg-[#0f0f0f] p-3 font-mono text-xs text-lime">
            {`docker compose up -d db\npnpm db:migrate\npnpm db:seed`}
          </pre>
        </div>
      </main>
    );
  }

  return (
    <BhaiWorkspaceClient
      initialPersonas={personas}
      initialSnapshot={initialSnapshot}
      initialConversations={initialConversations}
      initialAiMode={env.AI_MODE}
      showDevControls={env.ENABLE_TRACE_DRAWER}
    />
  );
}

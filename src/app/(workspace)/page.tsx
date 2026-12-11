import { Database } from "lucide-react";
import { BhaiWorkspaceClient } from "@/components/layout/BhaiWorkspaceClient";
import { SubpageHeader } from "@/components/layout/SubpageHeader";
import { StateCard } from "@/components/ui";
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
      <main className="safe-shell flex min-h-dvh w-full flex-col bg-ink text-white">
        <SubpageHeader sectionLabel="System Setup" showBack={false} />
        <div className="flex flex-1 items-center justify-center py-8">
          <StateCard
            tone="accent"
            icon={<Database className="h-5 w-5" strokeWidth={1.8} />}
            eyebrow="Bhai Setup Required"
            title="Database & Seed Not Ready"
            description={
              dbError
                ? `Could not connect to PostgreSQL: ${dbError}`
                : "PostgreSQL is connected, but no student personas have been seeded yet. Run the migration and idempotent seed script below."
            }
            codeBlock={`pnpm db:migrate\npnpm db:seed`}
            actionHref="/"
            actionLabel="Retry Workspace Connection"
          />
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

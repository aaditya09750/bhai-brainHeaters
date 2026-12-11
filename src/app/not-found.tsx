import { Compass } from "lucide-react";
import { SubpageHeader } from "@/components/layout/SubpageHeader";
import { StateCard } from "@/components/ui";

export default function NotFound() {
  return (
    <main className="safe-shell flex min-h-dvh w-full flex-col bg-ink text-white">
      <SubpageHeader sectionLabel="Not Found" />
      <div className="flex flex-1 items-center justify-center py-8">
        <StateCard
          tone="accent"
          icon={<Compass className="h-5 w-5" strokeWidth={1.8} />}
          eyebrow="404 · Not Found"
          title="Study record not found"
          description="This quiz module or saved artifact does not exist, or belongs to a different student persona."
          actionHref="/"
          actionLabel="Back to Study Workspace"
        />
      </div>
    </main>
  );
}

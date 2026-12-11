import { SubpageHeader } from "@/components/layout/SubpageHeader";
import { PanelCard, PanelSkeleton, SkeletonBar } from "@/components/ui";

export default function ArtifactLoading() {
  return (
    <main className="safe-shell min-h-dvh w-full bg-ink text-white">
      <SubpageHeader sectionLabel="Saved Artifact" />
      <div className="mx-auto grid w-full max-w-5xl grid-cols-1 gap-4 lg:grid-cols-[1fr_280px] lg:items-start">
        <PanelCard className="space-y-5 p-5 sm:p-8">
          <div className="space-y-3 border-b border-white/[0.06] pb-5">
            <SkeletonBar className="h-3 w-44" />
            <SkeletonBar className="h-7 w-3/4" />
            <SkeletonBar className="h-3.5 w-2/3 bg-white/[0.04]" />
          </div>
          <div className="space-y-3">
            <SkeletonBar className="h-4 w-full bg-white/[0.04]" />
            <SkeletonBar className="h-4 w-11/12 bg-white/[0.04]" />
            <SkeletonBar className="h-4 w-4/5 bg-white/[0.04]" />
            <SkeletonBar className="h-28 w-full rounded-2xl bg-white/[0.03]" />
          </div>
        </PanelCard>
        <PanelSkeleton rows={3} />
      </div>
    </main>
  );
}

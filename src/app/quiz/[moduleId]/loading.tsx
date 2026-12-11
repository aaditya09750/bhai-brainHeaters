import { SubpageHeader } from "@/components/layout/SubpageHeader";
import { PanelCard, PanelSkeleton, SkeletonBar } from "@/components/ui";

export default function QuizLoading() {
  return (
    <main className="safe-shell min-h-dvh w-full bg-ink text-white">
      <SubpageHeader sectionLabel="Practice Drill" />
      <div className="mx-auto grid w-full max-w-5xl grid-cols-1 gap-4 lg:grid-cols-[1fr_300px] lg:items-start xl:grid-cols-[1fr_320px]">
        <PanelCard className="space-y-6 p-5 sm:p-7">
          <div className="space-y-2 border-b border-white/[0.06] pb-5">
            <SkeletonBar className="h-3 w-40" />
            <SkeletonBar className="h-7 w-64" />
          </div>
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="space-y-3 border-b border-white/[0.06] pb-6 last:border-b-0">
              <SkeletonBar className="h-4 w-5/6" />
              <div className="space-y-2 pl-0 sm:pl-10">
                <SkeletonBar className="h-12 w-full rounded-2xl bg-white/[0.04]" />
                <SkeletonBar className="h-12 w-full rounded-2xl bg-white/[0.04]" />
                <SkeletonBar className="h-12 w-full rounded-2xl bg-white/[0.04]" />
              </div>
            </div>
          ))}
        </PanelCard>
        <PanelSkeleton rows={4} />
      </div>
    </main>
  );
}

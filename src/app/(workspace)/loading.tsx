import { BhaiMark, PanelCard, PanelSkeleton, SkeletonBar } from "@/components/ui";

export default function WorkspaceLoading() {
  return (
    <div className="safe-shell flex min-h-dvh w-full flex-col bg-ink text-white lg:h-dvh lg:overflow-hidden">
      {/* Header Skeleton matching TopBar */}
      <header className="flex items-center justify-between gap-2 pb-3 lg:grid lg:grid-cols-[1fr_auto_1fr] lg:gap-4">
        <div className="flex items-center gap-2.5">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl border border-white/[0.08] bg-panel">
            <BhaiMark className="h-5 w-5" />
          </span>
          <span className="text-[15px] font-semibold tracking-tight text-white">Bhai</span>
        </div>
        <SkeletonBar className="hidden h-9 w-64 border border-white/[0.06] bg-panel lg:block" />
        <div className="flex items-center justify-end gap-2">
          <SkeletonBar className="h-9 w-24 bg-panel" />
          <SkeletonBar className="h-9 w-24 bg-panel" />
        </div>
      </header>

      {/* Main 2-Column Workspace Skeleton */}
      <div className="grid min-h-0 flex-1 grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_380px] xl:grid-cols-[minmax(0,1fr)_420px]">
        <PanelCard className="flex min-h-[60dvh] flex-col justify-between p-5 lg:min-h-0">
          <div className="space-y-3">
            <SkeletonBar className="h-6 w-48" />
            <SkeletonBar className="h-3.5 w-72 bg-white/[0.04]" />
          </div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {Array.from({ length: 4 }).map((_, i) => (
              <SkeletonBar key={i} className="h-11 w-full rounded-2xl bg-white/[0.04]" />
            ))}
          </div>
        </PanelCard>

        <div className="hidden space-y-4 lg:block">
          <PanelSkeleton rows={3} />
          <PanelSkeleton rows={3} />
        </div>
      </div>
    </div>
  );
}

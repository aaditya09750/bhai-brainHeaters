import { PanelCard } from "@/components/ui/Primitives";
import { cn } from "@/lib/utils/cn";

export function SkeletonBar({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        "animate-pulse rounded-full bg-white/[0.06] motion-reduce:animate-none",
        className
      )}
    />
  );
}

export function PanelSkeleton({
  rows = 4,
  className,
}: {
  rows?: number;
  className?: string;
}) {
  return (
    <PanelCard className={cn("space-y-3", className)}>
      <div className="flex items-center justify-between gap-3">
        <SkeletonBar className="h-3.5 w-32" />
        <SkeletonBar className="h-5 w-16" />
      </div>
      <div className="space-y-2.5 pt-1">
        {Array.from({ length: rows }).map((_, i) => (
          <div
            key={i}
            className="animate-pulse rounded-2xl border border-white/[0.05] bg-white/[0.02] p-3.5 motion-reduce:animate-none"
          >
            <SkeletonBar className="h-3 w-3/4" />
            <SkeletonBar className="mt-2 h-2.5 w-1/2 bg-white/[0.04]" />
          </div>
        ))}
      </div>
    </PanelCard>
  );
}

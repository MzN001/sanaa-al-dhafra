import { cn } from "@/lib/cn";

/** Shimmering placeholder block. Size it with className (e.g. "h-6 w-40"). */
export function Skeleton({ className, rounded = "rounded-xl" }: { className?: string; rounded?: string }) {
  return <div aria-hidden className={cn("skeleton", rounded, className)} />;
}

/** Lines of text placeholder; the last line is shorter. */
export function SkeletonText({ lines = 3, className }: { lines?: number; className?: string }) {
  return (
    <div aria-hidden className={cn("flex flex-col gap-2.5", className)}>
      {Array.from({ length: lines }).map((_, i) => (
        <div key={i} className={cn("skeleton h-3.5 rounded-full", i === lines - 1 ? "w-3/5" : "w-full")} />
      ))}
    </div>
  );
}

/** Card-shaped placeholder matching <Card> / <HostCard> proportions. */
export function SkeletonCard({ className, media = false }: { className?: string; media?: boolean }) {
  return (
    <div aria-hidden className={cn("rounded-card border border-line bg-card p-6", className)}>
      {media && <div className="skeleton mb-6 h-40 rounded-xl" />}
      <div className="flex items-center gap-3">
        <div className="skeleton size-11 rounded-full" />
        <div className="flex flex-1 flex-col gap-2">
          <div className="skeleton h-3.5 w-1/3 rounded-full" />
          <div className="skeleton h-3 w-1/4 rounded-full" />
        </div>
      </div>
      <div className="skeleton mt-6 h-5 w-2/3 rounded-full" />
      <SkeletonText lines={2} className="mt-4" />
      <div className="mt-6 flex gap-3">
        <div className="skeleton h-11 flex-1 rounded-full" />
        <div className="skeleton h-11 w-11 rounded-full" />
      </div>
    </div>
  );
}

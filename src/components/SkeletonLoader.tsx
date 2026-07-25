import clsx from "clsx";

interface SkeletonProps {
  className?: string;
}

export function Skeleton({ className }: SkeletonProps) {
  return <div className={clsx("skeleton", className)} />;
}

export function LeadRowSkeleton() {
  return (
    <div className="flex items-center justify-between px-4 py-3 animate-pulse">
      <div className="flex flex-col gap-2 flex-1">
        <Skeleton className="h-4 w-40 rounded" />
        <Skeleton className="h-3 w-56 rounded" />
      </div>
      <div className="flex items-center gap-3">
        <Skeleton className="h-3 w-20 rounded" />
        <Skeleton className="h-5 w-16 rounded-full" />
      </div>
    </div>
  );
}

export function LeadTableSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <div className="card divide-y divide-border">
      {Array.from({ length: rows }).map((_, i) => (
        <LeadRowSkeleton key={i} />
      ))}
    </div>
  );
}

export function LeadDetailSkeleton() {
  return (
    <div className="space-y-6 animate-pulse">
      {/* Header card */}
      <div className="card p-6">
        <div className="flex items-start justify-between">
          <div className="space-y-2">
            <Skeleton className="h-6 w-48 rounded" />
            <Skeleton className="h-4 w-64 rounded" />
          </div>
          <Skeleton className="h-6 w-20 rounded-full" />
        </div>
        <div className="mt-4 space-y-2">
          <Skeleton className="h-4 w-full rounded" />
          <Skeleton className="h-4 w-3/4 rounded" />
        </div>
        <div className="flex gap-2 mt-6">
          <Skeleton className="h-8 w-32 rounded" />
          <Skeleton className="h-8 w-28 rounded" />
        </div>
      </div>

      {/* Notes card */}
      <div className="card p-6">
        <Skeleton className="h-5 w-16 rounded mb-4" />
        <div className="space-y-3">
          {[1, 2].map((i) => (
            <div key={i} className="space-y-1.5">
              <Skeleton className="h-4 w-full rounded" />
              <Skeleton className="h-3 w-32 rounded" />
            </div>
          ))}
        </div>
      </div>

      {/* Activity card */}
      <div className="card p-6">
        <Skeleton className="h-5 w-24 rounded mb-4" />
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-3 w-64 rounded" />
          ))}
        </div>
      </div>
    </div>
  );
}

export function KanbanSkeleton() {
  return (
    <div className="flex gap-4 overflow-x-auto pb-4">
      {Array.from({ length: 5 }).map((_, i) => (
        <div key={i} className="flex-shrink-0 w-64 space-y-3">
          <Skeleton className="h-6 w-24 rounded" />
          {Array.from({ length: Math.floor(Math.random() * 3) + 1 }).map((_, j) => (
            <div key={j} className="card p-4 space-y-2 animate-pulse">
              <Skeleton className="h-4 w-32 rounded" />
              <Skeleton className="h-3 w-40 rounded" />
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}

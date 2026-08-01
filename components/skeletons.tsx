import { Skeleton } from '@/components/ui/skeleton';

// Skeleton for the tracking box on the hero
export function TrackBoxSkeleton() {
  return (
    <div className="flex flex-col gap-3 rounded-2xl bg-card p-4 shadow-card-lg sm:flex-row sm:items-center sm:gap-2 sm:p-2">
      <Skeleton className="h-12 flex-1 rounded-xl" />
      <Skeleton className="h-12 w-full rounded-xl sm:w-40" />
    </div>
  );
}

// Skeleton for a tracking result card
export function TrackingResultSkeleton() {
  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-border bg-card p-6 shadow-card">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-2">
            <Skeleton className="h-5 w-32" />
            <Skeleton className="h-8 w-48" />
          </div>
          <Skeleton className="h-8 w-28 rounded-full" />
        </div>
        <div className="mt-6">
          <Skeleton className="h-3 w-full rounded-full" />
        </div>
        <div className="mt-6 grid grid-cols-2 gap-4 md:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="space-y-2">
              <Skeleton className="h-4 w-20" />
              <Skeleton className="h-6 w-28" />
            </div>
          ))}
        </div>
      </div>
      <div className="rounded-2xl border border-border bg-card p-6 shadow-card">
        <Skeleton className="mb-6 h-6 w-32" />
        <div className="space-y-5">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="flex gap-4">
              <Skeleton className="h-10 w-10 rounded-full" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-4 w-32" />
                <Skeleton className="h-3 w-48" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// Skeleton for a services grid
export function ServicesSkeleton() {
  return (
    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: 6 }).map((_, i) => (
        <div key={i} className="rounded-2xl border border-border bg-card p-6 shadow-card">
          <Skeleton className="mb-4 h-12 w-12 rounded-xl" />
          <Skeleton className="mb-2 h-6 w-36" />
          <Skeleton className="mb-4 h-4 w-full" />
          <Skeleton className="h-4 w-2/3" />
        </div>
      ))}
    </div>
  );
}

// Skeleton for statistics section
export function StatsSkeleton() {
  return (
    <div className="grid grid-cols-2 gap-6 lg:grid-cols-4">
      {Array.from({ length: 4 }).map((_, i) => (
        <div key={i} className="rounded-2xl bg-card p-6 shadow-card">
          <Skeleton className="mb-3 h-8 w-8 rounded-lg" />
          <Skeleton className="mb-2 h-10 w-24" />
          <Skeleton className="h-4 w-32" />
        </div>
      ))}
    </div>
  );
}

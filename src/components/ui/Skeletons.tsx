export function HeroSkeleton() {
  return (
    <div className="glass-panel relative overflow-hidden rounded-3xl p-8 sm:p-12 lg:p-16">
      <div className="max-w-xl space-y-4">
        <div className="skeleton-shimmer h-6 w-36 rounded-full" />
        <div className="skeleton-shimmer h-12 w-3/4 rounded-xl" />
        <div className="skeleton-shimmer h-4 w-full rounded-lg" />
        <div className="skeleton-shimmer h-4 w-5/6 rounded-lg" />
        <div className="flex gap-3 pt-2">
          <div className="skeleton-shimmer h-11 w-32 rounded-full" />
          <div className="skeleton-shimmer h-11 w-36 rounded-full" />
        </div>
      </div>
    </div>
  );
}

export function MovieGridSkeleton({ count = 4 }: { count?: number }) {
  return (
    <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className="glass-panel overflow-hidden rounded-2xl"
        >
          <div className="skeleton-shimmer aspect-[2/3] w-full" />
          <div className="space-y-2 p-3.5">
            <div className="skeleton-shimmer h-4 w-3/4 rounded" />
            <div className="flex justify-between">
              <div className="skeleton-shimmer h-3 w-12 rounded" />
              <div className="skeleton-shimmer h-3 w-10 rounded" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

export function DetailSkeleton() {
  return (
    <div className="glass-panel grid gap-8 rounded-3xl p-6 sm:p-10 md:grid-cols-[240px_1fr]">
      <div className="skeleton-shimmer aspect-[2/3] w-full rounded-2xl" />
      <div className="flex flex-col justify-center space-y-4">
        <div className="flex gap-2">
          <div className="skeleton-shimmer h-6 w-20 rounded-full" />
          <div className="skeleton-shimmer h-6 w-24 rounded-full" />
        </div>
        <div className="skeleton-shimmer h-10 w-2/3 rounded-xl" />
        <div className="skeleton-shimmer h-4 w-full rounded" />
        <div className="skeleton-shimmer h-4 w-5/6 rounded" />
        <div className="flex gap-3 pt-2">
          <div className="skeleton-shimmer h-11 w-40 rounded-full" />
          <div className="skeleton-shimmer h-11 w-44 rounded-full" />
        </div>
      </div>
    </div>
  );
}

export function PlayerSkeleton() {
  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <div className="skeleton-shimmer aspect-video w-full rounded-2xl border border-sky-200/15" />
      <div className="glass-panel space-y-3 rounded-2xl p-6">
        <div className="skeleton-shimmer h-7 w-1/3 rounded-lg" />
        <div className="skeleton-shimmer h-4 w-full rounded" />
        <div className="skeleton-shimmer h-4 w-4/5 rounded" />
      </div>
    </div>
  );
}

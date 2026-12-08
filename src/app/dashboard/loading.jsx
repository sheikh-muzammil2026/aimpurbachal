export default function DashboardLoading() {
  return (
    <div
      className="dashboard-container space-y-6"
      role="status"
      aria-live="polite"
      aria-label="ড্যাশবোর্ড লোড হচ্ছে"
    >
      {/* Hero / Page Header Skeleton */}
      <div className="bg-primary/90 rounded-2xl p-5 sm:p-6 border border-border-soft/30 shadow-sm flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div className="space-y-2.5 w-full sm:w-1/2">
          <div className="h-6 sm:h-7 w-48 sm:w-64 rounded-lg bg-white/20 animate-pulse" />
          <div className="h-3.5 w-64 sm:w-80 max-w-full rounded-md bg-white/15 animate-pulse" />
        </div>
        <div className="flex items-center gap-2.5 w-full sm:w-auto">
          <div className="h-9 w-28 rounded-xl bg-white/15 animate-pulse" />
          <div className="h-9 w-28 rounded-xl bg-accent/60 animate-pulse" />
        </div>
      </div>

      {/* KPI Summary Cards Skeleton */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[0, 1, 2, 3].map((idx) => (
          <div
            key={idx}
            className="skeleton-surface rounded-2xl p-4 sm:p-5 space-y-3 shadow-xs"
          >
            <div className="flex items-center justify-between">
              <div className="h-3.5 w-24 rounded-md skeleton-shimmer" />
              <div className="w-9 h-9 rounded-xl skeleton-shimmer" />
            </div>
            <div className="h-7 w-20 rounded-lg skeleton-shimmer" />
            <div className="h-3 w-32 rounded-md skeleton-shimmer" />
          </div>
        ))}
      </div>

      {/* Main Content / Filter & Table Skeleton */}
      <div className="skeleton-surface rounded-2xl p-4 sm:p-6 space-y-4 shadow-xs">
        <div className="flex flex-col sm:flex-row justify-between gap-3 pb-3 border-b border-border-soft/30">
          <div className="h-9 w-full sm:w-72 rounded-xl skeleton-shimmer" />
          <div className="flex items-center gap-2">
            <div className="h-9 w-28 rounded-xl skeleton-shimmer" />
            <div className="h-9 w-28 rounded-xl skeleton-shimmer" />
          </div>
        </div>

        <div className="space-y-3">
          {[0, 1, 2, 3, 4, 5].map((row) => (
            <div
              key={row}
              className="grid grid-cols-12 gap-3 items-center py-2 border-b border-border-soft/20 last:border-b-0"
            >
              <div className="col-span-5 sm:col-span-4 flex items-center gap-3">
                <div className="w-9 h-9 rounded-full skeleton-shimmer shrink-0" />
                <div className="space-y-1.5 flex-1">
                  <div className="h-3.5 w-3/4 rounded-md skeleton-shimmer" />
                  <div className="h-2.5 w-1/2 rounded-md skeleton-shimmer" />
                </div>
              </div>
              <div className="col-span-4 sm:col-span-3">
                <div className="h-3.5 w-4/5 rounded-md skeleton-shimmer" />
              </div>
              <div className="hidden sm:block sm:col-span-3">
                <div className="h-3.5 w-2/3 rounded-md skeleton-shimmer" />
              </div>
              <div className="col-span-3 sm:col-span-2 flex justify-end">
                <div className="h-7 w-16 rounded-lg skeleton-shimmer" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

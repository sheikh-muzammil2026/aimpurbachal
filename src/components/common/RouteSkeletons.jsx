/**
 * Reusable zero-JS Server Component skeletons for route & nested `loading.jsx` boundaries.
 * Matching real layout proportions prevents CLS and keeps shared navbars/sidebars interactive.
 */

export function PublicPageSkeleton() {
  return (
    <div className="page-wrapper animate-pulse" aria-busy="true" aria-label="Loading page">
      <div className="site-container space-y-8 pt-6">
        {/* Header / Banner Skeleton */}
        <div className="rounded-2xl bg-surface-card border border-border-soft/50 p-6 sm:p-8 space-y-4 shadow-xs">
          <div className="h-4 w-32 rounded-full bg-border-soft/50" />
          <div className="h-8 sm:h-10 w-2/3 max-w-md rounded-xl bg-border-soft/60" />
          <div className="h-4 w-full max-w-2xl rounded-lg bg-border-soft/40" />
        </div>

        {/* Content Grid Skeleton */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3, 4, 5, 6].map((item) => (
            <div
              key={item}
              className="rounded-2xl bg-surface-card border border-border-soft/40 p-5 space-y-4 shadow-xs"
            >
              <div className="h-40 w-full rounded-xl bg-border-soft/35" />
              <div className="h-5 w-3/4 rounded-lg bg-border-soft/55" />
              <div className="space-y-2">
                <div className="h-3.5 w-full rounded bg-border-soft/35" />
                <div className="h-3.5 w-5/6 rounded bg-border-soft/35" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function ResultsPageSkeleton() {
  return (
    <div className="min-h-screen bg-surface-tint dark:bg-surface-dark pt-6 pb-10 animate-pulse" aria-busy="true">
      <div className="site-container max-w-5xl space-y-6">
        <div className="rounded-2xl bg-surface-card border border-border-soft/50 p-6 space-y-5 shadow-xs">
          <div className="h-7 w-56 mx-auto rounded-xl bg-border-soft/60" />
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="h-11 rounded-xl bg-border-soft/40" />
            <div className="h-11 rounded-xl bg-border-soft/40" />
            <div className="h-11 rounded-xl bg-accent/30" />
          </div>
        </div>

        <div className="rounded-2xl bg-surface-card border border-border-soft/40 p-6 sm:p-8 space-y-4 shadow-xs">
          <div className="h-6 w-48 rounded-lg bg-border-soft/50" />
          <div className="space-y-3">
            {[1, 2, 3, 4, 5].map((row) => (
              <div key={row} className="h-10 w-full rounded-lg bg-border-soft/30" />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export function DashboardPageSkeleton({
  statCards = 4,
  rows = 6,
  showFilters = true,
}) {
  return (
    <div className="space-y-6 animate-pulse" aria-busy="true" aria-label="Loading dashboard">
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-border-soft/40 pb-4">
        <div className="space-y-2">
          <div className="h-7 w-56 rounded-xl bg-border-soft/60" />
          <div className="h-3.5 w-80 max-w-full rounded-lg bg-border-soft/40" />
        </div>
        <div className="h-10 w-40 rounded-xl bg-border-soft/50" />
      </div>

      {/* KPI Stat Cards */}
      {statCards > 0 && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {Array.from({ length: statCards }).map((_, i) => (
            <div
              key={i}
              className="rounded-2xl bg-surface-card border border-border-soft/40 p-4 sm:p-5 space-y-3 shadow-xs"
            >
              <div className="flex items-center justify-between">
                <div className="h-3.5 w-24 rounded bg-border-soft/45" />
                <div className="h-8 w-8 rounded-lg bg-border-soft/35" />
              </div>
              <div className="h-7 w-20 rounded-lg bg-border-soft/65" />
            </div>
          ))}
        </div>
      )}

      {/* Filter Bar */}
      {showFilters && (
        <div className="rounded-2xl bg-surface-card border border-border-soft/40 p-4 flex flex-wrap gap-3">
          <div className="h-10 flex-1 min-w-[200px] rounded-xl bg-border-soft/35" />
          <div className="h-10 w-36 rounded-xl bg-border-soft/35" />
          <div className="h-10 w-36 rounded-xl bg-border-soft/35" />
        </div>
      )}

      {/* Data Table Skeleton */}
      <div className="rounded-2xl bg-surface-card border border-border-soft/40 overflow-hidden shadow-xs">
        <div className="h-12 bg-border-soft/25 border-b border-border-soft/30 px-4 flex items-center gap-4">
          <div className="h-4 w-28 rounded bg-border-soft/50" />
          <div className="h-4 w-36 rounded bg-border-soft/40 hidden sm:block" />
          <div className="h-4 w-24 rounded bg-border-soft/40 ml-auto" />
        </div>
        <div className="divide-y divide-border-soft/25 p-4 space-y-3">
          {Array.from({ length: rows }).map((_, i) => (
            <div key={i} className="pt-3 first:pt-0 flex items-center justify-between gap-4">
              <div className="h-4 w-1/4 rounded bg-border-soft/45" />
              <div className="h-4 w-1/3 rounded bg-border-soft/35 hidden sm:block" />
              <div className="h-6 w-20 rounded-full bg-border-soft/45" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function FormEditorSkeleton() {
  return (
    <div className="space-y-6 animate-pulse max-w-5xl mx-auto" aria-busy="true">
      <div className="flex items-center justify-between border-b border-border-soft/40 pb-4">
        <div className="space-y-2">
          <div className="h-7 w-64 rounded-xl bg-border-soft/60" />
          <div className="h-3.5 w-48 rounded-lg bg-border-soft/40" />
        </div>
        <div className="h-9 w-36 rounded-xl bg-border-soft/50" />
      </div>

      <div className="rounded-2xl bg-surface-card border border-border-soft/40 p-6 space-y-6 shadow-xs">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {[1, 2, 3, 4, 5, 6, 7, 8].map((field) => (
            <div key={field} className="space-y-2">
              <div className="h-3.5 w-28 rounded bg-border-soft/45" />
              <div className="h-11 w-full rounded-xl bg-border-soft/30" />
            </div>
          ))}
        </div>
        <div className="flex justify-end gap-3 pt-4 border-t border-border-soft/30">
          <div className="h-10 w-28 rounded-xl bg-border-soft/40" />
          <div className="h-10 w-36 rounded-xl bg-accent/35" />
        </div>
      </div>
    </div>
  );
}

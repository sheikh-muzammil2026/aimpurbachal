export default function PublicLoading() {
  return (
    <div
      className="page-wrapper"
      role="status"
      aria-live="polite"
      aria-label="পৃষ্ঠা লোড হচ্ছে"
    >
      <div className="site-container space-y-8">
        {/* Section Title Banner Skeleton */}
        <div className="skeleton-surface rounded-2xl p-6 sm:p-8 space-y-3 shadow-xs">
          <div className="h-5 w-32 rounded-full skeleton-shimmer" />
          <div className="h-8 sm:h-10 w-3/4 sm:w-1/2 rounded-xl skeleton-shimmer" />
          <div className="h-4 w-full sm:w-2/3 rounded-lg skeleton-shimmer" />
        </div>

        {/* Responsive Content Cards Skeleton */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[0, 1, 2, 3, 4, 5].map((idx) => (
            <div
              key={idx}
              className="skeleton-surface rounded-2xl p-5 space-y-4 shadow-xs"
            >
              <div className="h-40 w-full rounded-xl skeleton-shimmer" />
              <div className="space-y-2">
                <div className="h-5 w-3/4 rounded-lg skeleton-shimmer" />
                <div className="h-3.5 w-full rounded-md skeleton-shimmer" />
                <div className="h-3.5 w-5/6 rounded-md skeleton-shimmer" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

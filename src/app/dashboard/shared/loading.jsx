import { DashboardPageSkeleton } from "@/components/shared/RouteSkeletons";

export default function SharedDashboardLoading() {
  return <DashboardPageSkeleton statCards={0} rows={7} showFilters />;
}

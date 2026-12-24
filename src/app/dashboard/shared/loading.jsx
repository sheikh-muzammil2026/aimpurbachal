import { DashboardPageSkeleton } from "@/components/common/RouteSkeletons";

export default function SharedDashboardLoading() {
  return <DashboardPageSkeleton statCards={0} rows={7} showFilters />;
}

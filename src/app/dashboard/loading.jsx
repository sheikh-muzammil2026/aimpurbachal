import { DashboardPageSkeleton } from "@/components/common/RouteSkeletons";

export default function DashboardLoading() {
  return <DashboardPageSkeleton statCards={4} rows={6} showFilters />;
}

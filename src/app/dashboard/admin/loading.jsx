import { DashboardPageSkeleton } from "@/components/common/RouteSkeletons";

export default function AdminDashboardLoading() {
  return <DashboardPageSkeleton statCards={4} rows={7} showFilters />;
}

import { DashboardPageSkeleton } from "@/components/shared/RouteSkeletons";

export default function AdminDashboardLoading() {
  return <DashboardPageSkeleton statCards={4} rows={7} showFilters />;
}

import { DashboardPageSkeleton } from "@/components/common/RouteSkeletons";

export default function ParentDashboardLoading() {
  return <DashboardPageSkeleton statCards={3} rows={5} showFilters={false} />;
}

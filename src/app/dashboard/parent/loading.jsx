import { DashboardPageSkeleton } from "@/components/shared/RouteSkeletons";

export default function ParentDashboardLoading() {
  return <DashboardPageSkeleton statCards={3} rows={5} showFilters={false} />;
}

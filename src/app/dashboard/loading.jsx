import { DashboardPageSkeleton } from "@/components/shared/RouteSkeletons";

export default function DashboardLoading() {
  return <DashboardPageSkeleton statCards={4} rows={6} showFilters />;
}

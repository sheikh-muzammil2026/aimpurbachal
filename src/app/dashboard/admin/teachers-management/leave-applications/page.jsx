import AdminLeaveApplicationsClient from "@/components/dashboard/admin/teachers/AdminLeaveApplicationsClient";
import { expressGet, getServerAuthUser } from "@/lib/expressApi";

export const dynamic = "force-dynamic";

export default async function AdminLeaveApplicationsPage() {
  const user = await getServerAuthUser();
  const initialData = await expressGet("/api/admin/leave-applications", {
    user,
    cache: "no-store",
    fallback: null,
  });

  return <AdminLeaveApplicationsClient initialData={initialData} />;
}

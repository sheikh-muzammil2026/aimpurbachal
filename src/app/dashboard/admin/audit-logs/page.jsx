import { redirect } from "next/navigation";
import ClientPage from "@/components/dashboard/admin/SuperAdminAuditLogsClient";
import { expressGet } from "@/lib/expressApi";
import { getLiveUserProfile } from "@/lib/serverData";

export const dynamic = "force-dynamic";

export default async function Page() {
  const user = await getLiveUserProfile();
  const role = String(user?.role || "").toLowerCase();
  const isSuperAdmin = role === "superadmin" || role === "super_admin";

  if (!isSuperAdmin) {
    redirect("/dashboard/unauthorized");
  }

  const initialLogs = await expressGet("/api/superadmin/audit-logs", {
    params: { page: 1, limit: 25 },
    user,
    cache: "no-store",
    fallback: null,
  });

  return <ClientPage initialData={initialLogs} />;
}

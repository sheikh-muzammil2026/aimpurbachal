import ClientPage from "@/components/dashboard/admin/staff/AdminStaffManagementClient";
import { expressGet, getServerAuthUser } from "@/lib/expressApi";

export const dynamic = "force-dynamic";
export default async function Page({ searchParams }) {
  const resolvedSearchParams = (await searchParams) || {};
  const user = await getServerAuthUser();
  const [staffs, attendance] = await Promise.all([
    expressGet("/api/admin/staff", { params: { "search": resolvedSearchParams["search"], "page": resolvedSearchParams["page"], "limit": resolvedSearchParams["limit"] }, user, cache: "no-store", fallback: null }),
    expressGet("/api/admin/staff-attendance", { user, cache: "no-store", fallback: null }),
  ]);

  return (
    <ClientPage
      initialData={{ staffs, attendance }}
      initialUser={user}
      initialSearchParams={resolvedSearchParams}
    />
  );
}

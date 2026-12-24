import ClientPage from "@/components/dashboard/admin/staff/AdminStaffAttendanceClient";
import { expressGet, getServerAuthUser } from "@/lib/expressApi";

export const dynamic = "force-dynamic";
export default async function Page({ searchParams }) {
  const resolvedSearchParams = (await searchParams) || {};
  const user = await getServerAuthUser();
  const [attendance, staffs] = await Promise.all([
    expressGet("/api/admin/staff-attendance", { params: { "date": resolvedSearchParams["date"], "month": resolvedSearchParams["month"] }, user, cache: "no-store", fallback: null }),
    expressGet("/api/admin/staff", { user, cache: "no-store", fallback: null }),
  ]);

  return (
    <ClientPage
      initialData={{ attendance, staffs }}
      initialUser={user}
      initialSearchParams={resolvedSearchParams}
    />
  );
}

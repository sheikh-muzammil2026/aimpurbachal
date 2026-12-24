import ClientPage from "@/components/dashboard/staff/StaffAttendanceClient";
import { expressGet, getServerAuthUser } from "@/lib/expressApi";

export const dynamic = "force-dynamic";
export default async function Page({ searchParams }) {
  const resolvedSearchParams = (await searchParams) || {};
  const user = await getServerAuthUser();
  const [today, history] = await Promise.all([
    expressGet("/api/staff/attendance/today", { params: { email: user?.email }, user, cache: "no-store", fallback: null }),
    expressGet("/api/staff/attendance/history", { params: { "limit": 30, email: user?.email }, user, cache: "no-store", fallback: null }),
  ]);

  return (
    <ClientPage
      initialData={{ today, history }}
      initialUser={user}
      initialSearchParams={resolvedSearchParams}
    />
  );
}

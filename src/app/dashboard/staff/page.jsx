import StaffDashboardClient from "@/components/dashboard/staff/StaffDashboardClient";
import { expressGet, getServerAuthUser } from "@/lib/expressApi";

export const dynamic = "force-dynamic";
export default async function Page({ searchParams }) {
  const resolvedSearchParams = (await searchParams) || {};
  const user = await getServerAuthUser();
  const [staff] = await Promise.all([
    expressGet("/api/staff/me", {
      params: { email: user?.email },
      user,
      cache: "no-store",
      fallback: null,
    }),
  ]);

  return (
    <StaffDashboardClient
      initialData={{ staff }}
      initialUser={user}
      initialSearchParams={resolvedSearchParams}
    />
  );
}

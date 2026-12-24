import ClientPage from "@/components/dashboard/staff/StaffNoticesClient";
import { expressGet, getServerAuthUser } from "@/lib/expressApi";

export const dynamic = "force-dynamic";
export default async function Page({ searchParams }) {
  const resolvedSearchParams = (await searchParams) || {};
  const user = await getServerAuthUser();
  const [notices] = await Promise.all([
    expressGet("/api/notices", { params: { "status": "active", "limit": 100 }, user, cache: "no-store", fallback: null }),
  ]);

  return (
    <ClientPage
      initialData={{ notices }}
      initialUser={user}
      initialSearchParams={resolvedSearchParams}
    />
  );
}

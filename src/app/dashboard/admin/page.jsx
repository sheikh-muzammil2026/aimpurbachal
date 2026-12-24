import ClientPage from "@/components/dashboard/admin/AdminOverviewClient";
import { expressGet, getServerAuthUser } from "@/lib/expressApi";

export const dynamic = "force-dynamic";
export default async function Page({ searchParams }) {
  const resolvedSearchParams = (await searchParams) || {};
  const user = await getServerAuthUser();
  const [summary] = await Promise.all([
    expressGet("/api/admin/dashboard-summary", { user, cache: "no-store", fallback: null }),
  ]);

  return (
    <ClientPage
      initialData={{ summary }}
      initialUser={user}
      initialSearchParams={resolvedSearchParams}
    />
  );
}

import ClientPage from "@/components/dashboard/admin/AdministrationClient";
import { expressGet, getServerAuthUser } from "@/lib/expressApi";

export const dynamic = "force-dynamic";
export default async function Page({ searchParams }) {
  const resolvedSearchParams = (await searchParams) || {};
  const user = await getServerAuthUser();
  const [users] = await Promise.all([
    expressGet("/api/admin/users", { params: { "search": resolvedSearchParams["search"], "role": resolvedSearchParams["role"], "page": resolvedSearchParams["page"], "limit": resolvedSearchParams["limit"] }, user, cache: "no-store", fallback: null }),
  ]);

  return (
    <ClientPage
      initialData={{ users }}
      initialUser={user}
      initialSearchParams={resolvedSearchParams}
    />
  );
}

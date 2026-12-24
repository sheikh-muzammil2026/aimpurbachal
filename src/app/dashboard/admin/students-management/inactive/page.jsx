import ClientPage from "@/components/dashboard/admin/students/AdminInactiveStudentsClient";
import { expressGet, getServerAuthUser } from "@/lib/expressApi";

export const dynamic = "force-dynamic";
export default async function Page({ searchParams }) {
  const resolvedSearchParams = (await searchParams) || {};
  const user = await getServerAuthUser();
  const [students] = await Promise.all([
    expressGet("/api/students", { params: { "activity": "inactive", "limit": 100, "search": resolvedSearchParams["search"], "page": resolvedSearchParams["page"] }, user, cache: "no-store", fallback: null }),
  ]);

  return (
    <ClientPage
      initialData={{ students }}
      initialUser={user}
      initialSearchParams={resolvedSearchParams}
    />
  );
}

import ClientPage from "@/components/dashboard/admin/students/AdminParentsDirectoryClient";
import { expressGet, getServerAuthUser } from "@/lib/expressApi";

export const dynamic = "force-dynamic";
export default async function Page({ searchParams }) {
  const resolvedSearchParams = (await searchParams) || {};
  const user = await getServerAuthUser();
  const [parents, students] = await Promise.all([
    expressGet("/api/students/parents-directory", { params: { "limit": 100, "class": resolvedSearchParams["class"], "division": resolvedSearchParams["division"], "search": resolvedSearchParams["search"], "sessionYear": resolvedSearchParams["sessionYear"], "page": resolvedSearchParams["page"] }, user, cache: "no-store", fallback: null }),
    expressGet("/api/students", { params: { "status": "Approved", "activity": "active", "limit": 1000, "class": resolvedSearchParams["class"], "division": resolvedSearchParams["division"], "search": resolvedSearchParams["search"], "sessionYear": resolvedSearchParams["sessionYear"] }, user, cache: "no-store", fallback: null }),
  ]);

  return (
    <ClientPage
      initialData={{ parents, students }}
      initialUser={user}
      initialSearchParams={resolvedSearchParams}
    />
  );
}

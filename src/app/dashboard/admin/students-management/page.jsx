import ClientPage from "@/components/dashboard/admin/students/AdminStudentsManagementClient";
import { expressGet, getServerAuthUser } from "@/lib/expressApi";

export const dynamic = "force-dynamic";
export default async function Page({ searchParams }) {
  const resolvedSearchParams = (await searchParams) || {};
  const user = await getServerAuthUser();
  const [students] = await Promise.all([
    expressGet("/api/students", { params: { "status": "Approved", "activity": "active", "limit": 20, "page": resolvedSearchParams["page"], "limit": resolvedSearchParams["limit"], "class": resolvedSearchParams["class"], "division": resolvedSearchParams["division"], "academyType": resolvedSearchParams["academyType"], "type": resolvedSearchParams["type"], "feeCategory": resolvedSearchParams["feeCategory"], "search": resolvedSearchParams["search"], "sessionYear": resolvedSearchParams["sessionYear"] }, user, cache: "no-store", fallback: null }),
  ]);

  return (
    <ClientPage
      initialData={{ students }}
      initialUser={user}
      initialSearchParams={resolvedSearchParams}
    />
  );
}

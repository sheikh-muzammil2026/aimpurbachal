import ClientPage from "@/components/dashboard/admin/students/AdminStudentCertificatesClient";
import { expressGet, getServerAuthUser } from "@/lib/expressApi";

export const dynamic = "force-dynamic";
export default async function Page({ searchParams }) {
  const resolvedSearchParams = (await searchParams) || {};
  const user = await getServerAuthUser();
  const [students] = await Promise.all([
    expressGet("/api/students", { params: { "status": "Approved", "activity": "active", "limit": 1000, "class": resolvedSearchParams["class"], "search": resolvedSearchParams["search"], "sessionYear": resolvedSearchParams["sessionYear"] }, user, cache: "no-store", fallback: null }),
  ]);

  return (
    <ClientPage
      initialData={{ students }}
      initialUser={user}
      initialSearchParams={resolvedSearchParams}
    />
  );
}

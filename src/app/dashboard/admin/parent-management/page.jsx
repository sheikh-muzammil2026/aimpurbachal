import ClientPage from "@/components/dashboard/admin/AdminParentManagementClient";
import { expressGet, getServerAuthUser } from "@/lib/expressApi";

export const dynamic = "force-dynamic";
export default async function Page({ searchParams }) {
  const resolvedSearchParams = (await searchParams) || {};
  const user = await getServerAuthUser();
  const [feedbacks] = await Promise.all([
    expressGet("/api/parent-feedback", { params: { "className": resolvedSearchParams["className"], "subject": resolvedSearchParams["subject"], "academicYear": resolvedSearchParams["academicYear"], "search": resolvedSearchParams["search"] }, user, cache: "no-store", fallback: null }),
  ]);

  return (
    <ClientPage
      initialData={{ feedbacks }}
      initialUser={user}
      initialSearchParams={resolvedSearchParams}
    />
  );
}

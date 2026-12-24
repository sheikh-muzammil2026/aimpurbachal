import ClientPage from "@/components/dashboard/admin/finance/FinanceCategoryManagementClient";
import { expressGet, getServerAuthUser } from "@/lib/expressApi";

export const dynamic = "force-dynamic";
export default async function Page({ searchParams }) {
  const resolvedSearchParams = (await searchParams) || {};
  const user = await getServerAuthUser();
  const [categories] = await Promise.all([
    expressGet("/api/finance/categories", { user, cache: "no-store", fallback: null }),
  ]);

  return (
    <ClientPage
      initialData={{ categories }}
      initialUser={user}
      initialSearchParams={resolvedSearchParams}
    />
  );
}

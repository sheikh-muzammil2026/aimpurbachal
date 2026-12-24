import ClientPage from "@/components/dashboard/admin/teachers/AdminTeacherIdCardClient";
import { expressGet, getServerAuthUser } from "@/lib/expressApi";

export const dynamic = "force-dynamic";
export default async function Page({ searchParams }) {
  const resolvedSearchParams = (await searchParams) || {};
  const user = await getServerAuthUser();
  const [teachers] = await Promise.all([
    expressGet("/api/admin/teachers", { params: { "search": resolvedSearchParams["search"] }, user, cache: "no-store", fallback: null }),
  ]);

  return (
    <ClientPage
      initialData={{ teachers }}
      initialUser={user}
      initialSearchParams={resolvedSearchParams}
    />
  );
}

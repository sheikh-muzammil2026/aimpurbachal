import ClientPage from "./ClientPage";
import { expressGet, getServerAuthUser } from "@/lib/expressApi";

export default async function Page({ searchParams }) {
  const resolvedSearchParams = (await searchParams) || {};
  const user = await getServerAuthUser();
  const [teachers] = await Promise.all([
    expressGet("/api/admin/teachers", {
      params: { search: resolvedSearchParams["search"] },
      user,
      revalidate: 120,
      tags: ["teachers"],
      fallback: null,
    }),
  ]);

  return (
    <ClientPage
      initialData={{ teachers }}
      initialUser={user}
      initialSearchParams={resolvedSearchParams}
    />
  );
}

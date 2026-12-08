import ClientPage from "./ClientPage";
import { expressGet, getServerAuthUser } from "@/lib/expressApi";

export default async function Page({ searchParams }) {
  const resolvedSearchParams = (await searchParams) || {};
  const user = await getServerAuthUser();
  const [summary] = await Promise.all([
    expressGet("/api/admin/dashboard-summary", {
      user,
      revalidate: 30,
      tags: ["admin-summary"],
      fallback: null,
    }),
  ]);

  return (
    <ClientPage
      initialData={{ summary }}
      initialUser={user}
      initialSearchParams={resolvedSearchParams}
    />
  );
}

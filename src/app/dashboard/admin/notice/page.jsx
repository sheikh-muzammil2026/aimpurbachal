import ClientPage from "./ClientPage";
import { expressGet, getServerAuthUser } from "@/lib/expressApi";

export default async function Page({ searchParams }) {
  const resolvedSearchParams = (await searchParams) || {};
  const user = await getServerAuthUser();
  const [notices] = await Promise.all([
    expressGet("/api/notices", {
      params: { limit: 100 },
      user,
      revalidate: 60,
      tags: ["notices"],
      fallback: null,
    }),
  ]);

  return (
    <ClientPage
      initialData={{ notices }}
      initialUser={user}
      initialSearchParams={resolvedSearchParams}
    />
  );
}

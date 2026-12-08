import ClientPage from "./ClientPage";
import { expressGet, getServerAuthUser } from "@/lib/expressApi";

export default async function Page({ searchParams }) {
  const resolvedSearchParams = (await searchParams) || {};
  const user = await getServerAuthUser();
  const [categories] = await Promise.all([
    expressGet("/api/finance/categories", {
      user,
      revalidate: 300,
      tags: ["finance-categories"],
      fallback: null,
    }),
  ]);

  return (
    <ClientPage
      initialData={{ categories }}
      initialUser={user}
      initialSearchParams={resolvedSearchParams}
    />
  );
}

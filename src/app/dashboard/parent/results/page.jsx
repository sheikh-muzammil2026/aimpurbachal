import ClientPage from "./ClientPage";
import { expressGet, getServerAuthUser } from "@/lib/expressApi";

export const dynamic = "force-dynamic";
export default async function Page({ searchParams }) {
  const resolvedSearchParams = (await searchParams) || {};
  const user = await getServerAuthUser();
  const [children] = await Promise.all([
    expressGet("/api/parent/children", { user, cache: "no-store", fallback: null }),
  ]);

  return (
    <ClientPage
      initialData={{ children }}
      initialUser={user}
      initialSearchParams={resolvedSearchParams}
    />
  );
}

import ClientPage from "./ClientPage";
import { getServerAuthUser } from "@/lib/expressApi";

export const dynamic = "force-dynamic";
export default async function Page({ searchParams }) {
  const resolvedSearchParams = (await searchParams) || {};
  const user = await getServerAuthUser();

  return (
    <ClientPage
      initialUser={user}
      initialSearchParams={resolvedSearchParams}
    />
  );
}

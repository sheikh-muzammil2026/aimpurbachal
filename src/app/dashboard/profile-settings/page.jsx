import ClientPage from "./ClientPage";
import { expressGet, getServerAuthUser } from "@/lib/expressApi";

export const dynamic = "force-dynamic";
export default async function Page({ searchParams }) {
  const resolvedSearchParams = (await searchParams) || {};
  const user = await getServerAuthUser();
  const liveUserRes = user?.email ? await expressGet("/api/user/me", { params: { email: user.email }, user, cache: "no-store", fallback: null }) : null;

  return (
    <ClientPage
      initialData={{ liveUser: liveUserRes?.user || user }}
      initialUser={user}
      initialSearchParams={resolvedSearchParams}
    />
  );
}

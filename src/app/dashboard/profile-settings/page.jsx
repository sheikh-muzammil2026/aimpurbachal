import ClientPage from "./ClientPage";
import { getServerLiveUser } from "@/lib/expressApi";

export default async function Page({ searchParams }) {
  const resolvedSearchParams = (await searchParams) || {};
  const liveUser = await getServerLiveUser();

  return (
    <ClientPage
      initialData={{ liveUser }}
      initialUser={liveUser}
      initialSearchParams={resolvedSearchParams}
    />
  );
}

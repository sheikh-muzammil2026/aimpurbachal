import ClientPage from "./ClientPage";
import { expressGet, getServerLiveUser } from "@/lib/expressApi";

export default async function Page({ searchParams }) {
  const resolvedSearchParams = (await searchParams) || {};
  const liveUser = await getServerLiveUser();
  const teacherProfileRes = liveUser?.email
    ? await expressGet(`/api/teacher/profile/${encodeURIComponent(liveUser.email)}`, {
        user: liveUser,
        revalidate: 60,
        tags: ["teachers", "user-profile"],
        fallback: null,
      })
    : null;

  return (
    <ClientPage
      initialData={{
        liveUser,
        teacherProfile: teacherProfileRes?.data || teacherProfileRes,
      }}
      initialUser={liveUser}
      initialSearchParams={resolvedSearchParams}
    />
  );
}

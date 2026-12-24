import ClientPage from "@/components/dashboard/teacher/TeacherDashboardClient";
import { expressGet, getServerAuthUser } from "@/lib/expressApi";

export const dynamic = "force-dynamic";
export default async function Page({ searchParams }) {
  const resolvedSearchParams = (await searchParams) || {};
  const user = await getServerAuthUser();
  const [liveUserRes, teacherProfileRes] = user?.email
    ? await Promise.all([
        expressGet("/api/user/me", { params: { email: user.email }, user, cache: "no-store", fallback: null }),
        expressGet(`/api/teacher/profile/${encodeURIComponent(user.email)}`, { user, cache: "no-store", fallback: null }),
      ])
    : [null, null];

  return (
    <ClientPage
      initialData={{ liveUser: liveUserRes?.user || user, teacherProfile: teacherProfileRes?.data || teacherProfileRes }}
      initialUser={user}
      initialSearchParams={resolvedSearchParams}
    />
  );
}

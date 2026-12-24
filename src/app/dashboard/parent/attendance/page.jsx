import ClientPage from "@/components/dashboard/student/PortalAttendanceClient";
import { expressGet } from "@/lib/expressApi";
import { getLiveUserProfile } from "@/lib/serverData";

export const dynamic = "force-dynamic";

export default async function Page({ searchParams }) {
  const resolvedSearchParams = (await searchParams) || {};
  const user = await getLiveUserProfile();

  const attendance = await expressGet("/api/portal/attendance", {
    params: {
      studentId: resolvedSearchParams?.studentId || undefined,
      month: resolvedSearchParams?.month || undefined,
    },
    user,
    cache: "no-store",
    fallback: null,
  });

  return (
    <ClientPage
      initialData={{ attendance }}
      initialUser={user}
      initialSearchParams={resolvedSearchParams}
    />
  );
}

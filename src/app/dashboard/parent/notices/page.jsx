import ClientPage from "@/components/dashboard/student/PortalNoticesClient";
import { expressGet } from "@/lib/expressApi";
import { getLiveUserProfile } from "@/lib/serverData";

export const dynamic = "force-dynamic";

export default async function Page({ searchParams }) {
  const resolvedSearchParams = (await searchParams) || {};
  const user = await getLiveUserProfile();

  const noticeResponse = await expressGet("/api/portal/notices", {
    params: {
      studentId: resolvedSearchParams?.studentId || undefined,
      audience: resolvedSearchParams?.audience || "all",
    },
    user,
    cache: "no-store",
    fallback: null,
  });

  return (
    <ClientPage
      initialData={{ noticeResponse }}
      initialUser={user}
      initialSearchParams={resolvedSearchParams}
    />
  );
}

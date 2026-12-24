import ClientPage from "@/components/dashboard/student/PortalDashboardClient";
import { expressGet } from "@/lib/expressApi";
import { getLiveUserProfile } from "@/lib/serverData";

export const dynamic = "force-dynamic";

export default async function Page({ searchParams }) {
  const resolvedSearchParams = (await searchParams) || {};
  const user = await getLiveUserProfile();

  const overview = await expressGet("/api/portal/me", {
    params: { studentId: resolvedSearchParams?.studentId || undefined },
    user,
    cache: "no-store",
    fallback: null,
  });

  return (
    <ClientPage
      initialData={{ overview }}
      initialUser={user}
      initialSearchParams={resolvedSearchParams}
    />
  );
}

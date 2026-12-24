import ClientPage from "@/components/dashboard/student/PortalAdmitCardClient";
import { expressGet } from "@/lib/expressApi";
import { getLiveUserProfile } from "@/lib/serverData";

export const dynamic = "force-dynamic";

export default async function Page({ searchParams }) {
  const resolvedSearchParams = (await searchParams) || {};
  const user = await getLiveUserProfile();

  const admitCardResponse = await expressGet("/api/portal/admit-card", {
    params: {
      studentId: resolvedSearchParams?.studentId || undefined,
      examName: resolvedSearchParams?.examName || undefined,
    },
    user,
    cache: "no-store",
    fallback: null,
  });

  return (
    <ClientPage
      initialData={{ admitCardResponse }}
      initialUser={user}
      initialSearchParams={resolvedSearchParams}
    />
  );
}

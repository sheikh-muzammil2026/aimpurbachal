import ClientPage from "@/components/dashboard/student/PortalProfileClient";
import { expressGet } from "@/lib/expressApi";
import { getLiveUserProfile } from "@/lib/serverData";

export const dynamic = "force-dynamic";

export default async function Page({ searchParams }) {
  const resolvedSearchParams = (await searchParams) || {};
  const user = await getLiveUserProfile();

  const profileResponse = await expressGet("/api/portal/profile", {
    params: { studentId: resolvedSearchParams?.studentId || undefined },
    user,
    cache: "no-store",
    fallback: null,
  });

  return (
    <ClientPage
      initialData={{ profileResponse }}
      initialUser={user}
      initialSearchParams={resolvedSearchParams}
    />
  );
}

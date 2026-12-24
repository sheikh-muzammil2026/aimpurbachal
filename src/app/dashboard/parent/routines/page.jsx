import ClientPage from "@/components/dashboard/student/PortalRoutinesClient";
import { expressGet } from "@/lib/expressApi";
import { getLiveUserProfile } from "@/lib/serverData";

export const dynamic = "force-dynamic";

export default async function Page({ searchParams }) {
  const resolvedSearchParams = (await searchParams) || {};
  const user = await getLiveUserProfile();

  const routineResponse = await expressGet("/api/portal/exam-routine", {
    params: { studentId: resolvedSearchParams?.studentId || undefined },
    user,
    cache: "no-store",
    fallback: null,
  });

  return (
    <ClientPage
      initialData={{ routineResponse }}
      initialUser={user}
      initialSearchParams={resolvedSearchParams}
    />
  );
}

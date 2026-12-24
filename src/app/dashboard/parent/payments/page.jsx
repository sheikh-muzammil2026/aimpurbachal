import ClientPage from "@/components/dashboard/student/PortalPaymentsClient";
import { expressGet } from "@/lib/expressApi";
import { getLiveUserProfile } from "@/lib/serverData";

export const dynamic = "force-dynamic";

export default async function Page({ searchParams }) {
  const resolvedSearchParams = (await searchParams) || {};
  const user = await getLiveUserProfile();

  const finance = await expressGet("/api/portal/finance", {
    params: { studentId: resolvedSearchParams?.studentId || undefined },
    user,
    cache: "no-store",
    fallback: null,
  });

  return (
    <ClientPage
      initialData={{ finance }}
      initialUser={user}
      initialSearchParams={resolvedSearchParams}
    />
  );
}

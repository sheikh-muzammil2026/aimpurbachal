import ClientPage from "@/components/dashboard/student/PortalResultsClient";
import { expressGet } from "@/lib/expressApi";
import { getLiveUserProfile } from "@/lib/serverData";
import siteConfig from "@/config/siteConfig";

export const dynamic = "force-dynamic";

export default async function Page({ searchParams }) {
  const resolvedSearchParams = (await searchParams) || {};
  const user = await getLiveUserProfile();

  const initialYear =
    resolvedSearchParams?.year || siteConfig.academicSession.currentBn;
  const initialExam = resolvedSearchParams?.examType || "term1";
  const initialTab = resolvedSearchParams?.tab || "term";

  const resultResponse = await expressGet("/api/portal/results", {
    params: {
      studentId: resolvedSearchParams?.studentId || undefined,
      year: initialYear,
      examType: initialExam,
      tab: initialTab,
    },
    user,
    cache: "no-store",
    fallback: null,
  });

  return (
    <ClientPage
      initialData={{ resultResponse }}
      initialUser={user}
      initialSearchParams={{
        ...resolvedSearchParams,
        year: initialYear,
        examType: initialExam,
        tab: initialTab,
      }}
    />
  );
}

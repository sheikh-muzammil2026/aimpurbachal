import ClientPage from "@/components/dashboard/shared/academics/SeatPlanSummaryClient";
import { expressGet, getServerAuthUser } from "@/lib/expressApi";

export const dynamic = "force-dynamic";
export default async function Page({ searchParams }) {
  const resolvedSearchParams = (await searchParams) || {};
  const user = await getServerAuthUser();
  const [summary] = await Promise.all([
    expressGet("/api/seat-plans/summary", { params: { "year": resolvedSearchParams["year"], "sessionYear": resolvedSearchParams["sessionYear"] }, user, cache: "no-store", fallback: null }),
  ]);

  return (
    <ClientPage
      initialData={{ summary }}
      initialUser={user}
      initialSearchParams={resolvedSearchParams}
    />
  );
}

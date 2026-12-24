import ClientPage from "@/components/dashboard/shared/academics/SeatPlanStickersClient";
import { expressGet, getServerAuthUser } from "@/lib/expressApi";

export const dynamic = "force-dynamic";
export default async function Page({ searchParams }) {
  const resolvedSearchParams = (await searchParams) || {};
  const user = await getServerAuthUser();
  const [exams, hallMap, students] = await Promise.all([
    expressGet("/api/admit-cards/exams", { user, cache: "no-store", fallback: null }),
    expressGet("/api/seat-plan/hall-map", { params: { "hallNo": resolvedSearchParams["hallNo"], "year": resolvedSearchParams["year"] }, user, cache: "no-store", fallback: null }),
    expressGet("/api/students", { params: { "status": "Approved", "activity": "active", "limit": 1000 }, user, cache: "no-store", fallback: null }),
  ]);

  return (
    <ClientPage
      initialData={{ exams, hallMap, students }}
      initialUser={user}
      initialSearchParams={resolvedSearchParams}
    />
  );
}

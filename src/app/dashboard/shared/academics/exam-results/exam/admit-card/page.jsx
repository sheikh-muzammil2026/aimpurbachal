import ClientPage from "@/components/dashboard/shared/academics/ExamAdmitCardClient";
import { expressGet, getServerAuthUser } from "@/lib/expressApi";

export const dynamic = "force-dynamic";
export default async function Page({ searchParams }) {
  const resolvedSearchParams = (await searchParams) || {};
  const user = await getServerAuthUser();
  const [exams, students] = await Promise.all([
    expressGet("/api/admit-cards/exams", { user, cache: "no-store", fallback: null }),
    expressGet("/api/students", { params: { "status": "Approved", "activity": "active", "limit": 1000, "class": resolvedSearchParams["class"], "sessionYear": resolvedSearchParams["sessionYear"] }, user, cache: "no-store", fallback: null }),
  ]);

  return (
    <ClientPage
      initialData={{ exams, students }}
      initialUser={user}
      initialSearchParams={resolvedSearchParams}
    />
  );
}

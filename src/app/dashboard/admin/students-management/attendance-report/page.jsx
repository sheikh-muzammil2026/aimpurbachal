import ClientPage from "@/components/dashboard/admin/students/AdminStudentAttendanceReportClient";
import { expressGet, getServerAuthUser } from "@/lib/expressApi";

export const dynamic = "force-dynamic";
export default async function Page({ searchParams }) {
  const resolvedSearchParams = (await searchParams) || {};
  const user = await getServerAuthUser();
  const [students, report] = await Promise.all([
    expressGet("/api/students", { params: { "status": "Approved", "activity": "active", "limit": 1000, "class": resolvedSearchParams["class"], "sessionYear": resolvedSearchParams["sessionYear"] }, user, cache: "no-store", fallback: null }),
    expressGet("/api/students-attendance/report", { params: { "class": resolvedSearchParams["class"], "sessionYear": resolvedSearchParams["sessionYear"], "startDate": resolvedSearchParams["startDate"], "endDate": resolvedSearchParams["endDate"] }, user, cache: "no-store", fallback: null }),
  ]);

  return (
    <ClientPage
      initialData={{ students, report }}
      initialUser={user}
      initialSearchParams={resolvedSearchParams}
    />
  );
}

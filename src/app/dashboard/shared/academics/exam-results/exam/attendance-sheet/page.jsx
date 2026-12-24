import ClientPage from "@/components/dashboard/shared/academics/ExamAttendanceSheetClient";
import { expressGet, getServerAuthUser } from "@/lib/expressApi";

export const dynamic = "force-dynamic";
export default async function Page({ searchParams }) {
  const resolvedSearchParams = (await searchParams) || {};
  const user = await getServerAuthUser();
  const [exams, syllabus] = await Promise.all([
    expressGet("/api/exams/list", { user, cache: "no-store", fallback: null }),
    expressGet("/api/syllabus", { user, cache: "no-store", fallback: null }),
  ]);

  return (
    <ClientPage
      initialData={{ exams, syllabus }}
      initialUser={user}
      initialSearchParams={resolvedSearchParams}
    />
  );
}

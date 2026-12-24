import ClientPage from "@/components/dashboard/shared/academics/ExamRoutineClient";
import { expressGet, getServerAuthUser } from "@/lib/expressApi";

export const dynamic = "force-dynamic";
export default async function Page({ searchParams }) {
  const resolvedSearchParams = (await searchParams) || {};
  const user = await getServerAuthUser();
  const [syllabus, exams] = await Promise.all([
    expressGet("/api/syllabus", { user, cache: "no-store", fallback: null }),
    expressGet("/api/admit-cards/exams", { user, cache: "no-store", fallback: null }),
  ]);

  return (
    <ClientPage
      initialData={{ syllabus, exams }}
      initialUser={user}
      initialSearchParams={resolvedSearchParams}
    />
  );
}

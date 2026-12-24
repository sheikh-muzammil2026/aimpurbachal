import ClientPage from "@/components/dashboard/shared/academics/ClassRoutineClient";
import { expressGet, getServerAuthUser } from "@/lib/expressApi";

export const dynamic = "force-dynamic";
export default async function Page({ searchParams }) {
  const resolvedSearchParams = (await searchParams) || {};
  const user = await getServerAuthUser();
  const [syllabus] = await Promise.all([
    expressGet("/api/syllabus", { user, cache: "no-store", fallback: null }),
  ]);

  return (
    <ClientPage
      initialData={{ syllabus }}
      initialUser={user}
      initialSearchParams={resolvedSearchParams}
    />
  );
}

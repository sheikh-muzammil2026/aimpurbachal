import ClientPage from "./ClientPage";
import { expressGet, getServerAuthUser } from "@/lib/expressApi";

export const dynamic = "force-dynamic";

export default async function Page({ searchParams }) {
  const resolvedSearchParams = (await searchParams) || {};
  const user = await getServerAuthUser();
  const selectedClass = resolvedSearchParams.class || "";

  // Parallelized: selectedClass comes from URL searchParams, no need to await syllabus first
  const [syllabus, classSummary] = await Promise.all([
    expressGet("/api/syllabus", { user, cache: "no-store", fallback: null }),
    selectedClass
      ? expressGet("/api/results/class-summary", {
          params: {
            class: selectedClass,
            year: resolvedSearchParams.year,
            examType: resolvedSearchParams.examType || "term1",
          },
          user,
          cache: "no-store",
          fallback: null,
        })
      : Promise.resolve(null),
  ]);

  return (
    <ClientPage
      initialData={{ syllabus, classSummary }}
      initialUser={user}
      initialSearchParams={resolvedSearchParams}
    />
  );
}

import ClientPage from "./ClientPage";
import { expressGet, getServerAuthUser } from "@/lib/expressApi";

export const dynamic = "force-dynamic";
export default async function Page({ searchParams }) {
  const resolvedSearchParams = (await searchParams) || {};
  const user = await getServerAuthUser();
  const [syllabus] = await Promise.all([
    expressGet("/api/syllabus", { user, cache: "no-store", fallback: null }),
  ]);
  const selectedClass = resolvedSearchParams.class || "";
  const classSummary = selectedClass ? await expressGet("/api/results/class-summary", { params: { class: selectedClass, year: resolvedSearchParams.year, examType: resolvedSearchParams.examType || "term1" }, user, cache: "no-store", fallback: null }) : null;

  return (
    <ClientPage
      initialData={{ syllabus, classSummary }}
      initialUser={user}
      initialSearchParams={resolvedSearchParams}
    />
  );
}

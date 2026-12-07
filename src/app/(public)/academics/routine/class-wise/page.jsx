import ClientPage from "./ClientPage";
import { getSiteMetadata } from "@/config/siteConfig";
import { expressGet } from "@/lib/expressApi";

export const metadata = getSiteMetadata({ title: "পরীক্ষার রুটিন | Exam Routine" });
export default async function Page({ searchParams }) {
  const resolvedSearchParams = (await searchParams) || {};
  const [exams] = await Promise.all([
    expressGet("/api/admit-cards/exams", { revalidate: 120, tags: ["exams","routines"], fallback: null }),
  ]);
  const defaultExamTitle = resolvedSearchParams.examTitle || exams?.data?.[0]?.examTitle || exams?.exams?.[0] || "";
  const routine = defaultExamTitle ? await expressGet("/api/admin/routine", { params: { examTitle: defaultExamTitle, division: resolvedSearchParams.division }, revalidate: 120, tags: ["routines"], fallback: null }) : null;

  return (
    <ClientPage
      initialData={{ exams, routine }}
      initialSearchParams={resolvedSearchParams}
    />
  );
}

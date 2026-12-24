import ClientPage from "@/components/public/academics/PublicClassRoutineClient";
import { getSiteMetadata } from "@/config/siteConfig";
import { getPublicExamRoutine, getPublicExams } from "@/lib/serverData";

export const metadata = getSiteMetadata({
  title: "পরীক্ষার রুটিন | Exam Routine",
});

export default async function Page({ searchParams }) {
  const resolvedSearchParams = (await searchParams) || {};
  const requestedExamTitle = resolvedSearchParams.examTitle || "";
  const requestedDivision = resolvedSearchParams.division || "all";

  let exams = null;
  let routine = null;

  if (requestedExamTitle) {
    // Both queries are independent when examTitle is in URL -> run in parallel
    [exams, routine] = await Promise.all([
      getPublicExams(),
      getPublicExamRoutine(requestedExamTitle, requestedDivision),
    ]);
  } else {
    exams = await getPublicExams();
    const firstExam = exams?.data?.[0];
    const defaultExamTitle =
      typeof firstExam === "string"
        ? firstExam
        : firstExam?.examTitle || exams?.exams?.[0] || "";
    routine = defaultExamTitle
      ? await getPublicExamRoutine(defaultExamTitle, requestedDivision)
      : null;
  }

  return (
    <ClientPage
      initialData={{ exams, routine }}
      initialSearchParams={resolvedSearchParams}
    />
  );
}

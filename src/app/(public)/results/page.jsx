import ResultSheetGenerator from "@/components/public/academics/IndividualResult";
import { getSiteMetadata } from "@/config/siteConfig";
import { getPublicStudentResult, getPublicSyllabus } from "@/lib/serverData";

export const metadata = getSiteMetadata({
  title: "ফলাফল | Results",
});

export default async function ResultsPage({ searchParams }) {
  const resolvedSearchParams = (await searchParams) || {};
  const studentId = resolvedSearchParams.studentId || "";
  const year = resolvedSearchParams.year || "";
  const examType = resolvedSearchParams.examType || "term1";

  const [syllabusRes, studentResultRes] = await Promise.all([
    getPublicSyllabus(),
    studentId
      ? getPublicStudentResult(studentId, { year, examType })
      : Promise.resolve(null),
  ]);

  return (
    <div className="exam-result-page min-h-screen bg-surface-tint dark:bg-surface-dark pt-3 sm:pt-4 pb-6 sm:pb-8 flex items-start justify-center transition-colors">
      <div className="w-full">
        <ResultSheetGenerator
          initialSyllabus={syllabusRes}
          initialResult={studentResultRes}
          initialQuery={{ studentId, year, examType }}
        />
      </div>
    </div>
  );
}

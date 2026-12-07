import ResultSheetGenerator from "@/components/public/academics/IndividualResult";
import { getSiteMetadata } from "@/config/siteConfig";
import { expressGet } from "@/lib/expressApi";

export const metadata = getSiteMetadata({
  title: "ফলাফল | Results",
});

export default async function ResultsPage({ searchParams }) {
  const resolvedSearchParams = (await searchParams) || {};
  const studentId = resolvedSearchParams.studentId || "";
  const year = resolvedSearchParams.year || "";
  const examType = resolvedSearchParams.examType || "term1";

  const [syllabusRes, studentResultRes] = await Promise.all([
    expressGet("/api/syllabus", {
      revalidate: 300,
      tags: ["syllabus"],
      fallback: { success: false, data: [], classSubjects: {} },
    }),
    studentId
      ? expressGet(`/api/results/student/${encodeURIComponent(studentId)}`, {
          params: { year, examType },
          cache: "no-store",
          fallback: null,
        })
      : Promise.resolve(null),
  ]);

  return (
    <div className="min-h-screen bg-surface-tint pt-3 sm:pt-4 pb-6 sm:pb-8 flex items-start justify-center">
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

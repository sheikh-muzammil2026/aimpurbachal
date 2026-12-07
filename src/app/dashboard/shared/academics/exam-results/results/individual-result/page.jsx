import ResultSheetGenerator from "@/components/public/academics/IndividualResult";
import { expressGet, getServerAuthUser } from "@/lib/expressApi";

export const dynamic = "force-dynamic";

export default async function DashboardIndividualResultPage({ searchParams }) {
  const resolvedSearchParams = (await searchParams) || {};
  const user = await getServerAuthUser();
  const studentId = resolvedSearchParams.studentId || "";
  const year = resolvedSearchParams.year || "";
  const examType = resolvedSearchParams.examType || "term1";

  const [syllabusRes, studentResultRes] = await Promise.all([
    expressGet("/api/syllabus", {
      user,
      cache: "no-store",
      fallback: { success: false, data: [], classSubjects: {} },
    }),
    studentId
      ? expressGet(`/api/results/student/${encodeURIComponent(studentId)}`, {
          params: { year, examType },
          user,
          cache: "no-store",
          fallback: null,
        })
      : Promise.resolve(null),
  ]);

  return (
    <div className="w-full dark:bg-surface-dark-elevated -mt-2 sm:-mt-3 pt-0 pb-2 flex items-start justify-center overflow-x-hidden">
      <div className="w-full">
        <ResultSheetGenerator
          initialSyllabus={syllabusRes}
          initialResult={studentResultRes}
          initialQuery={{ studentId, year, examType }}
          currentUser={user}
        />
      </div>
    </div>
  );
}

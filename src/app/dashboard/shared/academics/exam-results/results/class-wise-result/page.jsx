import ClientPage from "@/components/dashboard/shared/academics/ClassWiseResultClient";
import { expressGet } from "@/lib/expressApi";
import { getLiveUserProfile } from "@/lib/serverData";

export const dynamic = "force-dynamic";

export default async function Page({ searchParams }) {
  const resolvedSearchParams = (await searchParams) || {};
  const user = await getLiveUserProfile();
  const userRole = String(user?.role || "").toLowerCase();
  const isAdmin =
    userRole === "admin" ||
    userRole === "superadmin" ||
    userRole === "super_admin";

  const selectedClass = resolvedSearchParams.class || "";

  const [syllabus, myClassesRes] = await Promise.all([
    expressGet("/api/syllabus", { user, cache: "no-store", fallback: null }),
    !isAdmin
      ? expressGet("/api/teacher/my-classes", {
          params: { includeStudents: "false" },
          user,
          cache: "no-store",
          fallback: null,
        })
      : Promise.resolve(null),
  ]);

  const assignedClasses = Array.isArray(myClassesRes?.assignedClasses)
    ? myClassesRes.assignedClasses
    : [];

  const effectiveClass = isAdmin
    ? selectedClass
    : selectedClass &&
        assignedClasses.some((c) => c.className === selectedClass)
      ? selectedClass
      : assignedClasses[0]?.className || "";

  const classSummary = effectiveClass
    ? await expressGet("/api/results/class-summary", {
        params: {
          class: effectiveClass,
          year: resolvedSearchParams.year,
          examType: resolvedSearchParams.examType || "term1",
        },
        user,
        cache: "no-store",
        fallback: null,
      })
    : null;

  return (
    <ClientPage
      initialData={{ syllabus, classSummary, assignedClasses }}
      initialUser={user}
      initialSearchParams={resolvedSearchParams}
    />
  );
}

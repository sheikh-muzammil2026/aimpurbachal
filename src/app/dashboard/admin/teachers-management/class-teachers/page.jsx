import ClientPage from "@/components/dashboard/admin/teachers/AdminClassTeachersClient";
import { expressGet } from "@/lib/expressApi";
import { getLiveUserProfile } from "@/lib/serverData";

export const dynamic = "force-dynamic";

export default async function Page() {
  const user = await getLiveUserProfile();

  const [assignmentsRes, teachersRes] = await Promise.all([
    expressGet("/api/admin/class-teachers", {
      user,
      cache: "no-store",
      fallback: null,
    }),
    expressGet("/api/admin/teachers", {
      user,
      cache: "no-store",
      fallback: null,
    }),
  ]);

  return (
    <ClientPage
      initialAssignments={assignmentsRes?.data || []}
      initialTeachers={teachersRes?.data || []}
    />
  );
}

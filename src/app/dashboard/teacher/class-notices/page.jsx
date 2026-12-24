import ClientPage from "@/components/dashboard/teacher/TeacherClassNoticesClient";
import { expressGet } from "@/lib/expressApi";
import { getLiveUserProfile } from "@/lib/serverData";

export const dynamic = "force-dynamic";

export default async function Page() {
  const user = await getLiveUserProfile();

  const [myClassesRes, noticesRes] = await Promise.all([
    expressGet("/api/teacher/my-classes", {
      user,
      cache: "no-store",
      fallback: null,
    }),
    expressGet("/api/teacher/class-notices", {
      user,
      cache: "no-store",
      fallback: null,
    }),
  ]);

  return (
    <ClientPage
      initialClasses={myClassesRes?.assignedClasses || []}
      initialNotices={noticesRes?.notices || []}
    />
  );
}

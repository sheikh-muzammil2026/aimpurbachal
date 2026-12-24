import TeacherLeaveApplicationClient from "@/components/dashboard/teacher/leave/TeacherLeaveApplicationClient";
import { expressGet, getServerAuthUser } from "@/lib/expressApi";

export const dynamic = "force-dynamic";

export default async function TeacherLeaveApplicationPage() {
  const user = await getServerAuthUser();
  const email = (user?.email || "").trim().toLowerCase();

  const initialPayload = email
    ? await expressGet("/api/leave-applications/my", {
        params: { teacherEmail: email },
        user,
        cache: "no-store",
        fallback: null,
      })
    : null;

  return (
    <TeacherLeaveApplicationClient
      initialEmail={email}
      initialUser={user}
      initialPayload={initialPayload}
    />
  );
}

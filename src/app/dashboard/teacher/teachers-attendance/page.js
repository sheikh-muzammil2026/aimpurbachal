import TeacherAttendanceClient from "@/components/dashboard/teachers/attendance/TeacherAttendanceClient";
import { expressGet, getServerAuthUser } from "@/lib/expressApi";

export const dynamic = "force-dynamic";

export default async function TeacherAttendancePage() {
  const user = await getServerAuthUser();
  const sessionEmail = user?.email || "";

  let initialTodayPayload = null;
  let initialHistory = [];

  if (sessionEmail) {
    const [todayRes, historyRes] = await Promise.all([
      expressGet("/api/attendance/today", {
        params: { email: sessionEmail },
        user,
        cache: "no-store",
        fallback: null,
      }),
      expressGet("/api/attendance/history", {
        params: { email: sessionEmail, limit: 15 },
        user,
        cache: "no-store",
        fallback: null,
      }),
    ]);

    if (todayRes?.success) {
      initialTodayPayload = todayRes;
    }
    if (historyRes?.success && Array.isArray(historyRes.history)) {
      initialHistory = historyRes.history;
    }
  }

  return (
    <TeacherAttendanceClient
      initialEmail={sessionEmail}
      initialTodayPayload={initialTodayPayload}
      initialHistory={initialHistory}
    />
  );
}

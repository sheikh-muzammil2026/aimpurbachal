import AdminTeacherAttendanceClient from "@/components/dashboard/teachers/attendance/AdminTeacherAttendanceClient";
import { getDhakaTime } from "@/lib/attendance-config";
import { expressGet, getServerAuthUser } from "@/lib/expressApi";

export const dynamic = "force-dynamic";

export default async function AdminTeachersAttendancePage() {
  const user = await getServerAuthUser();
  const { dateStr: todayStr } = getDhakaTime();
  const currentYear = Number(todayStr.slice(0, 4)) || new Date().getFullYear();

  const [attendanceRes, teachersRes, offDaysRes] = await Promise.all([
    expressGet("/api/admin/teachers-attendance", {
      params: { date: todayStr },
      user,
      cache: "no-store",
      fallback: null,
    }),
    expressGet("/api/admin/teachers", {
      user,
      cache: "no-store",
      fallback: null,
    }),
    expressGet("/api/admin/attendance/off-days", {
      params: { year: currentYear },
      user,
      cache: "no-store",
      fallback: null,
    }),
  ]);

  const initialAttendanceData = attendanceRes?.success
    ? attendanceRes
    : {
        date: todayStr,
        isToday: true,
        isFriday: false,
        isSaturday: false,
        isOffDay: false,
        offDayInfo: null,
        metrics: {
          totalTeachers: teachersRes?.total || 0,
          presentToday: 0,
          absentToday: 0,
          onTimeToday: 0,
          lateToday: 0,
          leaveToday: 0,
          offDayToday: 0,
        },
        attendanceList: [],
      };

  const initialOffDaysData = offDaysRes?.success
    ? offDaysRes
    : {
        year: String(currentYear),
        count: 0,
        offDays: [],
        dateMap: {},
      };

  return (
    <AdminTeacherAttendanceClient
      initialDate={todayStr}
      initialYear={currentYear}
      initialAttendanceData={initialAttendanceData}
      initialTeachers={teachersRes?.data || []}
      initialOffDaysData={initialOffDaysData}
    />
  );
}

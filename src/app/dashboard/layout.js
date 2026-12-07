import DashboardShellClient from "@/components/dashboard/DashboardShellClient";
import { expressGet, getServerAuthUser } from "@/lib/expressApi";

export const dynamic = "force-dynamic";

export default async function DashboardLayout({ children }) {
  const sessionUser = await getServerAuthUser();

  let liveUser = sessionUser;
  if (sessionUser?.email) {
    const meRes = await expressGet("/api/user/me", {
      params: { email: sessionUser.email },
      user: sessionUser,
      cache: "no-store",
      fallback: null,
    });
    if (meRes?.success && meRes?.user) {
      liveUser = {
        ...sessionUser,
        ...meRes.user,
      };
    }
  }

  return (
    <DashboardShellClient initialUser={liveUser}>
      {children}
    </DashboardShellClient>
  );
}

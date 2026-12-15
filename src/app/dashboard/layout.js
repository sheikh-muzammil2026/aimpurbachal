import DashboardShellClient from "@/components/dashboard/DashboardShellClient";
import { getLiveUserProfile } from "@/lib/serverData";

export const dynamic = "force-dynamic";

export default async function DashboardLayout({ children }) {
  const liveUser = await getLiveUserProfile();

  return (
    <DashboardShellClient initialUser={liveUser}>
      {children}
    </DashboardShellClient>
  );
}

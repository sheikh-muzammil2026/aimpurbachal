import DashboardShellClient from "@/components/dashboard/DashboardShellClient";
import { getServerLiveUser } from "@/lib/expressApi";

export default async function DashboardLayout({ children }) {
  const liveUser = await getServerLiveUser();

  return (
    <DashboardShellClient initialUser={liveUser}>
      {children}
    </DashboardShellClient>
  );
}

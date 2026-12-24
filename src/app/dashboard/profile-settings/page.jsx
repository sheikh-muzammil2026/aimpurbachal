import ClientPage from "@/components/dashboard/shared/ProfileSettingsClient";
import { getLiveUserProfile } from "@/lib/serverData";

export const dynamic = "force-dynamic";

export default async function Page() {
  // Deduplicated via React.cache() with DashboardLayout (0 extra auth or /api/user/me calls)
  const liveUser = await getLiveUserProfile();

  return (
    <ClientPage
      initialData={{ liveUser }}
      initialUser={liveUser}
    />
  );
}

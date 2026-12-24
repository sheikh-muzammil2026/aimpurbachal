import { redirect } from "next/navigation";
import { getServerAuthUser } from "@/lib/expressApi";
import { getRoleDashboardPath } from "@/lib/roleRouting";

export const dynamic = "force-dynamic";

export default async function DashboardRootPage() {
  const user = await getServerAuthUser();
  if (!user) {
    redirect("/login");
  }
  redirect(getRoleDashboardPath(user.role));
}

import { redirect } from "next/navigation";
import ShopDashboardClient from "@/components/dashboard/shop/ShopDashboardClient";
import { expressGet } from "@/lib/expressApi";
import { getLiveUserProfile } from "@/lib/serverData";

export const dynamic = "force-dynamic";

function hasShopAccess(user) {
  if (!user) return false;
  const role = String(user.role || "").toLowerCase();
  if (
    role === "admin" ||
    role === "superadmin" ||
    role === "super_admin" ||
    role === "administrator"
  ) {
    return true;
  }
  const perms = Array.isArray(user.permissions)
    ? user.permissions.map((p) => String(p).toLowerCase())
    : [];
  return perms.includes("shop_access");
}

export default async function ShopOverviewPage() {
  const user = await getLiveUserProfile();
  if (!hasShopAccess(user)) {
    redirect("/dashboard/unauthorized");
  }

  const dashRes = await expressGet("/api/shop/dashboard", {
    user,
    cache: "no-store",
    fallback: null,
  });

  const initialDashboard =
    dashRes?.success && dashRes.data ? dashRes.data : null;
  const initialError =
    dashRes && dashRes.success === false
      ? dashRes.message || "শপ ড্যাশবোর্ড তথ্য লোড করতে সমস্যা হয়েছে।"
      : "";

  return (
    <ShopDashboardClient
      initialDashboard={initialDashboard}
      initialError={initialError}
    />
  );
}

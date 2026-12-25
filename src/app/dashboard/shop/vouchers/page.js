import { redirect } from "next/navigation";
import ShopVouchersClient from "@/components/dashboard/shop/ShopVouchersClient";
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

export default async function ShopVouchersPage() {
  const user = await getLiveUserProfile();
  if (!hasShopAccess(user)) {
    redirect("/dashboard/unauthorized");
  }

  const vouchersRes = await expressGet("/api/shop/vouchers", {
    user,
    cache: "no-store",
    fallback: null,
  });

  const initialVouchers =
    vouchersRes?.success && Array.isArray(vouchersRes.data)
      ? vouchersRes.data
      : [];
  const initialError =
    vouchersRes && vouchersRes.success === false
      ? vouchersRes.message || "ভাউচার তালিকা লোড করতে সমস্যা হয়েছে।"
      : "";

  return (
    <ShopVouchersClient
      initialVouchers={initialVouchers}
      initialError={initialError}
    />
  );
}

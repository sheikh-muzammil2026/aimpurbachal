import { redirect } from "next/navigation";
import ShopSellClient from "@/components/dashboard/shop/ShopSellClient";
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

export default async function ShopSellPage() {
  const user = await getLiveUserProfile();
  if (!hasShopAccess(user)) {
    redirect("/dashboard/unauthorized");
  }

  const productsRes = await expressGet("/api/shop/products", {
    params: { activeOnly: "true" },
    user,
    cache: "no-store",
    fallback: null,
  });

  const allActive =
    productsRes?.success && Array.isArray(productsRes.data)
      ? productsRes.data
      : [];
  const inStockProducts = allActive.filter(
    (p) => (Number(p.currentStock) || 0) > 0,
  );

  const initialError =
    productsRes && productsRes.success === false
      ? productsRes.message || "পণ্যের তালিকা লোড করতে সমস্যা হয়েছে।"
      : "";

  return (
    <ShopSellClient
      initialProducts={inStockProducts}
      initialError={initialError}
    />
  );
}

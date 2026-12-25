import { redirect } from "next/navigation";
import ShopProductsClient from "@/components/dashboard/shop/ShopProductsClient";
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

export default async function ShopProductsPage() {
  const user = await getLiveUserProfile();
  if (!hasShopAccess(user)) {
    redirect("/dashboard/unauthorized");
  }

  const productsRes = await expressGet("/api/shop/products", {
    user,
    cache: "no-store",
    fallback: null,
  });

  const initialProducts =
    productsRes?.success && Array.isArray(productsRes.data)
      ? productsRes.data
      : [];
  const initialError =
    productsRes && productsRes.success === false
      ? productsRes.message || "পণ্যের তালিকা লোড করতে সমস্যা হয়েছে।"
      : "";

  return (
    <ShopProductsClient
      initialProducts={initialProducts}
      initialError={initialError}
    />
  );
}

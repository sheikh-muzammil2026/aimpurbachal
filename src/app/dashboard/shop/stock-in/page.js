import { redirect } from "next/navigation";
import ShopStockInClient from "@/components/dashboard/shop/ShopStockInClient";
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

export default async function ShopStockInPage() {
  const user = await getLiveUserProfile();
  if (!hasShopAccess(user)) {
    redirect("/dashboard/unauthorized");
  }

  const [productsRes, purchasesRes] = await Promise.all([
    expressGet("/api/shop/products", {
      params: { activeOnly: "true" },
      user,
      cache: "no-store",
      fallback: null,
    }),
    expressGet("/api/shop/stock-in", {
      user,
      cache: "no-store",
      fallback: null,
    }),
  ]);

  const initialProducts =
    productsRes?.success && Array.isArray(productsRes.data)
      ? productsRes.data
      : [];
  const initialPurchases =
    purchasesRes?.success && Array.isArray(purchasesRes.data)
      ? purchasesRes.data
      : [];

  const initialError =
    (productsRes && productsRes.success === false && productsRes.message) ||
    (purchasesRes && purchasesRes.success === false && purchasesRes.message) ||
    "";

  return (
    <ShopStockInClient
      initialProducts={initialProducts}
      initialPurchases={initialPurchases}
      initialError={initialError}
    />
  );
}

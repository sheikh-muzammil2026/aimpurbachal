import { redirect } from "next/navigation";
import ShopAccountsClient from "@/components/dashboard/shop/ShopAccountsClient";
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

function getDefaultMonthRange() {
  const dhakaNow = new Date(Date.now() + 6 * 60 * 60 * 1000);
  const ymd = dhakaNow.toISOString().slice(0, 10);
  const [yStr, mStr] = ymd.split("-");
  const lastDay = new Date(
    Date.UTC(Number(yStr), Number(mStr), 0),
  ).getUTCDate();
  return {
    from: `${yStr}-${mStr}-01`,
    to: `${yStr}-${mStr}-${String(lastDay).padStart(2, "0")}`,
  };
}

export default async function ShopAccountsPage() {
  const user = await getLiveUserProfile();
  if (!hasShopAccess(user)) {
    redirect("/dashboard/unauthorized");
  }

  const defaultRange = getDefaultMonthRange();

  const [summaryRes, expensesRes] = await Promise.all([
    expressGet("/api/shop/accounts/summary", {
      params: defaultRange,
      user,
      cache: "no-store",
      fallback: null,
    }),
    expressGet("/api/shop/expenses", {
      params: defaultRange,
      user,
      cache: "no-store",
      fallback: null,
    }),
  ]);

  const initialSummary =
    summaryRes?.success && summaryRes.data ? summaryRes.data : null;
  const initialExpenses =
    expensesRes?.success && Array.isArray(expensesRes.data)
      ? expensesRes.data
      : [];
  const initialError =
    (summaryRes && summaryRes.success === false && summaryRes.message) ||
    (expensesRes && expensesRes.success === false && expensesRes.message) ||
    "";

  return (
    <ShopAccountsClient
      initialSummary={initialSummary}
      initialExpenses={initialExpenses}
      initialRange={defaultRange}
      initialError={initialError}
    />
  );
}

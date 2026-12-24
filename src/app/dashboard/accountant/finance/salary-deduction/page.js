import { redirect } from "next/navigation";
import ClientPage from "@/components/dashboard/admin/finance/FinanceSalaryDeductionClient";
import { expressGet } from "@/lib/expressApi";
import { getLiveUserProfile } from "@/lib/serverData";

export const dynamic = "force-dynamic";

function hasSalaryDeductionAccess(user) {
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
  return perms.includes("finance_salary_deduction");
}

export default async function SalaryDeductionPage({ searchParams }) {
  const user = await getLiveUserProfile();
  if (!hasSalaryDeductionAccess(user)) {
    redirect("/dashboard/unauthorized");
  }

  const resolved = (await searchParams) || {};
  const now = new Date();
  const defaultYear = String(now.getFullYear());
  const defaultMonth = String(now.getMonth() + 1).padStart(2, "0");

  const activeYear = resolved.year || defaultYear;
  const activeMonth = resolved.month || defaultMonth;
  const activeType = resolved.type || "all";
  const activeRoleType = resolved.roleType || "teachers";

  const initialReport = await expressGet("/api/finance/salary-deduction", {
    params: {
      month: activeMonth,
      year: activeYear,
      type: activeType,
      roleType: activeRoleType,
    },
    user,
    cache: "no-store",
    fallback: null,
  });

  return (
    <ClientPage
      initialReport={initialReport}
      initialMonth={activeMonth}
      initialYear={activeYear}
      initialType={activeType}
      initialRoleType={activeRoleType}
      initialUser={user}
    />
  );
}

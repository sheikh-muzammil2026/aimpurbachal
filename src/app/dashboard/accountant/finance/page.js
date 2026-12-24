import ClientPage from "@/components/dashboard/admin/finance/FinanceDashboardClient";
import { expressGet } from "@/lib/expressApi";
import { getLiveUserProfile } from "@/lib/serverData";

export const dynamic = "force-dynamic";

export default async function Page({ searchParams }) {
  const resolvedSearchParams = (await searchParams) || {};
  const user = await getLiveUserProfile();

  const today = new Date();
  const defaultYear = String(today.getFullYear());
  const defaultMonth = String(today.getMonth() + 1).padStart(2, "0");

  const activeMonth = resolvedSearchParams.month || defaultMonth;
  const activeYear = resolvedSearchParams.year || defaultYear;
  const activeAccount = resolvedSearchParams.accountNumber || "";
  const activePage = resolvedSearchParams.page || 1;
  const activeType = resolvedSearchParams.type || "all";

  const [summary, funds, categories, transactions, advances] =
    await Promise.all([
      expressGet("/api/finance/summary", {
        params: {
          month: activeMonth !== "all" ? activeMonth : undefined,
          year: activeYear !== "all" ? activeYear : undefined,
          accountNumber:
            activeAccount && activeAccount !== "all"
              ? activeAccount
              : undefined,
        },
        user,
        cache: "no-store",
        fallback: null,
      }),
      expressGet("/api/finance/funds", {
        user,
        cache: "no-store",
        fallback: null,
      }),
      expressGet("/api/finance/categories", {
        user,
        cache: "no-store",
        fallback: null,
      }),
      expressGet("/api/finance/transactions", {
        params: {
          page: activePage,
          limit: 10,
          type: activeType,
          accountNumber:
            activeAccount && activeAccount !== "all"
              ? activeAccount
              : undefined,
        },
        user,
        cache: "no-store",
        fallback: null,
      }),
      expressGet("/api/finance/advances", {
        params: { status: "all" },
        user,
        cache: "no-store",
        fallback: null,
      }),
    ]);

  return (
    <ClientPage
      initialData={{
        summary,
        funds,
        categories,
        transactions,
        advances,
      }}
      initialUser={user}
      initialSearchParams={resolvedSearchParams}
    />
  );
}

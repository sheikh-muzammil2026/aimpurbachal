import ClientPage from "./ClientPage";
import { expressGet, getServerAuthUser } from "@/lib/expressApi";

export default async function Page({ searchParams }) {
  const resolvedSearchParams = (await searchParams) || {};
  const user = await getServerAuthUser();
  const [summary, funds, categories, transactions, pendingTransactions] = await Promise.all([
    expressGet("/api/finance/summary", {
      params: { month: resolvedSearchParams["month"], accountNumber: resolvedSearchParams["accountNumber"] },
      user,
      revalidate: 30,
      tags: ["finance-summary"],
      fallback: null,
    }),
    expressGet("/api/finance/funds", {
      user,
      revalidate: 300,
      tags: ["finance-funds"],
      fallback: null,
    }),
    expressGet("/api/finance/categories", {
      user,
      revalidate: 300,
      tags: ["finance-categories"],
      fallback: null,
    }),
    expressGet("/api/finance/transactions", {
      params: { page: resolvedSearchParams["page"] || 1, limit: 10, type: resolvedSearchParams["type"] || "all" },
      user,
      revalidate: 15,
      tags: ["finance-summary"],
      fallback: null,
    }),
    expressGet("/api/finance/transactions", {
      params: { limit: 1000, status: "pending" },
      user,
      revalidate: 15,
      tags: ["finance-summary"],
      fallback: null,
    }),
  ]);

  return (
    <ClientPage
      initialData={{ summary, funds, categories, transactions, pendingTransactions }}
      initialUser={user}
      initialSearchParams={resolvedSearchParams}
    />
  );
}

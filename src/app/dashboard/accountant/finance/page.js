import ClientPage from "./ClientPage";
import { expressGet, getServerAuthUser } from "@/lib/expressApi";

export const dynamic = "force-dynamic";
export default async function Page({ searchParams }) {
  const resolvedSearchParams = (await searchParams) || {};
  const user = await getServerAuthUser();
  const [summary, funds, categories, transactions, pendingTransactions] = await Promise.all([
    expressGet("/api/finance/summary", { params: { "month": resolvedSearchParams["month"], "accountNumber": resolvedSearchParams["accountNumber"] }, user, cache: "no-store", fallback: null }),
    expressGet("/api/finance/funds", { user, cache: "no-store", fallback: null }),
    expressGet("/api/finance/categories", { user, cache: "no-store", fallback: null }),
    expressGet("/api/finance/transactions", { params: { "page": 1, "limit": 10, "type": resolvedSearchParams["type"], "page": resolvedSearchParams["page"] }, user, cache: "no-store", fallback: null }),
    expressGet("/api/finance/transactions", { params: { "limit": 1000, "status": "pending" }, user, cache: "no-store", fallback: null }),
  ]);

  return (
    <ClientPage
      initialData={{ summary, funds, categories, transactions, pendingTransactions }}
      initialUser={user}
      initialSearchParams={resolvedSearchParams}
    />
  );
}

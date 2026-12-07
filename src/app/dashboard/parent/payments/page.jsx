import ClientPage from "./ClientPage";
import { expressGet, getServerAuthUser } from "@/lib/expressApi";

export const dynamic = "force-dynamic";
export default async function Page({ searchParams }) {
  const resolvedSearchParams = (await searchParams) || {};
  const user = await getServerAuthUser();
  const [children, payments] = await Promise.all([
    expressGet("/api/parent/children", { user, cache: "no-store", fallback: null }),
    expressGet("/api/parent/payments", { params: { "studentId": resolvedSearchParams["studentId"] }, user, cache: "no-store", fallback: null }),
  ]);

  return (
    <ClientPage
      initialData={{ children, payments }}
      initialUser={user}
      initialSearchParams={resolvedSearchParams}
    />
  );
}

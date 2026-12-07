import ClientPage from "./ClientPage";
import { expressGet, getServerAuthUser } from "@/lib/expressApi";

export const dynamic = "force-dynamic";
export default async function Page({ searchParams }) {
  const resolvedSearchParams = (await searchParams) || {};
  const user = await getServerAuthUser();
  const [admissions, settings] = await Promise.all([
    expressGet("/api/admissions", { user, cache: "no-store", fallback: null }),
    expressGet("/api/admission-settings", { user, cache: "no-store", fallback: null }),
  ]);

  return (
    <ClientPage
      initialData={{ admissions, settings }}
      initialUser={user}
      initialSearchParams={resolvedSearchParams}
    />
  );
}

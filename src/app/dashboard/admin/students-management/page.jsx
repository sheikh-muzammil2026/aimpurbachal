import ClientPage from "./ClientPage";
import { expressGet, getServerAuthUser } from "@/lib/expressApi";

export default async function Page({ searchParams }) {
  const resolvedSearchParams = (await searchParams) || {};
  const user = await getServerAuthUser();
  const [students] = await Promise.all([
    expressGet("/api/students", {
      params: {
        status: "Approved",
        activity: "active",
        limit: resolvedSearchParams["limit"] || 20,
        page: resolvedSearchParams["page"] || 1,
        class: resolvedSearchParams["class"],
        division: resolvedSearchParams["division"],
        academyType: resolvedSearchParams["academyType"],
        type: resolvedSearchParams["type"],
        feeCategory: resolvedSearchParams["feeCategory"],
        search: resolvedSearchParams["search"],
        sessionYear: resolvedSearchParams["sessionYear"],
      },
      user,
      revalidate: 30,
      tags: ["students"],
      fallback: null,
    }),
  ]);

  return (
    <ClientPage
      initialData={{ students }}
      initialUser={user}
      initialSearchParams={resolvedSearchParams}
    />
  );
}

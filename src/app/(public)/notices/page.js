import ClientPage from "./ClientPage";
import { getSiteMetadata } from "@/config/siteConfig";
import { expressGet } from "@/lib/expressApi";

export const metadata = getSiteMetadata({ title: "নোটিশ বোর্ড | Notices" });
export default async function Page({ searchParams }) {
  const resolvedSearchParams = (await searchParams) || {};
  const [notices] = await Promise.all([
    expressGet("/api/notices", { params: { "status": "active", "limit": 50 }, revalidate: 60, tags: ["notices"], fallback: null }),
  ]);

  return (
    <ClientPage
      initialData={{ notices }}
      initialSearchParams={resolvedSearchParams}
    />
  );
}

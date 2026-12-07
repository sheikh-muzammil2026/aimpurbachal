import ClientPage from "./ClientPage";
import { getSiteMetadata } from "@/config/siteConfig";
import { expressGet } from "@/lib/expressApi";

export const metadata = getSiteMetadata({ title: "শিক্ষকমণ্ডলী | Teachers" });
export default async function Page({ searchParams }) {
  const resolvedSearchParams = (await searchParams) || {};
  const [teachers] = await Promise.all([
    expressGet("/api/teachers", { revalidate: 300, tags: ["teachers"], fallback: null }),
  ]);

  return (
    <ClientPage
      initialData={{ teachers }}
      initialSearchParams={resolvedSearchParams}
    />
  );
}

import ClientPage from "./ClientPage";
import { getSiteMetadata } from "@/config/siteConfig";
import { expressGet } from "@/lib/expressApi";

export const metadata = getSiteMetadata({ title: "ফাতওয়া জিজ্ঞাসা | Fatwa Assistant" });
export default async function Page({ searchParams }) {
  const resolvedSearchParams = (await searchParams) || {};
  const [sources] = await Promise.all([
    expressGet("/api/assistant/fatwa/sources", { revalidate: 3600, tags: ["fatwa"], fallback: null }),
  ]);

  return (
    <ClientPage
      initialData={{ sources }}
      initialSearchParams={resolvedSearchParams}
    />
  );
}

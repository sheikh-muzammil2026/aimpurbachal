import ClientPage from "./ClientPage";
import { getSiteMetadata } from "@/config/siteConfig";
import { expressGet } from "@/lib/expressApi";

export const metadata = getSiteMetadata({ title: "অভিভাবক মতামত | Parent Feedback" });
export default async function Page({ searchParams }) {
  const resolvedSearchParams = (await searchParams) || {};
  const [meta] = await Promise.all([
    expressGet("/api/parent-feedback/meta", { revalidate: 300, tags: ["syllabus","parent-feedback"], fallback: null }),
  ]);

  return (
    <ClientPage
      initialData={{ meta }}
      initialSearchParams={resolvedSearchParams}
    />
  );
}

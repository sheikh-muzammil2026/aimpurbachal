import ClientPage from "./ClientPage";
import { getSiteMetadata } from "@/config/siteConfig";
import { expressGet } from "@/lib/expressApi";

export const metadata = getSiteMetadata({ title: "শিক্ষা কার্যক্রম | Academics" });
export default async function Page({ searchParams }) {
  const resolvedSearchParams = (await searchParams) || {};
  const [syllabus, teachers] = await Promise.all([
    expressGet("/api/syllabus", { revalidate: 300, tags: ["syllabus"], fallback: null }),
    expressGet("/api/teachers", { revalidate: 300, tags: ["teachers"], fallback: null }),
  ]);

  return (
    <ClientPage
      initialData={{ syllabus, teachers }}
      initialSearchParams={resolvedSearchParams}
    />
  );
}

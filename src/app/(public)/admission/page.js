import ClientPage from "./ClientPage";
import { getSiteMetadata } from "@/config/siteConfig";
import { expressGet } from "@/lib/expressApi";

export const metadata = getSiteMetadata({ title: "ভর্তি তথ্য | Admission" });
export default async function Page({ searchParams }) {
  const resolvedSearchParams = (await searchParams) || {};
  const [settings] = await Promise.all([
    expressGet("/api/admission-settings", { revalidate: 60, tags: ["admission-settings"], fallback: null }),
  ]);

  return (
    <ClientPage
      initialData={{ settings }}
      initialSearchParams={resolvedSearchParams}
    />
  );
}

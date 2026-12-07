import ClientPage from "./ClientPage";
import { getSiteMetadata } from "@/config/siteConfig";
import { expressGet } from "@/lib/expressApi";

export const metadata = getSiteMetadata({ title: "কর্মকর্তা ও কর্মচারী | Staffs" });
export default async function Page({ searchParams }) {
  const resolvedSearchParams = (await searchParams) || {};
  const [staffs] = await Promise.all([
    expressGet("/api/staffs", { revalidate: 300, tags: ["staff"], fallback: null }),
  ]);

  return (
    <ClientPage
      initialData={{ staffs }}
      initialSearchParams={resolvedSearchParams}
    />
  );
}

import ClientPage from "./ClientPage";
import { getSiteMetadata } from "@/config/siteConfig";
import { expressGet } from "@/lib/expressApi";

export const metadata = getSiteMetadata({ title: "আমাদের সম্পর্কে | About" });
export default async function Page({ searchParams }) {
  const resolvedSearchParams = (await searchParams) || {};
  const [faculty, staffs] = await Promise.all([
    expressGet("/api/faculty", { revalidate: 300, tags: ["faculty"], fallback: null }),
    expressGet("/api/staffs", { revalidate: 300, tags: ["staff"], fallback: null }),
  ]);

  return (
    <ClientPage
      initialData={{ faculty, staffs }}
      initialSearchParams={resolvedSearchParams}
    />
  );
}

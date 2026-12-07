import ClientPage from "./ClientPage";
import { getSiteMetadata } from "@/config/siteConfig";

export const metadata = getSiteMetadata({ title: "আবাসন ব্যবস্থা | Hostel" });
export default async function Page({ searchParams }) {
  const resolvedSearchParams = (await searchParams) || {};

  return (
    <ClientPage
      initialSearchParams={resolvedSearchParams}
    />
  );
}

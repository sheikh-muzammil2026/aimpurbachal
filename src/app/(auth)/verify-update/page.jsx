import ClientPage from "@/components/auth/VerifyUpdateClient";
import { getSiteMetadata } from "@/config/siteConfig";

export const metadata = getSiteMetadata({ title: "ইমেইল যাচাই | Verify Email" });

export const dynamic = "force-dynamic";
export default async function Page({ searchParams }) {
  const resolvedSearchParams = (await searchParams) || {};

  return (
    <ClientPage
      initialSearchParams={resolvedSearchParams}
    />
  );
}

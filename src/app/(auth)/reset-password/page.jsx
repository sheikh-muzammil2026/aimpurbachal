import ClientPage from "@/components/auth/ResetPasswordClient";
import { getSiteMetadata } from "@/config/siteConfig";

export const metadata = getSiteMetadata({ title: "নতুন পাসওয়ার্ড | Reset Password" });

export const dynamic = "force-dynamic";
export default async function Page({ searchParams }) {
  const resolvedSearchParams = (await searchParams) || {};

  return (
    <ClientPage
      initialSearchParams={resolvedSearchParams}
    />
  );
}

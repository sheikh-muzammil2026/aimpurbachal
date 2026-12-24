import ClientPage from "@/components/auth/ForgotPasswordClient";
import { getSiteMetadata } from "@/config/siteConfig";

export const metadata = getSiteMetadata({ title: "পাসওয়ার্ড রিসেট | Forgot Password" });
export default async function Page({ searchParams }) {
  const resolvedSearchParams = (await searchParams) || {};

  return (
    <ClientPage
      initialSearchParams={resolvedSearchParams}
    />
  );
}

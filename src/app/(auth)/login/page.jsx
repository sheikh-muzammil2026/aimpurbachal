import LoginPage from "@/components/auth/login";
import { getSiteMetadata } from "@/config/siteConfig";

export const metadata = getSiteMetadata({
  title: "লগইন | Login",
});

export default function Page() {
  return <LoginPage />;
}

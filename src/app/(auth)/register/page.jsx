import RegisterPage from "@/components/auth/register";
import { getSiteMetadata } from "@/config/siteConfig";

export const metadata = getSiteMetadata({
  title: "নিবন্ধন | Register",
});

export default function Page() {
  return <RegisterPage />;
}

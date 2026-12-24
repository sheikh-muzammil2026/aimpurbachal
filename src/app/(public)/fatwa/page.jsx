import ClientPage from "@/components/public/fatwa/PublicFatwaClient";
import { getSiteMetadata } from "@/config/siteConfig";
import { getPublicFatwaSources } from "@/lib/serverData";

export const metadata = getSiteMetadata({
  title: "ফাতওয়া জিজ্ঞাসা | Fatwa Assistant",
});

export default async function Page() {
  const sources = await getPublicFatwaSources();

  return <ClientPage initialData={{ sources }} />;
}

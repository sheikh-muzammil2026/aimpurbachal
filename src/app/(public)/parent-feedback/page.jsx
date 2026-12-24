import ClientPage from "@/components/public/parent-feedback/PublicParentFeedbackClient";
import { getSiteMetadata } from "@/config/siteConfig";
import { getPublicParentFeedbackMeta } from "@/lib/serverData";

export const metadata = getSiteMetadata({
  title: "অভিভাবক মতামত | Parent Feedback",
});

export default async function Page() {
  const meta = await getPublicParentFeedbackMeta();

  return <ClientPage initialData={{ meta }} />;
}

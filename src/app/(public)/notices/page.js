import ClientPage from "@/components/public/notices/PublicNoticesClient";
import { getSiteMetadata } from "@/config/siteConfig";
import { getPublicNotices } from "@/lib/serverData";

export const metadata = getSiteMetadata({ title: "নোটিশ বোর্ড | Notices" });

export default async function Page() {
  const notices = await getPublicNotices(50);

  return <ClientPage initialData={{ notices }} />;
}

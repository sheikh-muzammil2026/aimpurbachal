import ClientPage from "@/components/public/staffs/PublicStaffsClient";
import { getSiteMetadata } from "@/config/siteConfig";
import { getPublicStaffs } from "@/lib/serverData";

export const metadata = getSiteMetadata({
  title: "কর্মকর্তা ও কর্মচারী | Staffs",
});

export default async function Page() {
  const staffs = await getPublicStaffs();

  return <ClientPage initialData={{ staffs }} />;
}

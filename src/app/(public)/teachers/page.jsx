import ClientPage from "@/components/public/teachers/PublicTeachersClient";
import { getSiteMetadata } from "@/config/siteConfig";
import { getPublicTeachers } from "@/lib/serverData";

export const metadata = getSiteMetadata({ title: "শিক্ষকমণ্ডলী | Teachers" });

export default async function Page() {
  const teachers = await getPublicTeachers();

  return <ClientPage initialData={{ teachers }} />;
}

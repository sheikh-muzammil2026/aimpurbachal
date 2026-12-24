import ClientPage from "@/components/public/admission/PublicAdmissionFormClient";
import { getSiteMetadata } from "@/config/siteConfig";
import { getPublicAdmissionSettings } from "@/lib/serverData";

export const metadata = getSiteMetadata({
  title: "অনলাইন ভর্তি ফরম | Admission Form",
});

export default async function Page() {
  const settings = await getPublicAdmissionSettings();

  return <ClientPage initialData={{ settings }} />;
}

import Footer from "@/components/layout/footer";
import BottomNavbar from "@/components/layout/BottomNavbar";
import Navbar from "@/components/layout/navbar";
import WhatsAppButton from "@/components/common/WhatsAppButton";
import PublicFloatingWidgets from "@/components/common/PublicFloatingWidgets";
import { getSiteMetadata } from "@/config/siteConfig";
import { getPublicTickerNotices } from "@/lib/serverData";

export const metadata = getSiteMetadata();

export default async function PublicLayout({ children }) {
  const initialTickerNotices = await getPublicTickerNotices();

  return (
    <div>
      <Navbar initialTickerNotices={initialTickerNotices} />

      <main className="min-h-screen">{children}</main>

      <BottomNavbar />

      <Footer />

      <PublicFloatingWidgets />
      <WhatsAppButton />
    </div>
  );
}

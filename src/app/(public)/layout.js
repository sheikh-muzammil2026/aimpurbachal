import Footer from "@/components/shared/footer";
import BottomNavbar from "@/components/shared/BottomNavbar";
import Navbar from "@/components/shared/navbar";
import WhatsAppButton from "@/components/shared/WhatsAppButton";
import PublicFloatingWidgets from "@/components/shared/PublicFloatingWidgets";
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

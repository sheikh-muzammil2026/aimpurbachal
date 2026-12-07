import Footer from "@/components/shared/footer";
import BottomNavbar from "@/components/shared/BottomNavbar";
import Navbar from "@/components/shared/navbar";
import { getSiteMetadata } from "@/config/siteConfig";
import { expressGet } from "@/lib/expressApi";

export const metadata = getSiteMetadata();

export default async function PublicLayout({ children }) {
  const tickerRes = await expressGet("/api/notices/ticker", {
    revalidate: 60,
    tags: ["notices", "ticker"],
    fallback: { success: false, tickerNotices: [] },
  });

  const initialTickerNotices = Array.isArray(tickerRes?.tickerNotices)
    ? tickerRes.tickerNotices
    : tickerRes?.latestNotice
      ? [tickerRes.latestNotice]
      : [];

  return (
    <div>
      <Navbar initialTickerNotices={initialTickerNotices} />

      <main className="min-h-screen">{children}</main>

      <BottomNavbar />

      <Footer />
    </div>
  );
}

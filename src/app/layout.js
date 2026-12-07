import "./globals.css";
import Providers from "@/components/Providers/providers";
import AIChatbot from "@/components/shared/AIChatbot";
import WhatsAppButton from "@/components/shared/WhatsAppButton";
import siteConfig from "@/config/siteConfig";

export const metadata = {
  title: {
    default: siteConfig.name.fullEn,
    template: `%s | ${siteConfig.name.short}`,
  },
  description: siteConfig.description.en,
  icons: {
    icon: [
      {
        url: siteConfig.assets.favicon16 || siteConfig.assets.favicon,
        sizes: "16x16",
        type: "image/png",
      },
      {
        url: siteConfig.assets.favicon32 || siteConfig.assets.favicon,
        sizes: "32x32",
        type: "image/png",
      },
    ],
    apple: [
      {
        url: siteConfig.assets.appleTouchIcon,
        sizes: "180x180",
        type: "image/png",
      },
    ],
  },
  manifest: siteConfig.assets.manifest,
};

export default function RootLayout({ children }) {
  return (
    <html
      lang="bn"
      data-scroll-behavior="smooth"
      className="h-full antialiased"
    >
      <head>
        <link
          rel="preload"
          href={siteConfig.assets.fonts.bornomalaRegular}
          as="font"
          type="font/woff2"
          crossOrigin="anonymous"
        />
        <link
          rel="preload"
          href={siteConfig.assets.fonts.bornomalaBold}
          as="font"
          type="font/woff2"
          crossOrigin="anonymous"
        />
        <link
          rel="preload"
          href={siteConfig.assets.fonts.ubuntuSans}
          as="font"
          type="font/woff2"
          crossOrigin="anonymous"
        />
      </head>
      <body className="min-h-full flex flex-col bg-slate-50 dark:bg-surface-dark text-text-body">
        <Providers>
          <main>{children}</main>
          <AIChatbot />
          <WhatsAppButton />
        </Providers>
      </body>
    </html>
  );
}

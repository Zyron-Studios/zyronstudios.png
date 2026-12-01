import type { Metadata, Viewport } from "next";
import { Fraunces, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { FooterGate } from "@/components/FooterGate";
import { ScrollUi } from "@/components/ScrollUi";
import { MobileNav } from "@/components/MobileNav";
import { CookieConsent } from "@/components/CookieConsent";
import { SessionProvider } from "@/components/SessionProvider";
import { SupportBot } from "@/components/SupportBot";
import { site } from "@/config/site";

const jakarta = Plus_Jakarta_Sans({ subsets: ["latin"], variable: "--font-jakarta", display: "swap" });
const fraunces = Fraunces({ subsets: ["latin"], variable: "--font-fraunces", display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: { default: "MyRoomza | Student accommodation across South Africa", template: "%s | MyRoomza" },
  description: site.description,
  openGraph: { siteName: "MyRoomza", type: "website", locale: "en_ZA", title: "MyRoomza", description: site.description },
  alternates: { canonical: "/" },
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: "#0b1f4b" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-ZA" className={`${jakarta.variable} ${fraunces.variable}`}>
      <body>
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[100] focus:rounded-lg focus:bg-white focus:px-4 focus:py-2 focus:font-semibold">
          Skip to content
        </a>
        <SessionProvider>
          <Header />
          <div className="has-bottom-nav">
            <main id="main">{children}</main>
            <FooterGate><Footer /></FooterGate>
            <ScrollUi />
          </div>
          <MobileNav />
        </SessionProvider>
        <SupportBot />
        <CookieConsent />
      </body>
    </html>
  );
}

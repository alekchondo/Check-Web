import type { Metadata, Viewport } from "next";
import { Inter, Montserrat } from "next/font/google";
import { notFound } from "next/navigation";
import { isLocale, LOCALES } from "@/lib/i18n";
import { siteUrl } from "@/lib/content";
import "../globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
const montserrat = Montserrat({ subsets: ["latin"], weight: ["600", "700", "800", "900"], variable: "--font-montserrat", display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  applicationName: "CHECK",
  icons: { icon: "/icon.svg", apple: "/apple-icon.png" },
  formatDetection: { telephone: true },
};

export const viewport: Viewport = {
  themeColor: "#5a2db5",
  width: "device-width",
  initialScale: 1,
};

export function generateStaticParams() {
  return LOCALES.map((locale) => ({ locale }));
}

export default async function LocaleLayout({ children, params }: { children: React.ReactNode; params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  return (
    <html lang={locale} className={`${inter.variable} ${montserrat.variable}`} data-scroll-behavior="smooth">
      <body className="font-sans">{children}</body>
    </html>
  );
}

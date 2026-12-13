import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getDict, isLocale } from "@/lib/i18n";
import { getCities, getFaq, getSocialLinks, getVehicles, site, siteUrl, type Locale } from "@/lib/content";
import { HOME_SEO } from "@/lib/seo";
import Shell, { JsonLd } from "@/components/Shell";
import QuoteSection from "@/components/QuoteSection";
import { AirportDelivery, Contact, Faq, Fleet, Hero, HowItWorks, Location } from "@/components/Sections";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const seo = HOME_SEO[locale];
  return {
    title: seo.title,
    description: seo.description,
    alternates: { canonical: `/${locale}`, languages: { es: "/es", en: "/en", "x-default": "/es" } },
    openGraph: {
      title: seo.title,
      description: seo.description,
      url: `${siteUrl()}/${locale}`,
      siteName: "CHECK",
      locale: locale === "es" ? "es_US" : "en_US",
      type: "website",
      images: [{ url: `/og/og-${locale}.jpg`, width: 1200, height: 630, alt: "CHECK – Your trip begins with a CHECK." }],
    },
    twitter: { card: "summary_large_image", title: seo.title, description: seo.description, images: [`/og/og-${locale}.jpg`] },
  };
}

export default async function Home({ params }: { params: Promise<{ locale: string }> }) {
  const { locale: l } = await params;
  if (!isLocale(l)) notFound();
  const locale = l as Locale;
  const t = getDict(locale);
  const cities = getCities();
  const vehicles = getVehicles();

  return (
    <Shell locale={locale} t={t} altHref={`/${locale === "es" ? "en" : "es"}`}>
      <JsonLd locale={locale} pageUrl={`${siteUrl()}/${locale}`} />
      <Hero t={t} cities={cities} image={site.images.hero || undefined} contact={site.contact} />
      <Fleet t={t} vehicles={vehicles} locale={locale} />
      <AirportDelivery t={t} cities={cities} image={site.images.airport || undefined} />
      <HowItWorks t={t} />
      <QuoteSection locale={locale} />
      <Faq t={t} items={getFaq()} locale={locale} whatsapp={site.contact.whatsapp} />
      <Location t={t} address={site.address.full} />
      <Contact t={t} contact={site.contact} social={getSocialLinks()} />
    </Shell>
  );
}


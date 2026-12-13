import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getDict, isLocale, LOCALES } from "@/lib/i18n";
import { getCities, getCity, getVehicles, site, siteUrl, type Locale } from "@/lib/content";
import { CITY_SEO } from "@/lib/seo";
import Shell, { JsonLd } from "@/components/Shell";
import { Fleet, HowItWorks } from "@/components/Sections";
import QuoteSection from "@/components/QuoteSection";
import { PlaneIcon } from "@/components/icons";

type Params = Promise<{ locale: string; city: string }>;

export function generateStaticParams() {
  return LOCALES.flatMap((locale) => getCities().map((c) => ({ locale, city: c.id })));
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { locale, city } = await params;
  const seo = isLocale(locale) ? CITY_SEO[city]?.[locale] : undefined;
  if (!seo) return {};
  const path = `/${locale}/car-rental/${city}`;
  return {
    title: seo.title,
    description: seo.description,
    keywords: seo.keywords,
    alternates: {
      canonical: path,
      languages: { es: `/es/car-rental/${city}`, en: `/en/car-rental/${city}`, "x-default": `/es/car-rental/${city}` },
    },
    openGraph: { title: seo.title, description: seo.description, url: `${siteUrl()}${path}`, siteName: "CHECK", type: "website", locale: locale === "es" ? "es_US" : "en_US", images: [{ url: `/og/og-${locale}.jpg`, width: 1200, height: 630, alt: "CHECK" }] },
    twitter: { card: "summary_large_image", title: seo.title, description: seo.description, images: [`/og/og-${locale}.jpg`] },
  };
}

export default async function CityPage({ params }: { params: Params }) {
  const { locale: l, city: cityId } = await params;
  if (!isLocale(l)) notFound();
  const locale = l as Locale;
  const city = getCity(cityId);
  const seo = CITY_SEO[cityId]?.[locale];
  if (!city || !seo) notFound();
  const t = getDict(locale);
  const others = getCities().filter((c) => c.id !== city.id);

  return (
    <Shell locale={locale} t={t} altHref={`/${locale === "es" ? "en" : "es"}/car-rental/${city.id}`} anchorBase={`/${locale}`}>
      <JsonLd locale={locale} pageUrl={`${siteUrl()}/${locale}/car-rental/${city.id}`} city={city.name} />
      <section className="relative isolate overflow-hidden bg-brand-900 text-white">
        <Image src={site.images.hero} alt="" fill priority sizes="100vw" className="-z-10 object-cover object-[70%_center]" />
        <div className="absolute inset-0 -z-10 bg-gradient-to-r from-brand-900/95 via-brand-900/80 to-brand-900/20" aria-hidden />
        <div className="container-x py-16 sm:py-24">
          <nav aria-label="Breadcrumb" className="text-sm text-white/70">
            <Link href={`/${locale}`} className="hover:text-lime-400">{t.city.breadcrumbHome}</Link> / <span>{city.name}</span>
          </nav>
          <h1 className="mt-4 max-w-3xl font-display text-4xl font-extrabold leading-tight sm:text-5xl">{seo.h1}</h1>
          <p className="mt-3 inline-flex items-center gap-2 font-semibold text-lime-400"><PlaneIcon /> {city.airport.name} ({city.airport.code})</p>
          <div className="mt-6 max-w-2xl space-y-4 text-lg text-white/85">
            {seo.intro.map((p) => <p key={p}>{p}</p>)}
          </div>
          <a href="#cotizar" className="btn-lime mt-8 px-8 text-base">{t.city.quoteHere} {city.name}</a>
        </div>
      </section>
      <Fleet t={t} vehicles={getVehicles()} locale={locale} />
      <HowItWorks t={t} />
      <QuoteSection locale={locale} initialCity={city.id} />
      <section className="bg-white py-14">
        <div className="container-x">
          <p className="font-display text-lg font-bold text-ink">{t.city.others}:</p>
          <div className="mt-4 flex flex-wrap gap-3">
            {others.map((o) => (
              <Link key={o.id} href={`/${locale}/car-rental/${o.id}`} className="btn-outline">
                {locale === "es" ? `Alquiler de autos ${o.name}` : `Car rental ${o.name}`} ({o.airport.code})
              </Link>
            ))}
          </div>
        </div>
      </section>
    </Shell>
  );
}

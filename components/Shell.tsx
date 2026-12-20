import Image from "next/image";
import Link from "next/link";
import type { Dict } from "@/lib/i18n";
import { getCities, getFaq, getVehicles, site, siteUrl, type Locale } from "@/lib/content";
import { whatsappLink } from "@/lib/quote";
import { PhoneIcon, WhatsAppIcon } from "./icons";
import Header from "./Header";
import Assistant from "./Assistant";

/** Estructura común: encabezado, asistente, barra móvil y pie de página. */
export default function Shell({ locale, t, altHref, anchorBase = "", quoteOnPage = !anchorBase, children }: { locale: Locale; t: Dict; altHref: string; anchorBase?: string; quoteOnPage?: boolean; children: React.ReactNode }) {
  const c = site.contact;
  const wa = whatsappLink(undefined, c.whatsapp);
  return (
    <>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded focus:bg-white focus:p-3">
        {locale === "es" ? "Saltar al contenido" : "Skip to content"}
      </a>
      <Header
        locale={locale}
        t={t}
        logo={{ src: site.brand.logo, width: site.brand.logoWidth, height: site.brand.logoHeight }}
        whatsappHref={wa}
        phoneDisplay={c.phoneDisplay}
        altHref={altHref}
        anchorBase={anchorBase}
        quoteOnPage={quoteOnPage}
      />
      <main id="main">{children}</main>
      <Footer locale={locale} t={t} />
      <Assistant t={t} locale={locale} cities={getCities()} vehicles={getVehicles()} whatsapp={c.whatsapp} phoneE164={c.phoneE164} />

      {/* Barra de contacto fija en móviles */}
      <nav aria-label={t.contact.title} className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-3 border-t border-gray-200 bg-white pb-[env(safe-area-inset-bottom)] shadow-[0_-4px_20px_rgba(0,0,0,0.06)] md:hidden">
        <a href={`tel:${c.phoneE164}`} className="flex h-16 flex-col items-center justify-center gap-0.5 text-xs font-bold text-ink"><PhoneIcon /> {t.mobile.call}</a>
        <a href={wa} target="_blank" rel="noopener noreferrer" className="flex h-16 flex-col items-center justify-center gap-0.5 bg-lime-500 text-xs font-bold text-brand-900"><WhatsAppIcon /> {t.mobile.whatsapp}</a>
        <a href={`${quoteOnPage ? "" : anchorBase}#cotizar`} className="flex h-16 flex-col items-center justify-center gap-0.5 text-xs font-bold text-brand-600">
          <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden><path d="M9 11l3 3L22 4" /><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" /></svg>
          {t.mobile.quote}
        </a>
      </nav>
      {/* WhatsApp flotante en escritorio */}
      <a href={wa} target="_blank" rel="noopener noreferrer" aria-label="WhatsApp CHECK" className="fixed right-4 bottom-24 z-40 hidden h-14 w-14 items-center justify-center rounded-full bg-[#25D366] text-white shadow-xl ring-4 ring-white transition hover:scale-105 md:inline-flex">
        <WhatsAppIcon width={28} height={28} />
      </a>
    </>
  );
}

function Footer({ locale, t }: { locale: Locale; t: Dict }) {
  const c = site.contact;
  return (
    <footer className="bg-[#170a33] pt-14 pb-28 text-white/80 md:pb-14">
      <div className="container-x grid gap-10 md:grid-cols-4">
        <div className="md:col-span-2">
          <span className="inline-block rounded-2xl bg-white px-4 py-3"><Image src={site.brand.logo} alt="CHECK" width={site.brand.logoWidth} height={site.brand.logoHeight} className="h-10 w-auto" /></span>
          <p className="mt-4 font-display text-lg font-bold text-lime-400">{site.brand.slogan}</p>
          <p className="mt-3 max-w-md text-sm">{t.footer.noPrices}</p>
        </div>
        <div>
          <p className="font-display font-bold text-white">{t.footer.cities}</p>
          <ul className="mt-3 space-y-2 text-sm">
            {getCities().map((city) => (
              <li key={city.id}>
                <Link href={`/${locale}/car-rental/${city.id}`} className="hover:text-lime-400">
                  {locale === "es" ? `Alquiler de autos ${city.name}` : `Car rental ${city.name}`} ({city.airport.code})
                </Link>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <p className="font-display font-bold text-white">{t.footer.company}</p>
          <ul className="mt-3 space-y-2 text-sm">
            <li><a href={`tel:${c.phoneE164}`} className="hover:text-lime-400">{c.phoneDisplay}</a></li>
            <li><a href={`mailto:${c.email}`} className="hover:text-lime-400">{c.email}</a></li>
            <li><address className="not-italic">{site.address.full}</address></li>
          </ul>
        </div>
      </div>
      <div className="container-x mt-10 border-t border-white/10 pt-6 text-xs text-white/50">
        © {new Date().getFullYear()} CHECK. {t.footer.rights}
      </div>
    </footer>
  );
}

/** Datos estructurados (Schema.org) para SEO local. */
export function JsonLd({ locale, pageUrl, city }: { locale: Locale; pageUrl: string; city?: string }) {
  const base = siteUrl();
  const cities = getCities();
  const org = {
    "@context": "https://schema.org",
    "@type": "AutoRental",
    "@id": `${base}/#business`,
    name: "CHECK",
    slogan: site.brand.slogan,
    url: base,
    logo: `${base}${site.brand.logo}`,
    image: `${base}${site.images.hero || "/og/og-es.jpg"}`,
    telephone: site.contact.phoneE164,
    email: site.contact.email,
    address: {
      "@type": "PostalAddress",
      streetAddress: site.address.street,
      addressLocality: site.address.city,
      addressRegion: site.address.region,
      postalCode: site.address.postalCode,
      addressCountry: site.address.country,
    },
    areaServed: cities.map((c) => ({ "@type": "City", name: `${c.name}, FL` })),
    availableLanguage: ["es", "en"],
    sameAs: Object.entries(site.social).filter(([k, v]) => !k.startsWith("_") && v).map(([, v]) => v),
  };
  const faq = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: getFaq()
      .filter((f) => f.answer)
      .map((f) => ({ "@type": "Question", name: f.question[locale], acceptedAnswer: { "@type": "Answer", text: f.answer![locale] } })),
  };
  const fleet = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: locale === "es" ? "Flota CHECK" : "CHECK fleet",
    itemListElement: getVehicles().map((v, i) => ({ "@type": "ListItem", position: i + 1, name: v.name })),
  };
  const data: object[] = [org, fleet];
  if (!city) data.push(faq);
  if (city) {
    data.push({
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "CHECK", item: `${base}/${locale}` },
        { "@type": "ListItem", position: 2, name: city, item: pageUrl },
      ],
    });
  }
  return (
    <script
      type="application/ld+json"
      // JSON generado en servidor a partir de configuración propia; se escapa "<" para evitar inyección
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }}
    />
  );
}

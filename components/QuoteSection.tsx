import { getDict } from "@/lib/i18n";
import { getCities, getVehicles, site, type Locale } from "@/lib/content";
import QuoteForm from "./QuoteForm";

export default function QuoteSection({ locale, initialCity }: { locale: Locale; initialCity?: string }) {
  const t = getDict(locale);
  return (
    <section id="cotizar" className="relative bg-gradient-to-b from-brand-600 to-brand-800 py-20 sm:py-24" aria-labelledby="quote-title">
      <div className="container-x">
        <div className="mb-10 max-w-2xl text-white">
          <span className="eyebrow text-lime-400">{t.quote.eyebrow}</span>
          <h2 id="quote-title" className="mt-2 font-display text-3xl font-extrabold sm:text-4xl">{t.quote.title}</h2>
          <p className="mt-3 text-lg text-white/85">{t.quote.lead}</p>
        </div>
        <QuoteForm
          t={t}
          locale={locale}
          cities={getCities()}
          vehicles={getVehicles()}
          whatsapp={site.contact.whatsapp}
          phone={{ display: site.contact.phoneDisplay, e164: site.contact.phoneE164 }}
          initialCity={initialCity}
        />
      </div>
    </section>
  );
}

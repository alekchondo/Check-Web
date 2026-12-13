import Image from "next/image";
import type { Dict } from "@/lib/i18n";
import type { City, FaqItem, Locale, VehicleCategory } from "@/lib/content";
import { whatsappLink } from "@/lib/quote";
import { AssistantButton, QuoteButton } from "./ActionButtons";
import { ChatIcon, CheckIcon, GearIcon, LuggageIcon, MailIcon, PhoneIcon, PinIcon, PlaneIcon, SocialIcon, UsersIcon, WhatsAppIcon, ChevronIcon } from "./icons";

/* ---------------- HERO ---------------- */
type ContactInfo = { phoneDisplay: string; phoneE164: string; whatsapp: string; email: string };

/** Fondo sobrio: degradado morado con una trama geométrica muy sutil (sin ilustraciones). Si se configura una fotografía real en site.json, se usa esa. */
export function HeroBackground({ image }: { image?: string }) {
  return (
    <>
      {image ? (
        <>
          <Image src={image} alt="" fill priority sizes="100vw" className="-z-10 object-cover object-[70%_center]" />
          <div className="absolute inset-0 -z-10 bg-gradient-to-r from-brand-900/95 via-brand-900/80 to-brand-900/30" aria-hidden />
        </>
      ) : (
        <div className="absolute inset-0 -z-10 bg-[radial-gradient(120%_90%_at_85%_10%,#4a2496_0%,#2d1462_45%,#1b0b3d_100%)]" aria-hidden>
          <div className="absolute inset-0 opacity-[0.07] [background-image:linear-gradient(rgba(255,255,255,.9)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,.9)_1px,transparent_1px)] [background-size:56px_56px] [mask-image:linear-gradient(to_bottom,black,transparent_85%)]" />
          <div className="absolute -right-40 top-1/2 h-[520px] w-[520px] -translate-y-1/2 rounded-full border border-white/10" />
          <div className="absolute -right-16 top-1/2 h-[300px] w-[300px] -translate-y-1/2 rounded-full border border-white/10" />
        </div>
      )}
    </>
  );
}

export function Hero({ t, cities, image, contact }: { t: Dict; cities: City[]; image?: string; contact: ContactInfo }) {
  return (
    <section className="relative isolate overflow-hidden text-white" aria-labelledby="hero-title">
      <HeroBackground image={image} />
      <div className="container-x grid items-center gap-12 py-16 lg:min-h-[640px] lg:grid-cols-[1.2fr_1fr] lg:py-20">
        <div>
          <p className="mb-5 inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1.5 text-xs font-bold uppercase tracking-widest text-lime-400 ring-1 ring-white/20">
            <PinIcon width={14} height={14} /> Orlando · Miami · Fort Lauderdale
          </p>
          <h1 id="hero-title" className="font-display text-4xl font-extrabold leading-[1.05] tracking-tight sm:text-6xl">
            {t.hero.title}
          </h1>
          <p className="mt-4 font-display text-xl font-semibold text-lime-400 sm:text-2xl">{t.hero.subtitle}</p>
          <p className="mt-4 max-w-xl text-base leading-relaxed text-white/85 sm:text-lg">{t.hero.description}</p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <QuoteButton className="btn-lime px-8 text-base">{t.hero.cta}</QuoteButton>
            <AssistantButton className="btn-ghost-light">
              <ChatIcon /> {t.hero.assistant}
            </AssistantButton>
          </div>
        </div>

        <aside className="rounded-3xl bg-white p-6 text-ink shadow-2xl shadow-black/30 sm:p-8" aria-labelledby="hero-card-title">
          <p className="eyebrow">{t.hero.cardEyebrow}</p>
          <h2 id="hero-card-title" className="mt-1 font-display text-2xl font-extrabold text-brand-900">{t.hero.cardTitle}</h2>
          <ul className="mt-5 space-y-4">
            {[t.hero.trust1, t.hero.cardPoint, t.hero.trust2, t.hero.trust3].map((x) => (
              <li key={x} className="flex items-start gap-3">
                <span className="mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-brand-600 text-lime-400"><CheckIcon width={14} height={14} /></span>
                <span className="font-medium text-ink">{x}</span>
              </li>
            ))}
          </ul>
          <div className="mt-6 grid gap-3 border-t border-gray-100 pt-6 sm:grid-cols-2">
            <a href={whatsappLink(undefined, contact.whatsapp)} target="_blank" rel="noopener noreferrer" className="btn-lime w-full">
              <WhatsAppIcon /> WhatsApp
            </a>
            <a href={`tel:${contact.phoneE164}`} className="btn-outline w-full">
              <PhoneIcon /> {t.hero.cardCall}
            </a>
          </div>
          <p className="mt-4 text-center text-sm text-ink-soft">{contact.phoneDisplay}</p>
        </aside>
      </div>
      <div className="border-t border-white/10 bg-black/20">
        <div className="container-x grid grid-cols-1 divide-y divide-white/10 sm:grid-cols-3 sm:divide-x sm:divide-y-0">
          {cities.map((c) => (
            <QuoteButton key={c.id} preset={{ city: c.id }} className="group flex items-center gap-3 py-4 sm:px-6 sm:first:pl-0">
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-lime-400"><PlaneIcon /></span>
              <span>
                <span className="block font-display font-bold group-hover:text-lime-400">{c.name}</span>
                <span className="block text-xs text-white/70">{c.airport.code} · {c.airport.name}</span>
              </span>
            </QuoteButton>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ---------------- FLOTA ---------------- */
export function Fleet({ t, vehicles, locale }: { t: Dict; vehicles: VehicleCategory[]; locale: Locale }) {
  return (
    <section id="flota" className="bg-white py-20 sm:py-24" aria-labelledby="fleet-title">
      <div className="container-x">
        <div className="max-w-2xl">
          <span className="eyebrow">{t.fleet.eyebrow}</span>
          <h2 id="fleet-title" className="h-section">{t.fleet.title}</h2>
          <p className="mt-3 text-lg text-ink-soft">{t.fleet.lead}</p>
        </div>
        <ul className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
          {vehicles.map((v) => (
            <li key={v.id} className="group flex flex-col overflow-hidden rounded-3xl border border-gray-200 bg-white shadow-sm transition hover:-translate-y-1 hover:border-brand-200 hover:shadow-xl">
              <div className="relative aspect-[5/3] bg-brand-50">
                <Image src={v.image} alt={`${v.name}${v.referenceModel ? ` – ${v.referenceModel} ${t.fleet.orSimilar}` : ""} – CHECK`} fill sizes="(min-width:1280px) 20vw, (min-width:640px) 50vw, 100vw" className="object-cover" />
              </div>
              <div className="flex flex-1 flex-col p-5">
                <h3 className="font-display text-xl font-extrabold text-ink">{v.name}</h3>
                {v.referenceModel && <p className="text-sm font-semibold text-brand-600">{v.referenceModel} <span className="font-normal text-ink-soft">{t.fleet.orSimilar}</span></p>}
                <p className="mt-1 flex-1 text-sm text-ink-soft">{v.description[locale]}</p>
                <dl className="mt-4 space-y-2 text-sm">
                  <Spec icon={<UsersIcon />} label={t.fleet.passengers} value={v.passengers ?? t.fleet.toConfirm} pending={v.passengers == null} />
                  <Spec icon={<LuggageIcon />} label={t.fleet.luggage} value={v.luggage ?? t.fleet.toConfirm} pending={v.luggage == null} />
                  <Spec icon={<GearIcon />} label={t.fleet.transmission} value={v.transmission === "automatic" ? t.fleet.automatic : t.fleet.manual} />
                </dl>
                <QuoteButton preset={{ category: v.name }} className="btn-brand mt-5 w-full" ariaLabel={`${t.fleet.cta}: ${v.name}`}>
                  {t.fleet.cta}
                </QuoteButton>
              </div>
            </li>
          ))}
        </ul>
        {vehicles.some((v) => v.passengers == null || v.luggage == null) && (
          <p className="mt-6 text-sm text-ink-soft">* {t.fleet.note}</p>
        )}
      </div>
    </section>
  );
}

function Spec({ icon, label, value, pending }: { icon: React.ReactNode; label: string; value: string | number; pending?: boolean }) {
  return (
    <div className="flex items-center justify-between gap-2 border-b border-gray-100 pb-2 last:border-0">
      <dt className="flex items-center gap-2 text-ink-soft"><span className="text-brand-600">{icon}</span>{label}</dt>
      <dd className={pending ? "font-semibold text-ink-soft" : "font-bold text-ink"}>{value}{pending ? "*" : ""}</dd>
    </div>
  );
}

/* ---------------- AEROPUERTOS ---------------- */
export function AirportDelivery({ t, cities, image }: { t: Dict; cities: City[]; image?: string }) {
  return (
    <section id="aeropuertos" className="bg-brand-50 py-20 sm:py-24" aria-labelledby="airports-title">
      <div className="container-x grid items-center gap-12 lg:grid-cols-2">
        {image ? (
          <div className="relative aspect-[4/3] overflow-hidden rounded-3xl shadow-xl">
            <Image src={image} alt={t.airports.eyebrow} fill sizes="(min-width:1024px) 50vw, 100vw" className="object-cover" />
          </div>
        ) : (
          <div className="relative overflow-hidden rounded-3xl bg-brand-900 p-8 text-white shadow-xl sm:p-10">
            <div className="absolute inset-0 opacity-[0.06] [background-image:linear-gradient(rgba(255,255,255,.9)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,.9)_1px,transparent_1px)] [background-size:40px_40px]" aria-hidden />
            <div className="relative">
              <span className="inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-lime-500 text-brand-900"><PlaneIcon width={28} height={28} /></span>
              <h3 className="mt-6 font-display text-2xl font-extrabold">{t.airports.panelTitle}</h3>
              <ol className="mt-6 space-y-4">
                {t.airports.panelItems.map((x, i) => (
                  <li key={x} className="flex items-start gap-4">
                    <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-white/25 font-display text-sm font-bold text-lime-400">{i + 1}</span>
                    <span className="pt-1 text-white/90">{x}</span>
                  </li>
                ))}
              </ol>
              <p className="mt-8 flex items-start gap-3 rounded-2xl bg-white/10 p-4 text-sm text-white/85">
                <CheckIcon width={18} height={18} className="mt-0.5 shrink-0 text-lime-400" /> {t.airports.panelNote}
              </p>
            </div>
          </div>
        )}
        <div>
          <span className="eyebrow">{t.airports.eyebrow}</span>
          <h2 id="airports-title" className="h-section">{t.airports.title}</h2>
          <p className="mt-4 text-lg leading-relaxed text-ink-soft">{t.airports.body}</p>
          <ul className="mt-8 space-y-3">
            {cities.map((c) => (
              <li key={c.id}>
                <QuoteButton preset={{ city: c.id }} className="flex items-center gap-4 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-brand-100 transition hover:ring-brand-500">
                  <span className="inline-flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-brand-600 font-display text-lg font-extrabold text-lime-400">{c.airport.code}</span>
                  <span>
                    <span className="block font-bold text-ink">{c.airport.name}</span>
                    <span className="block text-sm text-ink-soft">{c.name}, Florida</span>
                  </span>
                </QuoteButton>
              </li>
            ))}
          </ul>
          <p className="mt-5 text-sm text-ink-soft">{t.airports.note}</p>
          <QuoteButton className="btn-lime mt-6">{t.airports.cta}</QuoteButton>
        </div>
      </div>
    </section>
  );
}

/* ---------------- CÓMO FUNCIONA ---------------- */
export function HowItWorks({ t }: { t: Dict }) {
  return (
    <section id="como-funciona" className="bg-white py-20 sm:py-24" aria-labelledby="how-title">
      <div className="container-x">
        <div className="mx-auto max-w-2xl text-center">
          <span className="eyebrow">{t.how.eyebrow}</span>
          <h2 id="how-title" className="h-section">{t.how.title}</h2>
        </div>
        <ol className="mt-12 grid gap-6 md:grid-cols-3">
          {t.how.steps.map((s, i) => (
            <li key={s.t} className="relative rounded-3xl border border-gray-200 p-7">
              <span className="font-display text-5xl font-extrabold text-brand-600">0{i + 1}</span>
              <span className="ml-2 inline-block h-2 w-10 rounded-full bg-lime-500 align-middle" aria-hidden />
              <h3 className="mt-4 font-display text-lg font-extrabold tracking-wide text-ink">{s.t}</h3>
              <p className="mt-2 text-ink-soft">{s.d}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

/* ---------------- UBICACIÓN ---------------- */
export function Location({ t, address }: { t: Dict; address: string }) {
  const q = encodeURIComponent(address);
  return (
    <section id="ubicacion" className="bg-brand-50 py-20 sm:py-24" aria-labelledby="loc-title">
      <div className="container-x grid gap-10 lg:grid-cols-5">
        <div className="lg:col-span-2">
          <span className="eyebrow">{t.location.eyebrow}</span>
          <h2 id="loc-title" className="h-section">{t.location.title}</h2>
          <address className="mt-5 flex items-start gap-3 not-italic text-lg text-ink">
            <PinIcon className="mt-1 shrink-0 text-brand-600" width={22} height={22} />
            <span>CHECK<br />{address}</span>
          </address>
          <p className="mt-4 text-ink-soft">{t.location.note}</p>
          <div className="mt-6 flex flex-col gap-3 sm:flex-row lg:flex-col xl:flex-row">
            <a className="btn-brand" href={`https://www.google.com/maps/dir/?api=1&destination=${q}`} target="_blank" rel="noopener noreferrer">
              <PinIcon /> {t.location.directions}
            </a>
            <a className="btn-outline" href={`https://www.google.com/maps/search/?api=1&query=${q}`} target="_blank" rel="noopener noreferrer">
              {t.location.openMap}
            </a>
          </div>
        </div>
        <div className="overflow-hidden rounded-3xl shadow-xl ring-1 ring-brand-100 lg:col-span-3">
          <iframe
            title={t.location.mapTitle}
            src={`https://maps.google.com/maps?q=${q}&z=15&output=embed`}
            className="h-[360px] w-full sm:h-[440px]"
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
            allowFullScreen
          />
        </div>
      </div>
    </section>
  );
}

/* ---------------- FAQ ---------------- */
export function Faq({ t, items, locale, whatsapp }: { t: Dict; items: FaqItem[]; locale: Locale; whatsapp: string }) {
  return (
    <section id="faq" className="bg-white py-20 sm:py-24" aria-labelledby="faq-title">
      <div className="container-x max-w-4xl">
        <div className="text-center">
          <span className="eyebrow">{t.faq.eyebrow}</span>
          <h2 id="faq-title" className="h-section">{t.faq.title}</h2>
        </div>
        <div className="mt-10 divide-y divide-gray-200 rounded-3xl border border-gray-200">
          {items.map((f) => (
            <details key={f.id} className="group px-5 sm:px-7">
              <summary className="flex min-h-[56px] cursor-pointer list-none items-center justify-between gap-4 py-4 font-semibold text-ink marker:hidden [&::-webkit-details-marker]:hidden">
                {f.question[locale]}
                <ChevronIcon className="shrink-0 text-brand-600 transition group-open:rotate-180" />
              </summary>
              <div className="pb-5 text-ink-soft">
                {f.answer ? (
                  <p>{f.answer[locale]}</p>
                ) : (
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <p>{t.faq.pending}</p>
                    <a
                      href={whatsappLink(`${locale === "es" ? "Hola, CHECK. Tengo una consulta" : "Hello, CHECK. I have a question"}: ${f.question[locale]}`, whatsapp)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-outline shrink-0 py-2"
                    >
                      <WhatsAppIcon /> {t.faq.ask}
                    </a>
                  </div>
                )}
              </div>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ---------------- CONTACTO ---------------- */
export function Contact({ t, contact, social }: { t: Dict; contact: { phoneDisplay: string; phoneE164: string; whatsapp: string; email: string }; social: { network: string; url: string }[] }) {
  const cards = [
    { href: whatsappLink(undefined, contact.whatsapp), label: t.contact.whatsapp, value: contact.phoneDisplay, icon: <WhatsAppIcon width={26} height={26} />, ext: true, primary: true },
    { href: `tel:${contact.phoneE164}`, label: t.contact.call, value: contact.phoneDisplay, icon: <PhoneIcon width={26} height={26} /> },
    { href: `mailto:${contact.email}`, label: t.contact.email, value: contact.email, icon: <MailIcon width={26} height={26} /> },
  ];
  return (
    <section id="contacto" className="bg-brand-900 py-20 text-white sm:py-24" aria-labelledby="contact-title">
      <div className="container-x">
        <div className="max-w-2xl">
          <span className="eyebrow text-lime-400">{t.contact.eyebrow}</span>
          <h2 id="contact-title" className="mt-2 font-display text-3xl font-extrabold sm:text-4xl">{t.contact.title}</h2>
          <p className="mt-3 text-lg text-white/80">{t.contact.lead}</p>
        </div>
        <ul className="mt-10 grid gap-4 md:grid-cols-3">
          {cards.map((c) => (
            <li key={c.label}>
              <a
                href={c.href}
                {...(c.ext ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                className={`flex h-full items-center gap-4 rounded-2xl p-5 transition ${c.primary ? "bg-lime-500 text-brand-900 hover:bg-lime-400" : "bg-white/10 hover:bg-white/15"}`}
              >
                <span className={`inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-full ${c.primary ? "bg-brand-900 text-lime-400" : "bg-white/10 text-lime-400"}`}>{c.icon}</span>
                <span className="min-w-0">
                  <span className="block font-display text-lg font-extrabold">{c.label}</span>
                  <span className={`block truncate text-sm ${c.primary ? "text-brand-900/80" : "text-white/75"}`}>{c.value}</span>
                </span>
              </a>
            </li>
          ))}
        </ul>
        {social.length > 0 && (
          <div className="mt-10 flex flex-wrap items-center gap-3">
            <span className="text-sm font-semibold text-white/70">{t.contact.follow}:</span>
            {social.map((s) => (
              <a key={s.network} href={s.url} target="_blank" rel="noopener noreferrer" aria-label={s.network} className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-white/10 text-white hover:bg-lime-500 hover:text-brand-900">
                <SocialIcon network={s.network} />
              </a>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

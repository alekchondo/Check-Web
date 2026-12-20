"use client";
import Link from "next/link";
import Image from "next/image";
import { useEffect, useState } from "react";
import type { Dict } from "@/lib/i18n";
import type { Locale } from "@/lib/content";
import { CloseIcon, GlobeIcon, MenuIcon, WhatsAppIcon } from "./icons";
import { QuoteButton } from "./ActionButtons";

interface Props {
  locale: Locale;
  t: Dict;
  logo: { src: string; width: number; height: number };
  whatsappHref: string;
  /** teléfono tal como se muestra (de content/site.json) */
  phoneDisplay: string;
  /** ruta equivalente en el otro idioma */
  altHref: string;
  /** en páginas internas, las anclas apuntan a la portada */
  anchorBase?: string;
  /** la página tiene su propio cotizador (#cotizar): los botones de cotizar se quedan en ella */
  quoteOnPage?: boolean;
}

export default function Header({ locale, t, logo, whatsappHref, phoneDisplay, altHref, anchorBase = "", quoteOnPage = !anchorBase }: Props) {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 10);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const links = [
    { href: `${anchorBase}#flota`, label: t.nav.fleet },
    { href: `${anchorBase}#aeropuertos`, label: t.nav.airports },
    { href: `${anchorBase}#como-funciona`, label: t.nav.how },
    { href: `${anchorBase}#faq`, label: t.nav.faq },
    { href: `${anchorBase}#contacto`, label: t.nav.contact },
  ];
  const other = locale === "es" ? "en" : "es";

  return (
    <>
    <header
      className={`sticky top-0 z-40 border-b bg-white/95 backdrop-blur transition-shadow ${scrolled ? "border-gray-200 shadow-sm" : "border-transparent"}`}
    >
      <div className="container-x flex h-[72px] items-center justify-between gap-4">
        <Link href={`/${locale}`} className="shrink-0" aria-label={t.nav.home}>
          <Image src={logo.src} alt="CHECK" width={logo.width} height={logo.height} priority className="h-11 w-auto sm:h-12" />
        </Link>

        <nav aria-label={t.nav.mainNav} className="hidden lg:block">
          <ul className="flex items-center gap-7 text-sm font-semibold text-ink">
            {links.map((l) => (
              <li key={l.href}>
                <a href={l.href} className="rounded transition hover:text-brand-600 focus-visible:outline-2 focus-visible:outline-brand-500">
                  {l.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <div className="flex items-center gap-2">
          <Link
            href={altHref}
            hrefLang={other}
            onClick={() => (document.cookie = `lang=${other}; path=/; max-age=31536000; samesite=lax`)}
            className="inline-flex h-11 items-center gap-1.5 rounded-full border border-gray-200 px-3 text-sm font-bold text-ink hover:border-brand-500 hover:text-brand-600"
            aria-label={t.otherLang}
          >
            <GlobeIcon width={16} height={16} />
            {other.toUpperCase()}
          </Link>
          <a href={whatsappHref} target="_blank" rel="noopener noreferrer" className="hidden h-11 items-center gap-2 rounded-full px-3 text-sm font-bold text-brand-600 hover:bg-brand-50 md:inline-flex">
            <WhatsAppIcon /> <span className="hidden xl:inline">{phoneDisplay}</span>
          </a>
          {!quoteOnPage ? (
            <a href={`${anchorBase}#cotizar`} className="btn-lime hidden sm:inline-flex">{t.nav.quote}</a>
          ) : (
            <QuoteButton className="btn-lime hidden sm:inline-flex">{t.nav.quote}</QuoteButton>
          )}
          <button
            type="button"
            className="inline-flex h-11 w-11 items-center justify-center rounded-full text-ink hover:bg-brand-50 lg:hidden"
            aria-expanded={open}
            aria-controls="mobile-menu"
            aria-label={open ? t.nav.close : t.nav.menu}
            onClick={() => setOpen((v) => !v)}
          >
            {open ? <CloseIcon width={24} height={24} /> : <MenuIcon width={24} height={24} />}
          </button>
        </div>
      </div>
    </header>

      {open && (
        <div id="mobile-menu" className="fixed inset-x-0 top-[72px] bottom-0 z-50 overflow-y-auto bg-white lg:hidden">
          <nav aria-label={t.nav.mobileNav} className="container-x py-6">
            <ul className="divide-y divide-gray-100 text-lg font-semibold">
              {links.map((l) => (
                <li key={l.href}>
                  <a href={l.href} onClick={() => setOpen(false)} className="block py-4 hover:text-brand-600">
                    {l.label}
                  </a>
                </li>
              ))}
            </ul>
            <a href={`${quoteOnPage ? "" : anchorBase}#cotizar`} onClick={() => setOpen(false)} className="btn-lime mt-6 w-full">
              {t.hero.cta}
            </a>
            <a href={whatsappHref} target="_blank" rel="noopener noreferrer" className="btn-outline mt-3 w-full">
              <WhatsAppIcon /> WhatsApp
            </a>
          </nav>
        </div>
      )}
    </>
  );
}

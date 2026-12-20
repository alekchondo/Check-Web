"use client";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { getDict, isLocale } from "@/lib/i18n";
import { site } from "@/lib/content";
import { whatsappLink } from "@/lib/quote";
import { WhatsAppIcon } from "@/components/icons";

/** Página 404 propia, en el idioma de la ruta (/es o /en). */
export default function NotFound() {
  const first = usePathname()?.split("/")[1] ?? "";
  const locale = isLocale(first) ? first : "es";
  const t = getDict(locale).notFound;
  return (
    <main className="flex min-h-dvh items-center justify-center bg-brand-50/50 p-4">
      <div className="w-full max-w-md rounded-3xl bg-white p-8 text-center shadow-xl ring-1 ring-gray-200">
        <Link href={`/${locale}`} aria-label={getDict(locale).nav.home}>
          <Image src={site.brand.logo} alt="CHECK" width={site.brand.logoWidth} height={site.brand.logoHeight} className="mx-auto mb-6 h-14 w-auto" priority />
        </Link>
        <p className="font-display text-5xl font-black text-brand-600">404</p>
        <h1 className="mt-3 font-display text-2xl font-extrabold text-ink">{t.title}</h1>
        <p className="mt-3 text-ink-soft">{t.body}</p>
        <div className="mt-6 grid gap-3">
          <Link href={`/${locale}`} className="btn-lime w-full">{t.home}</Link>
          <a href={whatsappLink(undefined, site.contact.whatsapp)} target="_blank" rel="noopener noreferrer" className="btn-outline w-full">
            <WhatsAppIcon /> {t.whatsapp}
          </a>
        </div>
      </div>
    </main>
  );
}

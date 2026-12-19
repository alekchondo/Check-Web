/**
 * Capa de acceso a contenido.
 * Hoy lee archivos JSON de /content (editables sin tocar el código).
 * Cuando exista el panel administrativo, basta con reemplazar estas funciones
 * por consultas a la base de datos: el resto de la aplicación no cambia.
 */
import siteJson from "@/content/site.json";
import vehiclesJson from "@/content/vehicles.json";
import faqJson from "@/content/faq.json";

export type Locale = "es" | "en";
export type Localized = Record<Locale, string>;

export interface City {
  id: string;
  name: string;
  airport: { code: string; name: string };
}

export interface VehicleCategory {
  id: string;
  active: boolean;
  order: number;
  name: string;
  /** modelo de referencia mostrado como "o similar" */
  referenceModel?: string;
  image: string;
  /** null = dato aún no confirmado por CHECK */
  passengers: number | null;
  /** null = dato aún no confirmado por CHECK */
  luggage: number | null;
  transmission: "automatic" | "manual";
  description: Localized;
}

export interface FaqItem {
  id: string;
  active: boolean;
  question: Localized;
  /** null = información oficial pendiente; se remite al asesor */
  answer: Localized | null;
}

export type SiteConfig = typeof siteJson & { cities: City[] };

export const site = siteJson as SiteConfig;

export function getCities(): City[] {
  return site.cities;
}

export function getCity(id: string): City | undefined {
  return site.cities.find((c) => c.id === id);
}

export function getVehicles(): VehicleCategory[] {
  return (vehiclesJson.categories as VehicleCategory[])
    .filter((v) => v.active)
    .sort((a, b) => a.order - b.order);
}

/** Respuestas que se generan desde la flota para que nunca contradigan vehicles.json. */
function autoAnswer(id: string): Localized | null {
  const vs = getVehicles();
  const list = (fn: (v: VehicleCategory) => string | null) => vs.map(fn).filter(Boolean).join(". ");
  if (id === "categories") {
    return {
      es: `${list((v) => `${v.name}${v.referenceModel ? ` (${v.referenceModel} o similar)` : ""}`)}. Los modelos son de referencia; el vehículo exacto lo confirma el asesor.`,
      en: `${list((v) => `${v.name}${v.referenceModel ? ` (${v.referenceModel} or similar)` : ""}`)}. Models are for reference; the exact vehicle is confirmed by the advisor.`,
    };
  }
  if (id === "passengers" && vs.every((v) => v.passengers != null)) {
    return {
      es: `${list((v) => `${v.name}: ${v.passengers} pasajeros`)}.`,
      en: `${list((v) => `${v.name}: ${v.passengers} passengers`)}.`,
    };
  }
  if (id === "luggage" && vs.every((v) => v.luggage != null)) {
    return {
      es: `${list((v) => `${v.name}: ${v.luggage} maletas`)}. Indica tu cantidad de maletas en el cotizador para que el asesor confirme la mejor opción.`,
      en: `${list((v) => `${v.name}: ${v.luggage} bags`)}. Enter your number of bags in the quote form so the advisor can confirm the best option.`,
    };
  }
  return null;
}

export function getFaq(): FaqItem[] {
  return (faqJson.items as FaqItem[])
    .filter((f) => f.active)
    .map((f) => ({ ...f, answer: autoAnswer(f.id) ?? f.answer }));
}

export function getSocialLinks(): { network: string; url: string }[] {
  return Object.entries(site.social)
    .filter(([k, v]) => !k.startsWith("_") && typeof v === "string" && /^https:\/\//.test(v))
    .map(([network, url]) => ({ network, url: url as string }));
}

export function siteUrl(): string {
  // En Vercel, si aún no hay dominio propio configurado, se usa la dirección de producción de Vercel.
  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  return (process.env.NEXT_PUBLIC_SITE_URL || (vercel ? `https://${vercel}` : "http://localhost:3000")).replace(/\/$/, "");
}

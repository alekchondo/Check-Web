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

export function getFaq(): FaqItem[] {
  return (faqJson.items as FaqItem[]).filter((f) => f.active);
}

export function getSocialLinks(): { network: string; url: string }[] {
  return Object.entries(site.social)
    .filter(([k, v]) => !k.startsWith("_") && typeof v === "string" && /^https:\/\//.test(v))
    .map(([network, url]) => ({ network, url: url as string }));
}

export function siteUrl(): string {
  return (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, "");
}

/**
 * Lógica compartida (cliente y servidor) del cotizador:
 * esquema de validación y construcción del mensaje de WhatsApp.
 * IMPORTANTE: aquí no existe ningún cálculo de precios, por decisión comercial de CHECK.
 */
import { z } from "zod";

export const CITY_IDS = ["orlando", "miami", "fort-lauderdale"] as const;
export const AIRPORT_CODES = ["MCO", "MIA", "FLL"] as const;

const dateStr = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "date");
const timeStr = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "time");
const clean = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    // elimina caracteres de control para evitar inyección en mensajes/registros
    .transform((s) => s.replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " "));

/** Número obligatorio: un campo vacío cuenta como faltante (no como 0). */
const requiredNumber = (min: number, max: number) =>
  z.preprocess(
    (v) => (v === "" || v === null || v === undefined ? undefined : v),
    z.coerce.number().int().min(min).max(max),
  );

export const quoteSchema = z
  .object({
    pickupCity: z.enum(CITY_IDS),
    pickupAirport: z.enum(AIRPORT_CODES),
    pickupDate: dateStr,
    pickupTime: timeStr,
    returnCity: z.enum(CITY_IDS),
    returnAirport: z.enum(AIRPORT_CODES),
    returnDate: dateStr,
    returnTime: timeStr,
    passengers: requiredNumber(1, 30),
    luggage: requiredNumber(0, 40),
    category: clean(40).optional().default(""),
    name: clean(80).pipe(z.string().min(2)),
    contact: clean(120).optional().default(""),
    flight: clean(20)
      .optional()
      .default("")
      .refine((v) => v === "" || /^[A-Za-z0-9 -]{2,10}$/.test(v), "flight"),
  })
  .refine((q) => `${q.returnDate}T${q.returnTime}` > `${q.pickupDate}T${q.pickupTime}`, {
    path: ["returnDate"],
    message: "returnAfterPickup",
  });

export type QuoteInput = z.input<typeof quoteSchema>;
export type Quote = z.output<typeof quoteSchema>;

export const CITY_NAMES: Record<string, string> = {
  orlando: "Orlando",
  miami: "Miami",
  "fort-lauderdale": "Fort Lauderdale",
};

export const AIRPORT_BY_CITY: Record<string, string> = {
  orlando: "MCO",
  miami: "MIA",
  "fort-lauderdale": "FLL",
};

export const AIRPORT_NAMES: Record<string, string> = {
  MCO: "Orlando International Airport (MCO)",
  MIA: "Miami International Airport (MIA)",
  FLL: "Fort Lauderdale-Hollywood International Airport (FLL)",
};

/** Formato de fecha legible, sin depender de la zona horaria del navegador. */
export function formatDate(iso: string, locale: "es" | "en"): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!m) return iso;
  const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
  return d.toLocaleDateString(locale === "es" ? "es-ES" : "en-US", {
    timeZone: "UTC",
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function formatTime(t: string, locale: "es" | "en"): string {
  const m = /^(\d{2}):(\d{2})$/.exec(t);
  if (!m) return t;
  if (locale === "es") return `${m[1]}:${m[2]}`;
  const h = +m[1];
  return `${((h + 11) % 12) + 1}:${m[2]} ${h < 12 ? "AM" : "PM"}`;
}

/** Datos parciales: el asistente puede no tener todos los campos. */
export type QuoteDraft = Partial<{
  [K in keyof Quote]: Quote[K] | null;
}>;

/**
 * Construye el texto del mensaje de WhatsApp.
 * Solo incluye los campos que el visitante proporcionó (nunca campos vacíos).
 */
export function buildWhatsAppMessage(q: QuoteDraft, locale: "es" | "en"): string {
  const L =
    locale === "es"
      ? {
          hi: "¡Hola, CHECK! Me gustaría recibir una cotización para alquilar un vehículo.",
          intro: "Estos son los detalles de mi viaje:",
          name: "Nombre",
          pCity: "Ciudad de recogida",
          pAir: "Aeropuerto de recogida",
          pDate: "Fecha de recogida",
          pTime: "Hora de recogida",
          rCity: "Ciudad de devolución",
          rAir: "Aeropuerto de devolución",
          rDate: "Fecha de devolución",
          rTime: "Hora de devolución",
          pax: "Pasajeros",
          bags: "Maletas",
          cat: "Categoría de vehículo",
          flight: "Número de vuelo",
          contact: "Contacto",
          ask: "Me gustaría conocer la disponibilidad y el precio correspondiente.",
          thanks: "¡Muchas gracias!",
        }
      : {
          hi: "Hello, CHECK! I would like to get a quote to rent a vehicle.",
          intro: "These are my trip details:",
          name: "Name",
          pCity: "Pick-up city",
          pAir: "Pick-up airport",
          pDate: "Pick-up date",
          pTime: "Pick-up time",
          rCity: "Return city",
          rAir: "Return airport",
          rDate: "Return date",
          rTime: "Return time",
          pax: "Passengers",
          bags: "Bags",
          cat: "Vehicle category",
          flight: "Flight number",
          contact: "Contact",
          ask: "I would like to know the availability and the corresponding price.",
          thanks: "Thank you very much!",
        };

  const rows: [string, string | number | null | undefined][] = [
    [L.name, q.name],
    [L.pCity, q.pickupCity ? CITY_NAMES[q.pickupCity] : null],
    [L.pAir, q.pickupAirport ? AIRPORT_NAMES[q.pickupAirport] : null],
    [L.pDate, q.pickupDate ? formatDate(q.pickupDate, locale) : null],
    [L.pTime, q.pickupTime ? formatTime(q.pickupTime, locale) : null],
    [L.rCity, q.returnCity ? CITY_NAMES[q.returnCity] : null],
    [L.rAir, q.returnAirport ? AIRPORT_NAMES[q.returnAirport] : null],
    [L.rDate, q.returnDate ? formatDate(q.returnDate, locale) : null],
    [L.rTime, q.returnTime ? formatTime(q.returnTime, locale) : null],
    [L.pax, q.passengers],
    [L.bags, q.luggage],
    [L.cat, q.category],
    [L.flight, q.flight],
    [L.contact, q.contact],
  ];

  const lines = rows
    .filter(([, v]) => v !== null && v !== undefined && String(v).trim() !== "")
    .map(([k, v]) => `${k}: ${v}`);

  return [L.hi, "", L.intro, ...lines, "", L.ask, L.thanks].join("\n");
}

export const WHATSAPP_NUMBER = "13218886390";

export function whatsappLink(message?: string, number = WHATSAPP_NUMBER): string {
  return message
    ? `https://wa.me/${number}?text=${encodeURIComponent(message)}`
    : `https://wa.me/${number}`;
}

/** Esquema tolerante para solicitudes parciales (asistente virtual). */
export const draftSchema = z.object({
  pickupCity: z.enum(CITY_IDS).nullish(),
  pickupAirport: z.enum(AIRPORT_CODES).nullish(),
  pickupDate: dateStr.nullish(),
  pickupTime: timeStr.nullish(),
  returnCity: z.enum(CITY_IDS).nullish(),
  returnAirport: z.enum(AIRPORT_CODES).nullish(),
  returnDate: dateStr.nullish(),
  returnTime: timeStr.nullish(),
  passengers: z.coerce.number().int().min(1).max(30).nullish(),
  luggage: z.coerce.number().int().min(0).max(40).nullish(),
  category: clean(40).nullish(),
  name: clean(80).nullish(),
  contact: clean(120).nullish(),
  flight: clean(20).nullish(),
});

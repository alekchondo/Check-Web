/** Reglas comerciales aplicadas a TODA respuesta de la IA antes de mostrarla. */
export type Locale = "es" | "en";

// Bloqueo de seguridad: si la respuesta menciona precios o montos, se reemplaza.
const PRICE_RE = /(US?\$|\$\s?\d|€\s?\d|\d[\d.,]*\s?(usd|dólares|dolares|dollars|euros|eur)\b|\b(tarifa|precio|price|rate)\s+(de|of|is|es)\s+\$?\d)/i;
const GUARANTEE_RE = /\b(reserva (está )?confirmada|booking (is )?confirmed|garantizamos (la )?disponibilidad|guaranteed availability|tenemos disponibilidad|we have availability)\b/i;

export function sanitizeReply(text: string, locale: Locale): string {
  if (PRICE_RE.test(text) || GUARANTEE_RE.test(text)) {
    return locale === "es"
      ? "No puedo dar precios ni confirmar disponibilidad o reservas: eso lo confirma siempre un asesor real de CHECK. Con gusto preparo tu solicitud para enviarla por WhatsApp."
      : "I can't give prices or confirm availability or bookings: a real CHECK advisor always confirms those. I'm happy to prepare your request to send via WhatsApp.";
  }
  return text;
}


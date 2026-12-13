"use client";
/** Eventos de interfaz: permiten que botones de cualquier sección preseleccionen el cotizador o abran el asistente. */
export type QuotePreset = { category?: string; city?: string };

export function openQuote(preset: QuotePreset = {}) {
  window.dispatchEvent(new CustomEvent<QuotePreset>("check:quote", { detail: preset }));
  document.getElementById("cotizar")?.scrollIntoView({ behavior: "smooth", block: "start" });
}

export function openAssistant() {
  window.dispatchEvent(new Event("check:assistant"));
}

/** Registra la solicitud en el servidor sin bloquear la apertura de WhatsApp. */
export function logLead(payload: { source: "form" | "assistant"; locale: string; data: unknown; hp?: string; t?: number }) {
  try {
    void fetch("/api/leads", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      keepalive: true,
    }).catch(() => {});
  } catch {
    /* el registro nunca debe impedir el contacto por WhatsApp */
  }
}

"use client";
import { openAssistant, openQuote, type QuotePreset } from "@/lib/events";
import type { ReactNode } from "react";

/** Botón que lleva al cotizador (con preselección opcional). Funciona como ancla sin JavaScript. */
export function QuoteButton({ preset, className, children, ariaLabel }: { preset?: QuotePreset; className?: string; children: ReactNode; ariaLabel?: string }) {
  return (
    <a
      href="#cotizar"
      aria-label={ariaLabel}
      className={className}
      onClick={(e) => {
        e.preventDefault();
        openQuote(preset);
      }}
    >
      {children}
    </a>
  );
}

export function AssistantButton({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <button type="button" className={className} onClick={() => openAssistant()}>
      {children}
    </button>
  );
}

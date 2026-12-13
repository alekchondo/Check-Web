/**
 * Motor de recomendación DETERMINISTA.
 * Solo usa capacidades configuradas por CHECK (content/vehicles.json).
 * Si las capacidades no están configuradas, NO recomienda por tamaño: remite al asesor.
 * La IA nunca decide capacidades; solo comunica el resultado de esta función.
 */
import type { VehicleCategory } from "./content";

export type Recommendation =
  | { status: "match"; category: VehicleCategory; alternatives: VehicleCategory[] }
  | { status: "preferred"; category: VehicleCategory }
  | { status: "preferred_too_small"; category: VehicleCategory; suggested: VehicleCategory | null }
  | { status: "no_fit" }
  | { status: "unconfigured" }
  | { status: "insufficient_data" };

function fits(v: VehicleCategory, pax: number, bags: number): boolean | null {
  if (v.passengers == null || v.luggage == null) return null;
  return v.passengers >= pax && v.luggage >= bags;
}

export function recommend(
  vehicles: VehicleCategory[],
  passengers: number | null | undefined,
  luggage: number | null | undefined,
  preferredId?: string | null,
): Recommendation {
  const preferred = preferredId
    ? vehicles.find((v) => v.id === preferredId || v.name.toLowerCase() === preferredId.toLowerCase())
    : undefined;

  if (passengers == null || luggage == null) {
    return preferred ? { status: "preferred", category: preferred } : { status: "insufficient_data" };
  }

  const configured = vehicles.filter((v) => v.passengers != null && v.luggage != null);
  if (configured.length === 0) {
    return preferred ? { status: "preferred", category: preferred } : { status: "unconfigured" };
  }

  // la opción más pequeña que cumple (menos asientos sobrantes, luego menos espacio sobrante)
  const fitting = configured
    .filter((v) => fits(v, passengers, luggage))
    .sort(
      (a, b) =>
        a.passengers! - b.passengers! || a.luggage! - b.luggage! || a.order - b.order,
    );

  if (preferred) {
    const ok = fits(preferred, passengers, luggage);
    if (ok === false) {
      return { status: "preferred_too_small", category: preferred, suggested: fitting[0] ?? null };
    }
    return { status: "preferred", category: preferred };
  }

  if (fitting.length === 0) return { status: "no_fit" };
  return { status: "match", category: fitting[0], alternatives: fitting.slice(1, 3) };
}

/** Explicación breve y verificable (basada solo en datos configurados). */
export function explainRecommendation(r: Recommendation, pax: number | null | undefined, bags: number | null | undefined, locale: "es" | "en"): string {
  const es = locale === "es";
  switch (r.status) {
    case "match":
      return es
        ? `Para ${pax} pasajero(s) y ${bags} maleta(s), ${r.category.name} es la categoría más ajustada según las capacidades publicadas por CHECK (${r.category.passengers} pasajeros, ${r.category.luggage} maletas).`
        : `For ${pax} passenger(s) and ${bags} bag(s), ${r.category.name} is the best fit based on CHECK's published capacities (${r.category.passengers} passengers, ${r.category.luggage} bags).`;
    case "preferred":
      return es
        ? `Elegiste ${r.category.name}. Un asesor confirmará que se ajusta a tu grupo y equipaje.`
        : `You chose ${r.category.name}. An advisor will confirm it suits your group and luggage.`;
    case "preferred_too_small":
      return es
        ? `Según las capacidades publicadas, ${r.category.name} podría quedarse corta para ${pax} pasajero(s) y ${bags} maleta(s).${r.suggested ? ` Te sugerimos considerar ${r.suggested.name}.` : ""} Un asesor te ayudará a decidir.`
        : `Based on published capacities, ${r.category.name} may be too small for ${pax} passenger(s) and ${bags} bag(s).${r.suggested ? ` Consider ${r.suggested.name}.` : ""} An advisor will help you decide.`;
    case "no_fit":
      return es
        ? "Tu grupo supera la capacidad publicada de una sola categoría. Un asesor te propondrá la mejor solución (por ejemplo, más de un vehículo)."
        : "Your group exceeds the published capacity of a single category. An advisor will suggest the best solution (for example, more than one vehicle).";
    case "unconfigured":
      return es
        ? "Un asesor de CHECK te recomendará la categoría ideal según tu número de pasajeros y maletas."
        : "A CHECK advisor will recommend the ideal category based on your passengers and luggage.";
    case "insufficient_data":
      return es
        ? "Indica pasajeros y maletas para orientarte mejor."
        : "Tell us passengers and bags so we can guide you better.";
  }
}

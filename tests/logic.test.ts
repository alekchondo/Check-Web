import { test } from "node:test";
import assert from "node:assert/strict";
import { buildWhatsAppMessage, quoteSchema, whatsappLink } from "../lib/quote.ts";
import { recommend } from "../lib/recommend.ts";
import { sanitizeReply } from "../lib/guardrails.ts";

const valid = {
  pickupCity: "orlando", pickupAirport: "MCO", pickupDate: "2027-01-20", pickupTime: "14:30",
  returnCity: "miami", returnAirport: "MIA", returnDate: "2027-01-27", returnTime: "10:00",
  passengers: "4", luggage: "3", category: "SUV", name: "Ana Pérez", contact: "", flight: "AA1234",
};

test("quoteSchema acepta datos válidos y convierte números", () => {
  const r = quoteSchema.parse(valid);
  assert.equal(r.passengers, 4);
  assert.equal(r.luggage, 3);
});

test("quoteSchema exige maletas y pasajeros: vacío no cuenta como 0", () => {
  assert.equal(quoteSchema.safeParse({ ...valid, luggage: "" }).success, false);
  assert.equal(quoteSchema.safeParse({ ...valid, passengers: "" }).success, false);
  assert.equal(quoteSchema.parse({ ...valid, luggage: "0" }).luggage, 0);
});

test("quoteSchema rechaza devolución anterior a la recogida", () => {
  const r = quoteSchema.safeParse({ ...valid, returnDate: "2027-01-19" });
  assert.equal(r.success, false);
});

test("quoteSchema rechaza aeropuertos y ciudades fuera de servicio", () => {
  assert.equal(quoteSchema.safeParse({ ...valid, pickupAirport: "TPA" }).success, false);
  assert.equal(quoteSchema.safeParse({ ...valid, pickupCity: "tampa" }).success, false);
});

test("quoteSchema limpia caracteres de control", () => {
  const r = quoteSchema.parse({ ...valid, name: "Ana\u0000\nPérez" });
  assert.equal(r.name, "Ana Pérez");
});

test("mensaje de WhatsApp incluye los datos reales y omite campos vacíos", () => {
  const q = quoteSchema.parse(valid);
  const m = buildWhatsAppMessage(q, "es");
  assert.match(m, /^¡Hola, CHECK! Me gustaría recibir una cotización/);
  assert.match(m, /Nombre: Ana Pérez/);
  assert.match(m, /Aeropuerto de recogida: Orlando International Airport \(MCO\)/);
  assert.match(m, /Aeropuerto de devolución: Miami International Airport \(MIA\)/);
  assert.match(m, /Pasajeros: 4/);
  assert.match(m, /Número de vuelo: AA1234/);
  assert.doesNotMatch(m, /Contacto:/); // vacío => no aparece
  assert.doesNotMatch(m, /\$|USD|precio:/i);
  assert.match(m, /Me gustaría conocer la disponibilidad y el precio correspondiente\./);
});

test("mensaje en inglés", () => {
  const m = buildWhatsAppMessage(quoteSchema.parse(valid), "en");
  assert.match(m, /Pick-up time: 2:30 PM/);
});

test("enlace de WhatsApp usa el número oficial y codifica el texto", () => {
  const l = whatsappLink("Hola & adiós\nlínea");
  assert.ok(l.startsWith("https://wa.me/13218886390?text="));
  assert.ok(l.includes("%26") && l.includes("%0A"));
});

const base = { active: true, image: "", transmission: "automatic" as const, description: { es: "", en: "" } };
const unconfigured = [
  { ...base, id: "midsize", order: 1, name: "Midsize", passengers: null, luggage: null },
  { ...base, id: "suv", order: 2, name: "SUV", passengers: null, luggage: null },
];

test("sin capacidades configuradas NO recomienda por tamaño (no inventa)", () => {
  assert.equal(recommend(unconfigured, 2, 1).status, "unconfigured");
});

test("con capacidades configuradas elige la categoría más ajustada", () => {
  const fleet = [
    { ...base, id: "midsize", order: 1, name: "Midsize", passengers: 5, luggage: 2 },
    { ...base, id: "suv", order: 2, name: "SUV", passengers: 7, luggage: 4 },
    { ...base, id: "maxivan", order: 3, name: "Maxivan", passengers: 15, luggage: 10 },
  ];
  const r1 = recommend(fleet, 2, 1);
  assert.equal(r1.status === "match" && r1.category.name, "Midsize");
  const r2 = recommend(fleet, 6, 4);
  assert.equal(r2.status === "match" && r2.category.name, "SUV");
  const r3 = recommend(fleet, 12, 8);
  assert.equal(r3.status === "match" && r3.category.name, "Maxivan");
  assert.equal(recommend(fleet, 20, 2).status, "no_fit");
  const r4 = recommend(fleet, 6, 4, "midsize");
  assert.equal(r4.status, "preferred_too_small");
});

test("guardarraíl bloquea precios y garantías en respuestas de IA", () => {
  assert.notEqual(sanitizeReply("El SUV cuesta $45 por día", "es"), "El SUV cuesta $45 por día");
  assert.notEqual(sanitizeReply("It's about 50 USD a day", "en"), "It's about 50 USD a day");
  assert.notEqual(sanitizeReply("Tu reserva está confirmada", "es"), "Tu reserva está confirmada");
  const ok = "¡Perfecto! ¿Cuántas maletas llevarán?";
  assert.equal(sanitizeReply(ok, "es"), ok);
});

test("capacidades oficiales: recomendaciones esperadas", async () => {
  const data = (await import("../content/vehicles.json", { with: { type: "json" } })).default as { categories: any[] };
  const fleet = data.categories.filter((v) => v.active);
  const pick = (p: number, b: number) => { const r = recommend(fleet, p, b); return r.status === "match" ? r.category.name : r.status; };
  assert.equal(pick(2, 1), "Midsize");      // pareja con poco equipaje
  assert.equal(pick(5, 3), "SUV");          // familia de 5
  assert.equal(pick(6, 4), "SUV Full Size");
  assert.equal(pick(4, 5), "Minivan");      // mucho equipaje
  assert.equal(pick(8, 6), "Minivan");
  assert.equal(pick(12, 8), "Maxivan");     // grupo numeroso
  assert.equal(pick(16, 2), "no_fit");      // excede una sola categoría
});

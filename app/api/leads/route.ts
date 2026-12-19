import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { quoteSchema, draftSchema } from "@/lib/quote";
import { getLeadStore, hashIp } from "@/lib/db";
import { clientIp, rateLimit, readJson, sameOrigin } from "@/lib/security";
import { getVehicles } from "@/lib/content";
import { adminEnabled } from "@/lib/admin-auth";

export const runtime = "nodejs";

const envelope = z.object({
  source: z.enum(["form", "assistant"]),
  locale: z.enum(["es", "en"]),
  data: z.unknown(),
  hp: z.string().optional(), // honeypot: los humanos lo dejan vacío
  t: z.number().optional(), // milisegundos desde que se mostró el formulario
});

export async function POST(req: NextRequest) {
  // Sin panel (ADMIN_TOKEN) no se guardan datos de visitantes: el cliente continúa a WhatsApp igual.
  if (!adminEnabled()) return NextResponse.json({ ok: true, stored: false });
  if (!sameOrigin(req)) return NextResponse.json({ ok: false, error: "forbidden" }, { status: 403 });

  const ip = clientIp(req);
  if (!rateLimit(`lead:${ip ?? "unknown"}`, 10, 10 * 60_000)) {
    return NextResponse.json({ ok: false, error: "rate_limited" }, { status: 429 });
  }

  let body: z.infer<typeof envelope>;
  try {
    body = envelope.parse(await readJson(req));
  } catch {
    return NextResponse.json({ ok: false, error: "bad_request" }, { status: 400 });
  }

  // Bots: honeypot relleno o envío instantáneo. Se responde OK sin guardar.
  if ((body.hp && body.hp.length > 0) || (body.source === "form" && (body.t ?? 0) < 1500)) {
    return NextResponse.json({ ok: true });
  }

  const parsed = body.source === "form" ? quoteSchema.safeParse(body.data) : draftSchema.safeParse(body.data);
  if (!parsed.success) {
    return NextResponse.json({ ok: false, error: "invalid", issues: parsed.error.issues.map((i) => i.path.join(".")) }, { status: 422 });
  }
  const d = parsed.data;

  const validCategories = getVehicles().map((v) => v.name);
  const category = d.category && validCategories.includes(d.category) ? d.category : null;

  try {
    const rec = await getLeadStore().insert({
      source: body.source,
      locale: body.locale,
      name: d.name || null,
      contact: d.contact || null,
      pickupCity: d.pickupCity ?? null,
      pickupAirport: d.pickupAirport ?? null,
      pickupDate: d.pickupDate ?? null,
      pickupTime: d.pickupTime ?? null,
      returnCity: d.returnCity ?? null,
      returnAirport: d.returnAirport ?? null,
      returnDate: d.returnDate ?? null,
      returnTime: d.returnTime ?? null,
      passengers: d.passengers ?? null,
      luggage: d.luggage ?? null,
      category,
      flight: d.flight || null,
      ipHash: hashIp(ip),
    });
    return NextResponse.json({ ok: true, id: rec.id });
  } catch (err) {
    console.error("lead_store_error", err);
    // El registro es secundario: el cliente igual continúa a WhatsApp.
    return NextResponse.json({ ok: false, error: "store_failed" }, { status: 500 });
  }
}

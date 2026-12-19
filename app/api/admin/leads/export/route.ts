import { NextRequest, NextResponse } from "next/server";
import { getLeadStore, type LeadRecord } from "@/lib/db";
import { isAdminRequest } from "@/lib/admin-auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const COLS: [keyof LeadRecord, string][] = [
  ["createdAt", "Fecha"], ["status", "Estado"], ["source", "Origen"], ["locale", "Idioma"],
  ["name", "Nombre"], ["contact", "Contacto"], ["pickupCity", "Ciudad recogida"], ["pickupAirport", "Aeropuerto recogida"],
  ["pickupDate", "Fecha recogida"], ["pickupTime", "Hora recogida"], ["returnCity", "Ciudad devolución"],
  ["returnAirport", "Aeropuerto devolución"], ["returnDate", "Fecha devolución"], ["returnTime", "Hora devolución"],
  ["passengers", "Pasajeros"], ["luggage", "Maletas"], ["category", "Categoría"], ["flight", "Vuelo"], ["notes", "Notas"],
];

function cell(v: unknown): string {
  let s = v == null ? "" : String(v);
  // evita que Excel ejecute fórmulas escritas por un visitante (inyección CSV)
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return `"${s.replace(/"/g, '""')}"`;
}

/** Descarga todas las solicitudes en CSV (se abre en Excel o Google Sheets). */
export async function GET(req: NextRequest) {
  if (!isAdminRequest(req)) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const { items } = await getLeadStore().list({ limit: 100_000, offset: 0 });
  const lines = [COLS.map(([, h]) => cell(h)).join(","), ...items.map((r) => COLS.map(([k]) => cell(r[k])).join(","))];
  const date = new Date().toISOString().slice(0, 10);
  return new NextResponse("﻿" + lines.join("\r\n"), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="solicitudes-check-${date}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}

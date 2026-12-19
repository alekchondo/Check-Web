import { NextRequest, NextResponse } from "next/server";
import { getLeadStore, LEAD_STATUSES, type LeadStatus } from "@/lib/db";
import { adminEnabled, isAdminRequest } from "@/lib/admin-auth";
import { clientIp, rateLimit } from "@/lib/security";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Lista de solicitudes registradas.
 * GET /api/admin/leads?limit=50&offset=0&status=new&q=texto
 * Acceso: sesión del panel (/admin) o "Authorization: Bearer <ADMIN_TOKEN>".
 */
export async function GET(req: NextRequest) {
  if (!adminEnabled()) return NextResponse.json({ error: "disabled" }, { status: 404 });
  if (!rateLimit(`admin:${clientIp(req) ?? "unknown"}`, 120, 60_000)) {
    return NextResponse.json({ error: "rate_limited" }, { status: 429 });
  }
  if (!isAdminRequest(req)) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const sp = req.nextUrl.searchParams;
  const limit = Math.min(Math.max(Number(sp.get("limit")) || 50, 1), 200);
  const offset = Math.max(Number(sp.get("offset")) || 0, 0);
  const st = sp.get("status");
  const status = st && (LEAD_STATUSES as readonly string[]).includes(st) ? (st as LeadStatus) : undefined;
  const q = (sp.get("q") || "").slice(0, 80);
  const store = getLeadStore();
  return NextResponse.json(
    { ...(await store.list({ limit, offset, status, q })), counts: await store.counts() },
    { headers: { "Cache-Control": "no-store" } },
  );
}

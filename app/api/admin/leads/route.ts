import { NextRequest, NextResponse } from "next/server";
import { getLeadStore } from "@/lib/db";
import { clientIp, rateLimit, safeEqual } from "@/lib/security";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Consulta de solicitudes registradas (base del futuro panel administrativo).
 * GET /api/admin/leads?limit=50&offset=0   Authorization: Bearer <ADMIN_TOKEN>
 */
export async function GET(req: NextRequest) {
  const token = process.env.ADMIN_TOKEN || "";
  if (token.length < 32) return NextResponse.json({ error: "disabled" }, { status: 404 });

  if (!rateLimit(`admin:${clientIp(req) ?? "unknown"}`, 30, 60_000)) {
    return NextResponse.json({ error: "rate_limited" }, { status: 429 });
  }
  const auth = req.headers.get("authorization") || "";
  const given = auth.startsWith("Bearer ") ? auth.slice(7) : "";
  if (!given || !safeEqual(given, token)) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const limit = Math.min(Math.max(Number(req.nextUrl.searchParams.get("limit")) || 50, 1), 200);
  const offset = Math.max(Number(req.nextUrl.searchParams.get("offset")) || 0, 0);
  return NextResponse.json(getLeadStore().list({ limit, offset }), {
    headers: { "Cache-Control": "no-store" },
  });
}

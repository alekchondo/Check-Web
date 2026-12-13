import { NextRequest, NextResponse } from "next/server";
import { ADMIN_COOKIE, adminEnabled, checkPassword, createSession } from "@/lib/admin-auth";
import { clientIp, failureLimiter, readJson, sameOrigin } from "@/lib/security";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  if (!adminEnabled()) return NextResponse.json({ error: "disabled" }, { status: 404 });
  if (!sameOrigin(req)) return NextResponse.json({ error: "forbidden" }, { status: 403 });
  // máximo 5 intentos FALLIDOS cada 15 minutos por IP (protección contra adivinar la contraseña)
  const limiter = failureLimiter(`admin-login:${clientIp(req) ?? "unknown"}`, 5, 15 * 60_000);
  if (limiter.blocked()) {
    return NextResponse.json({ error: "rate_limited" }, { status: 429 });
  }
  let password = "";
  try {
    const body = (await readJson(req, 2048)) as { password?: unknown };
    password = typeof body.password === "string" ? body.password : "";
  } catch {
    return NextResponse.json({ error: "bad_request" }, { status: 400 });
  }
  if (!checkPassword(password)) {
    limiter.fail();
    await new Promise((r) => setTimeout(r, 400));
    return NextResponse.json({ error: "invalid" }, { status: 401 });
  }
  limiter.reset();
  const s = createSession();
  const res = NextResponse.json({ ok: true });
  res.cookies.set(ADMIN_COOKIE, s.value, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production" && req.nextUrl.protocol === "https:",
    sameSite: "strict",
    path: "/",
    maxAge: s.maxAge,
  });
  return res;
}

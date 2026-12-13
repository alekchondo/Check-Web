import "server-only";
import crypto from "node:crypto";
import { cookies } from "next/headers";
import type { NextRequest } from "next/server";
import { safeEqual } from "./security";

export const ADMIN_COOKIE = "check_admin";
const SESSION_HOURS = 12;

function token(): string {
  return process.env.ADMIN_TOKEN || "";
}

/** El panel solo existe si hay una contraseña robusta configurada en el servidor. */
export function adminEnabled(): boolean {
  return token().length >= 32;
}

function sign(payload: string): string {
  return crypto.createHmac("sha256", token()).update(`check-admin:${payload}`).digest("hex");
}

/** Sesión firmada (no guarda la contraseña en el navegador). Caduca a las 12 horas. */
export function createSession(): { value: string; maxAge: number } {
  const exp = Date.now() + SESSION_HOURS * 3600_000;
  return { value: `${exp}.${sign(String(exp))}`, maxAge: SESSION_HOURS * 3600 };
}

export function verifySession(value: string | undefined | null): boolean {
  if (!value || !adminEnabled()) return false;
  const [exp, sig] = value.split(".");
  if (!exp || !sig || !/^\d+$/.test(exp) || Number(exp) < Date.now()) return false;
  return safeEqual(sig, sign(exp));
}

export function checkPassword(given: string): boolean {
  return adminEnabled() && given.length > 0 && safeEqual(given, token());
}

/** Acceso por cookie de sesión (panel) o por "Authorization: Bearer" (integraciones). */
export function isAdminRequest(req: NextRequest): boolean {
  if (!adminEnabled()) return false;
  const auth = req.headers.get("authorization") || "";
  if (auth.startsWith("Bearer ") && safeEqual(auth.slice(7), token())) return true;
  return verifySession(req.cookies.get(ADMIN_COOKIE)?.value);
}

export async function isAdminSession(): Promise<boolean> {
  const jar = await cookies();
  return verifySession(jar.get(ADMIN_COOKIE)?.value);
}

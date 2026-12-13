import "server-only";
import type { NextRequest } from "next/server";
import crypto from "node:crypto";

/** Límite de solicitudes en memoria (ventana deslizante simple) por clave. */
const buckets = new Map<string, number[]>();

export function rateLimit(key: string, max: number, windowMs: number): boolean {
  const now = Date.now();
  const hits = (buckets.get(key) || []).filter((t) => now - t < windowMs);
  if (hits.length >= max) {
    buckets.set(key, hits);
    return false;
  }
  hits.push(now);
  buckets.set(key, hits);
  if (buckets.size > 10_000) {
    for (const [k, v] of buckets) if (v.every((t) => now - t > windowMs)) buckets.delete(k);
  }
  return true;
}

/** Como rateLimit, pero separando la consulta del registro: solo se cuentan los intentos fallidos. */
export function failureLimiter(key: string, max: number, windowMs: number) {
  const recent = () => (buckets.get(key) || []).filter((t) => Date.now() - t < windowMs);
  return {
    blocked: () => recent().length >= max,
    fail: () => buckets.set(key, [...recent(), Date.now()]),
    reset: () => buckets.delete(key),
  };
}

export function clientIp(req: NextRequest): string | null {
  const fwd = req.headers.get("x-forwarded-for");
  if (fwd) return fwd.split(",")[0].trim();
  return req.headers.get("x-real-ip");
}

/** Rechaza peticiones que no provengan del propio sitio (protección CSRF básica). */
export function sameOrigin(req: NextRequest): boolean {
  const origin = req.headers.get("origin");
  if (!origin) return false;
  try {
    const o = new URL(origin);
    const host = req.headers.get("x-forwarded-host") || req.headers.get("host");
    return o.host === host;
  } catch {
    return false;
  }
}

export function safeEqual(a: string, b: string): boolean {
  const ha = crypto.createHash("sha256").update(a).digest();
  const hb = crypto.createHash("sha256").update(b).digest();
  return crypto.timingSafeEqual(ha, hb);
}

export const JSON_LIMIT_BYTES = 16 * 1024;

export async function readJson(req: NextRequest, limit = JSON_LIMIT_BYTES): Promise<unknown> {
  const len = Number(req.headers.get("content-length") || 0);
  if (len > limit) throw new Error("too_large");
  const text = await req.text();
  if (text.length > limit) throw new Error("too_large");
  return JSON.parse(text);
}

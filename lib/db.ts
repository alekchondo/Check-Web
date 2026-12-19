import "server-only";
/**
 * Registro de solicitudes (leads).
 * - En producción (Vercel): Vercel Blob privado, si existe BLOB_READ_WRITE_TOKEN
 *   (una solicitud = un archivo JSON en leads/).
 * - Alternativa: Upstash Redis por su API REST, si existen
 *   KV_REST_API_URL + KV_REST_API_TOKEN (o UPSTASH_REDIS_REST_URL + UPSTASH_REDIS_REST_TOKEN).
 * - En local: SQLite embebido (node:sqlite) en data/check.db.
 */
import { DatabaseSync } from "node:sqlite";
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { get as blobGet, list as blobList, put as blobPut } from "@vercel/blob";

export interface LeadRecord {
  id: string;
  createdAt: string;
  source: "form" | "assistant";
  locale: string;
  name: string | null;
  contact: string | null;
  pickupCity: string | null;
  pickupAirport: string | null;
  pickupDate: string | null;
  pickupTime: string | null;
  returnCity: string | null;
  returnAirport: string | null;
  returnDate: string | null;
  returnTime: string | null;
  passengers: number | null;
  luggage: number | null;
  category: string | null;
  flight: string | null;
  status: LeadStatus;
  notes: string | null;
  updatedAt: string | null;
  ipHash?: string | null;
}

export const LEAD_STATUSES = ["new", "contacted", "quoted", "booked", "closed"] as const;
export type LeadStatus = (typeof LEAD_STATUSES)[number];

export interface LeadQuery {
  limit: number;
  offset: number;
  status?: LeadStatus;
  q?: string;
}

export type NewLead = Omit<LeadRecord, "id" | "createdAt" | "status" | "notes" | "updatedAt">;

export interface LeadStore {
  insert(lead: NewLead): Promise<LeadRecord>;
  list(opts: LeadQuery): Promise<{ total: number; items: LeadRecord[] }>;
  counts(): Promise<Record<LeadStatus, number>>;
  update(id: string, patch: { status?: LeadStatus; notes?: string | null }): Promise<LeadRecord | null>;
}

function emptyCounts() {
  return Object.fromEntries(LEAD_STATUSES.map((s) => [s, 0])) as Record<LeadStatus, number>;
}

const COLUMNS = [
  "id", "createdAt", "source", "locale", "name", "contact", "pickupCity", "pickupAirport",
  "pickupDate", "pickupTime", "returnCity", "returnAirport", "returnDate", "returnTime",
  "passengers", "luggage", "category", "flight", "status", "notes", "updatedAt", "ipHash",
] as const;

class SqliteLeadStore implements LeadStore {
  private db: DatabaseSync;
  constructor(file: string) {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    this.db = new DatabaseSync(file);
    this.db.exec(`
      PRAGMA journal_mode = WAL;
      CREATE TABLE IF NOT EXISTS leads (
        id TEXT PRIMARY KEY,
        createdAt TEXT NOT NULL,
        source TEXT NOT NULL,
        locale TEXT NOT NULL,
        name TEXT, contact TEXT,
        pickupCity TEXT, pickupAirport TEXT, pickupDate TEXT, pickupTime TEXT,
        returnCity TEXT, returnAirport TEXT, returnDate TEXT, returnTime TEXT,
        passengers INTEGER, luggage INTEGER, category TEXT, flight TEXT,
        status TEXT NOT NULL DEFAULT 'new',
        ipHash TEXT
      );
      CREATE INDEX IF NOT EXISTS leads_created ON leads(createdAt DESC);
    `);
    // migración: columnas añadidas para el panel administrativo
    const cols = (this.db.prepare("PRAGMA table_info(leads)").all() as { name: string }[]).map((c) => c.name);
    if (!cols.includes("notes")) this.db.exec("ALTER TABLE leads ADD COLUMN notes TEXT");
    if (!cols.includes("updatedAt")) this.db.exec("ALTER TABLE leads ADD COLUMN updatedAt TEXT");
  }
  async insert(lead: NewLead): Promise<LeadRecord> {
    const rec: LeadRecord = {
      ...lead,
      id: crypto.randomUUID(),
      createdAt: new Date().toISOString(),
      status: "new",
      notes: null,
      updatedAt: null,
    };
    // consulta parametrizada: sin riesgo de inyección SQL
    const stmt = this.db.prepare(
      `INSERT INTO leads (${COLUMNS.join(",")}) VALUES (${COLUMNS.map(() => "?").join(",")})`,
    );
    stmt.run(...COLUMNS.map((c) => (rec[c] ?? null) as string | number | null));
    return rec;
  }
  async list({ limit, offset, status, q }: LeadQuery) {
    const where: string[] = [];
    const args: (string | number)[] = [];
    if (status) {
      where.push("status = ?");
      args.push(status);
    }
    if (q && q.trim()) {
      const like = `%${q.trim().replace(/[%_\\]/g, (m) => "\\" + m)}%`;
      where.push("(name LIKE ? ESCAPE '\\' OR contact LIKE ? ESCAPE '\\' OR flight LIKE ? ESCAPE '\\' OR category LIKE ? ESCAPE '\\')");
      args.push(like, like, like, like);
    }
    const w = where.length ? `WHERE ${where.join(" AND ")}` : "";
    const total = (this.db.prepare(`SELECT COUNT(*) AS n FROM leads ${w}`).get(...args) as { n: number }).n;
    const items = this.db
      .prepare(`SELECT * FROM leads ${w} ORDER BY createdAt DESC LIMIT ? OFFSET ?`)
      .all(...args, limit, offset)
      .map(toPlain);
    return { total, items };
  }
  async counts() {
    const out = Object.fromEntries(LEAD_STATUSES.map((s) => [s, 0])) as Record<LeadStatus, number>;
    for (const r of this.db.prepare("SELECT status, COUNT(*) AS n FROM leads GROUP BY status").all() as { status: LeadStatus; n: number }[]) {
      if (r.status in out) out[r.status] = r.n;
    }
    return out;
  }
  async update(id: string, patch: { status?: LeadStatus; notes?: string | null }) {
    const sets: string[] = [];
    const args: (string | null)[] = [];
    if (patch.status) {
      sets.push("status = ?");
      args.push(patch.status);
    }
    if (patch.notes !== undefined) {
      sets.push("notes = ?");
      args.push(patch.notes);
    }
    if (!sets.length) return null;
    sets.push("updatedAt = ?");
    args.push(new Date().toISOString());
    const r = this.db.prepare(`UPDATE leads SET ${sets.join(", ")} WHERE id = ?`).run(...args, id);
    if (!r.changes) return null;
    const row = this.db.prepare("SELECT * FROM leads WHERE id = ?").get(id);
    return row ? toPlain(row) : null;
  }
}

let store: LeadStore | null = null;

/** Upstash Redis por REST (sin dependencias). Pensado para el volumen de un negocio: hasta 5.000 solicitudes recientes en el panel. */
class RedisLeadStore implements LeadStore {
  constructor(private url: string, private token: string) {}
  private async pipe(cmds: (string | number)[][]): Promise<unknown[]> {
    const res = await fetch(`${this.url.replace(/\/$/, "")}/pipeline`, {
      method: "POST",
      headers: { Authorization: `Bearer ${this.token}`, "Content-Type": "application/json" },
      body: JSON.stringify(cmds),
      cache: "no-store",
    });
    if (!res.ok) throw new Error(`redis ${res.status}`);
    const out = (await res.json()) as { result?: unknown; error?: string }[];
    const err = out.find((r) => r.error);
    if (err) throw new Error(`redis: ${err.error}`);
    return out.map((r) => r.result);
  }
  private key(id: string) {
    return `check:lead:${id}`;
  }
  private async all(): Promise<LeadRecord[]> {
    const [ids] = (await this.pipe([["ZRANGE", "check:leads", 0, 4999, "REV"]])) as string[][];
    const items: LeadRecord[] = [];
    for (let i = 0; i < ids.length; i += 500) {
      const chunk = ids.slice(i, i + 500);
      const [vals] = (await this.pipe([["MGET", ...chunk.map((id) => this.key(id))]])) as (string | null)[][];
      for (const v of vals) if (v) items.push(toPlain(JSON.parse(v)));
    }
    return items;
  }
  async insert(lead: NewLead) {
    const rec: LeadRecord = { ...lead, id: crypto.randomUUID(), createdAt: new Date().toISOString(), status: "new", notes: null, updatedAt: null };
    await this.pipe([
      ["SET", this.key(rec.id), JSON.stringify(rec)],
      ["ZADD", "check:leads", Date.now(), rec.id],
    ]);
    return toPlain(rec);
  }
  async list({ limit, offset, status, q }: LeadQuery) {
    let items = await this.all();
    if (status) items = items.filter((r) => r.status === status);
    const needle = q?.trim().toLowerCase();
    if (needle) items = items.filter((r) => [r.name, r.contact, r.flight, r.category].some((f) => f?.toLowerCase().includes(needle)));
    return { total: items.length, items: items.slice(offset, offset + limit) };
  }
  async counts() {
    const out = emptyCounts();
    for (const r of await this.all()) if (r.status in out) out[r.status] += 1;
    return out;
  }
  async update(id: string, patch: { status?: LeadStatus; notes?: string | null }) {
    const [raw] = (await this.pipe([["GET", this.key(id)]])) as (string | null)[];
    if (!raw) return null;
    const rec = JSON.parse(raw) as LeadRecord;
    if (patch.status) rec.status = patch.status;
    if (patch.notes !== undefined) rec.notes = patch.notes;
    rec.updatedAt = new Date().toISOString();
    await this.pipe([["SET", this.key(id), JSON.stringify(rec)]]);
    return toPlain(rec);
  }
}

/** Vercel Blob privado: cada solicitud es leads/<id>.json. Lecturas sin caché para ver siempre el último estado. */
class BlobLeadStore implements LeadStore {
  private path(id: string) {
    return `leads/${id}.json`;
  }
  private async read(pathname: string): Promise<LeadRecord | null> {
    const r = await blobGet(pathname, { access: "private", useCache: false });
    if (!r || !r.stream) return null;
    return JSON.parse(await new Response(r.stream).text()) as LeadRecord;
  }
  private async write(rec: LeadRecord) {
    await blobPut(this.path(rec.id), JSON.stringify(rec), {
      access: "private",
      contentType: "application/json",
      addRandomSuffix: false,
      allowOverwrite: true,
    });
  }
  private async all(): Promise<LeadRecord[]> {
    const paths: string[] = [];
    let cursor: string | undefined;
    do {
      const page = await blobList({ prefix: "leads/", limit: 1000, cursor });
      paths.push(...page.blobs.map((b) => b.pathname));
      cursor = page.hasMore ? page.cursor : undefined;
    } while (cursor && paths.length < 5000);
    const items: LeadRecord[] = [];
    for (let i = 0; i < paths.length; i += 25) {
      const batch = await Promise.all(paths.slice(i, i + 25).map((p) => this.read(p).catch(() => null)));
      for (const r of batch) if (r) items.push(r);
    }
    return items.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }
  async insert(lead: NewLead) {
    const rec: LeadRecord = { ...lead, id: crypto.randomUUID(), createdAt: new Date().toISOString(), status: "new", notes: null, updatedAt: null };
    await this.write(rec);
    return toPlain(rec);
  }
  async list({ limit, offset, status, q }: LeadQuery) {
    let items = await this.all();
    if (status) items = items.filter((r) => r.status === status);
    const needle = q?.trim().toLowerCase();
    if (needle) items = items.filter((r) => [r.name, r.contact, r.flight, r.category].some((f) => f?.toLowerCase().includes(needle)));
    return { total: items.length, items: items.slice(offset, offset + limit).map(toPlain) };
  }
  async counts() {
    const out = emptyCounts();
    for (const r of await this.all()) if (r.status in out) out[r.status] += 1;
    return out;
  }
  async update(id: string, patch: { status?: LeadStatus; notes?: string | null }) {
    const rec = await this.read(this.path(id)).catch(() => null);
    if (!rec) return null;
    if (patch.status) rec.status = patch.status;
    if (patch.notes !== undefined) rec.notes = patch.notes;
    rec.updatedAt = new Date().toISOString();
    await this.write(rec);
    return toPlain(rec);
  }
}

export function getLeadStore(): LeadStore {
  if (!store) {
    if (process.env.BLOB_READ_WRITE_TOKEN) return (store = new BlobLeadStore());
    const url = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
    const token = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
    if (url && token) return (store = new RedisLeadStore(url, token));
    if (process.env.VERCEL) throw new Error("Falta conectar el almacenamiento de solicitudes (Vercel Blob o Upstash Redis) en Vercel");
    const file = process.env.DATABASE_PATH || path.join(process.cwd(), "data", "check.db");
    store = new SqliteLeadStore(file);
  }
  return store!;
}

export function hashIp(ip: string | null): string | null {
  if (!ip) return null;
  // se guarda un hash, no la IP, para proteger la privacidad del visitante
  return crypto.createHash("sha256").update(`check:${ip}`).digest("hex").slice(0, 16);
}

/** Las filas de node:sqlite tienen prototipo nulo: se copian a objetos normales y se omite el hash de IP. */
function toPlain(row: unknown): LeadRecord {
  const { ipHash: _omit, ...rest } = { ...(row as LeadRecord) };
  void _omit;
  return rest as LeadRecord;
}

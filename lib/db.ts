import "server-only";
/**
 * Registro de solicitudes (leads).
 * Implementación actual: SQLite embebido (node:sqlite), sin dependencias nativas.
 * Para producción con varios servidores, implementa la misma interfaz LeadStore
 * sobre PostgreSQL (p. ej. Supabase/Neon) y cambia `getLeadStore()`.
 */
import { DatabaseSync } from "node:sqlite";
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";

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
  insert(lead: NewLead): LeadRecord;
  list(opts: LeadQuery): { total: number; items: LeadRecord[] };
  counts(): Record<LeadStatus, number>;
  update(id: string, patch: { status?: LeadStatus; notes?: string | null }): LeadRecord | null;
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
  insert(lead: NewLead): LeadRecord {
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
  list({ limit, offset, status, q }: LeadQuery) {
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
  counts() {
    const out = Object.fromEntries(LEAD_STATUSES.map((s) => [s, 0])) as Record<LeadStatus, number>;
    for (const r of this.db.prepare("SELECT status, COUNT(*) AS n FROM leads GROUP BY status").all() as { status: LeadStatus; n: number }[]) {
      if (r.status in out) out[r.status] = r.n;
    }
    return out;
  }
  update(id: string, patch: { status?: LeadStatus; notes?: string | null }) {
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

export function getLeadStore(): LeadStore {
  if (!store) {
    const file = process.env.DATABASE_PATH || path.join(process.cwd(), "data", "check.db");
    store = new SqliteLeadStore(file);
  }
  return store;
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

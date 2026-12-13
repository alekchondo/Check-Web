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
  status: "new" | "contacted" | "quoted" | "booked" | "closed";
  ipHash: string | null;
}

export type NewLead = Omit<LeadRecord, "id" | "createdAt" | "status">;

export interface LeadStore {
  insert(lead: NewLead): LeadRecord;
  list(opts: { limit: number; offset: number }): { total: number; items: LeadRecord[] };
}

const COLUMNS = [
  "id", "createdAt", "source", "locale", "name", "contact", "pickupCity", "pickupAirport",
  "pickupDate", "pickupTime", "returnCity", "returnAirport", "returnDate", "returnTime",
  "passengers", "luggage", "category", "flight", "status", "ipHash",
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
  }
  insert(lead: NewLead): LeadRecord {
    const rec: LeadRecord = {
      ...lead,
      id: crypto.randomUUID(),
      createdAt: new Date().toISOString(),
      status: "new",
    };
    // consulta parametrizada: sin riesgo de inyección SQL
    const stmt = this.db.prepare(
      `INSERT INTO leads (${COLUMNS.join(",")}) VALUES (${COLUMNS.map(() => "?").join(",")})`,
    );
    stmt.run(...COLUMNS.map((c) => (rec[c] ?? null) as string | number | null));
    return rec;
  }
  list({ limit, offset }: { limit: number; offset: number }) {
    const total = (this.db.prepare("SELECT COUNT(*) AS n FROM leads").get() as { n: number }).n;
    const items = this.db
      .prepare("SELECT * FROM leads ORDER BY createdAt DESC LIMIT ? OFFSET ?")
      .all(limit, offset) as unknown as LeadRecord[];
    return { total, items };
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

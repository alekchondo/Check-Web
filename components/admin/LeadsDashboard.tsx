"use client";
import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import { AIRPORT_NAMES, CITY_NAMES, formatDate, whatsappLink } from "@/lib/quote";

type Status = "new" | "contacted" | "quoted" | "booked" | "closed";
interface Lead {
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
  status: Status;
  notes: string | null;
}
interface Page {
  total: number;
  items: Lead[];
  counts: Record<Status, number>;
}

const STATUS: { id: Status; label: string; cls: string }[] = [
  { id: "new", label: "Nuevo", cls: "bg-lime-500/25 text-brand-900 ring-lime-600/40" },
  { id: "contacted", label: "Contactado", cls: "bg-sky-100 text-sky-900 ring-sky-300" },
  { id: "quoted", label: "Cotizado", cls: "bg-amber-100 text-amber-900 ring-amber-300" },
  { id: "booked", label: "Reservado", cls: "bg-emerald-100 text-emerald-900 ring-emerald-300" },
  { id: "closed", label: "Cerrado", cls: "bg-gray-100 text-gray-700 ring-gray-300" },
];
const statusOf = (s: Status) => STATUS.find((x) => x.id === s) ?? STATUS[0];
const PAGE = 50;

function phoneDigits(contact: string | null): string | null {
  if (!contact || contact.includes("@")) return null;
  const d = contact.replace(/\D/g, "");
  if (d.length === 10) return `1${d}`; // número de EE. UU. sin prefijo
  return d.length >= 8 && d.length <= 15 ? d : null;
}
const isEmail = (c: string | null) => !!c && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(c);

function when(iso: string) {
  return new Date(iso).toLocaleString("es-US", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
}
function trip(d: string | null, t: string | null) {
  return d ? `${formatDate(d, "es")}${t ? ` · ${t}` : ""}` : "—";
}

export default function LeadsDashboard({ initial }: { initial: Page; whatsappNumber: string }) {
  const [data, setData] = useState<Page>(initial);
  const [status, setStatus] = useState<Status | "">("");
  const [q, setQ] = useState("");
  const [offset, setOffset] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [open, setOpen] = useState<string | null>(null);
  const first = useRef(true);

  const load = useCallback(async (st: Status | "", query: string, off: number) => {
    setLoading(true);
    setError("");
    try {
      const sp = new URLSearchParams({ limit: String(PAGE), offset: String(off) });
      if (st) sp.set("status", st);
      if (query.trim()) sp.set("q", query.trim());
      const res = await fetch(`/api/admin/leads?${sp}`, { cache: "no-store" });
      if (res.status === 401) return window.location.reload();
      if (!res.ok) throw new Error();
      setData(await res.json());
    } catch {
      setError("No se pudieron cargar las solicitudes.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    const t = setTimeout(() => load(status, q, offset), q ? 300 : 0);
    return () => clearTimeout(t);
  }, [status, q, offset, load]);

  async function patch(id: string, body: { status?: Status; notes?: string }) {
    const res = await fetch(`/api/admin/leads/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    if (res.status === 401) return window.location.reload();
    if (!res.ok) {
      setError("No se pudo guardar el cambio.");
      return;
    }
    const rec: Lead = await res.json();
    setData((d) => {
      const prev = d.items.find((x) => x.id === id);
      const counts = { ...d.counts };
      if (prev && prev.status !== rec.status) {
        counts[prev.status] = Math.max(0, counts[prev.status] - 1);
        counts[rec.status] += 1;
      }
      return { ...d, counts, items: d.items.map((x) => (x.id === id ? rec : x)) };
    });
  }

  async function logout() {
    await fetch("/api/admin/logout", { method: "POST" });
    window.location.reload();
  }

  const all = Object.values(data.counts).reduce((a, b) => a + b, 0);

  return (
    <div className="min-h-dvh">
      <header className="sticky top-0 z-20 border-b border-gray-200 bg-white">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4">
          <div className="flex items-center gap-3">
            <Image src="/brand/logo.png" alt="CHECK" width={477} height={146} className="h-9 w-auto" />
            <span className="hidden font-display font-bold text-ink-soft sm:inline">Panel de solicitudes</span>
          </div>
          <div className="flex items-center gap-2">
            <a href="/api/admin/leads/export" className="btn-outline min-h-0 px-4 py-2 text-xs whitespace-nowrap">Exportar<span className="hidden sm:inline"> a Excel (CSV)</span></a>
            <button type="button" onClick={logout} className="min-h-11 rounded-full px-3 text-sm font-semibold text-ink-soft hover:bg-gray-100">Salir</button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-6">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          <StatCard label="Todas" value={all} active={status === ""} onClick={() => { setStatus(""); setOffset(0); }} />
          {STATUS.map((s) => (
            <StatCard key={s.id} label={s.label} value={data.counts[s.id]} active={status === s.id} onClick={() => { setStatus(s.id); setOffset(0); }} />
          ))}
        </div>

        <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <label className="relative block w-full sm:max-w-sm">
            <span className="sr-only">Buscar</span>
            <input
              type="search"
              value={q}
              onChange={(e) => { setQ(e.target.value); setOffset(0); }}
              placeholder="Buscar por nombre, contacto, vuelo o categoría"
              className="field py-2"
            />
          </label>
          <p className="text-sm text-ink-soft" aria-live="polite">
            {loading ? "Cargando…" : `${data.total} solicitud${data.total === 1 ? "" : "es"}`}
          </p>
        </div>
        {error && <p className="mt-3 rounded-xl bg-red-50 p-3 text-sm text-red-700" role="alert">{error}</p>}

        {data.items.length === 0 ? (
          <div className="mt-6 rounded-3xl border border-dashed border-gray-300 bg-white p-10 text-center text-ink-soft">
            {all === 0
              ? "Todavía no hay solicitudes. Aparecerán aquí cuando un visitante presione «Continuar a WhatsApp» en el cotizador o en el asistente."
              : "No hay solicitudes con estos filtros."}
          </div>
        ) : (
          <ul className="mt-4 space-y-3">
            {data.items.map((l) => (
              <LeadRow key={l.id} lead={l} open={open === l.id} onToggle={() => setOpen(open === l.id ? null : l.id)} onPatch={patch} />
            ))}
          </ul>
        )}

        {data.total > PAGE && (
          <div className="mt-6 flex items-center justify-center gap-3">
            <button type="button" className="btn-outline min-h-0 py-2" disabled={offset === 0} onClick={() => setOffset(Math.max(0, offset - PAGE))}>Anteriores</button>
            <span className="text-sm text-ink-soft">{offset + 1}–{Math.min(offset + PAGE, data.total)} de {data.total}</span>
            <button type="button" className="btn-outline min-h-0 py-2" disabled={offset + PAGE >= data.total} onClick={() => setOffset(offset + PAGE)}>Siguientes</button>
          </div>
        )}
      </main>
    </div>
  );
}

function StatCard({ label, value, active, onClick }: { label: string; value: number; active: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`rounded-2xl p-4 text-left ring-1 transition ${active ? "bg-brand-600 text-white ring-brand-600" : "bg-white text-ink ring-gray-200 hover:ring-brand-500"}`}
    >
      <span className={`block text-xs font-semibold uppercase tracking-wide ${active ? "text-white/80" : "text-ink-soft"}`}>{label}</span>
      <span className="mt-1 block font-display text-2xl font-extrabold">{value}</span>
    </button>
  );
}

function LeadRow({ lead: l, open, onToggle, onPatch }: { lead: Lead; open: boolean; onToggle: () => void; onPatch: (id: string, b: { status?: Status; notes?: string }) => void }) {
  const [notes, setNotes] = useState(l.notes ?? "");
  const [saved, setSaved] = useState(false);
  const st = statusOf(l.status);
  const phone = phoneDigits(l.contact);
  const greet = `Hola${l.name ? ` ${l.name}` : ""}, le escribe el equipo de CHECK sobre su solicitud de cotización${l.pickupDate ? ` para el ${formatDate(l.pickupDate, "es")}` : ""}.`;
  const route = `${l.pickupAirport ?? "?"} → ${l.returnAirport ?? "?"}`;

  return (
    <li className="overflow-hidden rounded-2xl bg-white ring-1 ring-gray-200">
      <button type="button" onClick={onToggle} aria-expanded={open} className="grid w-full grid-cols-[1fr_auto] items-center gap-3 p-4 text-left hover:bg-gray-50 sm:grid-cols-[150px_1fr_auto_auto]">
        <span className="hidden text-sm text-ink-soft sm:block">{when(l.createdAt)}</span>
        <span className="min-w-0">
          <span className="block truncate font-bold text-ink">{l.name || "Sin nombre"}</span>
          <span className="block truncate text-sm text-ink-soft">
            <span className="sm:hidden">{when(l.createdAt)} · </span>
            {route} · {l.pickupDate ? formatDate(l.pickupDate, "es") : "sin fecha"} · {l.passengers ?? "?"} pax · {l.category || "sin categoría"}
          </span>
        </span>
        <span className="hidden text-xs font-semibold text-ink-soft md:block">{l.source === "assistant" ? "Asistente" : "Cotizador"}</span>
        <span className={`rounded-full px-3 py-1 text-xs font-bold ring-1 ${st.cls}`}>{st.label}</span>
      </button>

      {open && (
        <div className="border-t border-gray-100 p-4">
          <dl className="grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2 lg:grid-cols-3">
            <Item k="Recogida" v={`${l.pickupCity ? CITY_NAMES[l.pickupCity] : "—"} · ${l.pickupAirport ? AIRPORT_NAMES[l.pickupAirport] : "—"}`} />
            <Item k="Fecha y hora de recogida" v={trip(l.pickupDate, l.pickupTime)} />
            <Item k="Devolución" v={`${l.returnCity ? CITY_NAMES[l.returnCity] : "—"} · ${l.returnAirport ? AIRPORT_NAMES[l.returnAirport] : "—"}`} />
            <Item k="Fecha y hora de devolución" v={trip(l.returnDate, l.returnTime)} />
            <Item k="Pasajeros / maletas" v={`${l.passengers ?? "—"} / ${l.luggage ?? "—"}`} />
            <Item k="Categoría" v={l.category || "—"} />
            <Item k="Vuelo" v={l.flight || "—"} />
            <Item k="Contacto" v={l.contact || "No indicado (el cliente escribe por WhatsApp)"} />
            <Item k="Origen / idioma" v={`${l.source === "assistant" ? "Asistente virtual" : "Cotizador"} · ${l.locale === "es" ? "Español" : "Inglés"}`} />
          </dl>

          <div className="mt-4 grid gap-4 lg:grid-cols-[220px_1fr]">
            <div>
              <label htmlFor={`st-${l.id}`} className="field-label">Estado</label>
              <select id={`st-${l.id}`} className="field py-2" value={l.status} onChange={(e) => onPatch(l.id, { status: e.target.value as Status })}>
                {STATUS.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor={`nt-${l.id}`} className="field-label">Notas internas (solo las ve el equipo)</label>
              <textarea
                id={`nt-${l.id}`}
                className="field min-h-[80px] py-2"
                maxLength={2000}
                value={notes}
                onChange={(e) => { setNotes(e.target.value); setSaved(false); }}
                placeholder="Ej.: precio enviado, vehículo asignado, punto de entrega acordado…"
              />
              <div className="mt-2 flex items-center gap-3">
                <button type="button" className="btn-brand min-h-0 px-4 py-2 text-xs" disabled={notes === (l.notes ?? "")} onClick={async () => { await onPatch(l.id, { notes }); setSaved(true); }}>
                  Guardar notas
                </button>
                {saved && <span className="text-xs text-emerald-700" role="status">Guardado</span>}
              </div>
            </div>
          </div>

          {(phone || isEmail(l.contact)) && (
            <div className="mt-4 flex flex-wrap gap-2">
              {phone && (
                <>
                  <a href={whatsappLink(greet, phone)} target="_blank" rel="noopener noreferrer" className="btn-lime min-h-0 px-4 py-2 text-xs">Escribir por WhatsApp</a>
                  <a href={`tel:+${phone}`} className="btn-outline min-h-0 px-4 py-2 text-xs">Llamar</a>
                </>
              )}
              {isEmail(l.contact) && (
                <a href={`mailto:${l.contact}?subject=${encodeURIComponent("Su cotización con CHECK")}&body=${encodeURIComponent(greet)}`} className="btn-outline min-h-0 px-4 py-2 text-xs">Enviar correo</a>
              )}
            </div>
          )}
        </div>
      )}
    </li>
  );
}

function Item({ k, v }: { k: string; v: string }) {
  return (
    <div>
      <dt className="text-xs font-semibold uppercase tracking-wide text-ink-soft">{k}</dt>
      <dd className="text-ink">{v}</dd>
    </div>
  );
}

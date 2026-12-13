"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import type { Dict } from "@/lib/i18n";
import type { City, Locale, VehicleCategory } from "@/lib/content";
import { buildWhatsAppMessage, quoteSchema, whatsappLink, type Quote } from "@/lib/quote";
import { recommend, explainRecommendation } from "@/lib/recommend";
import { logLead, type QuotePreset } from "@/lib/events";
import { CloseIcon, PhoneIcon, WhatsAppIcon, PlaneIcon, UsersIcon } from "./icons";

interface Props {
  t: Dict;
  locale: Locale;
  cities: City[];
  vehicles: VehicleCategory[];
  whatsapp: string;
  phone: { display: string; e164: string };
  initialCity?: string;
}

type Form = {
  pickupCity: string; pickupAirport: string; pickupDate: string; pickupTime: string;
  returnCity: string; returnAirport: string; returnDate: string; returnTime: string;
  passengers: string; luggage: string; category: string;
  name: string; contact: string; flight: string;
};

function todayLocal(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export default function QuoteForm({ t, locale, cities, vehicles, whatsapp, phone, initialCity }: Props) {
  const airportOf = (cityId: string) => cities.find((c) => c.id === cityId)?.airport.code ?? "";
  const startCity = initialCity && cities.some((c) => c.id === initialCity) ? initialCity : "";
  const [f, setF] = useState<Form>({
    pickupCity: startCity, pickupAirport: startCity ? airportOf(startCity) : "", pickupDate: "", pickupTime: "",
    returnCity: "", returnAirport: "", returnDate: "", returnTime: "",
    passengers: "", luggage: "", category: "", name: "", contact: "", flight: "",
  });
  const [same, setSame] = useState(true);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [summary, setSummary] = useState<{ quote: Quote; message: string } | null>(null);
  const [opened, setOpened] = useState(false);
  const [copied, setCopied] = useState(false);
  const [minDate, setMinDate] = useState("");
  const hpRef = useRef<HTMLInputElement>(null);
  const shownAt = useRef<number>(0);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    shownAt.current = Date.now();
    setMinDate(todayLocal());
    const onPreset = (e: Event) => {
      const p = (e as CustomEvent<QuotePreset>).detail || {};
      setF((prev) => ({
        ...prev,
        ...(p.category ? { category: p.category } : {}),
        ...(p.city ? { pickupCity: p.city, pickupAirport: airportOf(p.city) } : {}),
      }));
      setTimeout(() => formRef.current?.querySelector<HTMLElement>("select, input")?.focus({ preventScroll: true }), 500);
    };
    window.addEventListener("check:quote", onPreset);
    return () => window.removeEventListener("check:quote", onPreset);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const d = dialogRef.current;
    if (!d) return;
    if (summary && !d.open) d.showModal();
    if (!summary && d.open) d.close();
  }, [summary]);

  const set = (k: keyof Form, v: string) => {
    setF((prev) => {
      const next = { ...prev, [k]: v };
      if (k === "pickupCity") next.pickupAirport = airportOf(v);
      if (k === "returnCity") next.returnAirport = airportOf(v);
      return next;
    });
    if (errors[k]) setErrors((e) => ({ ...e, [k]: "" }));
  };

  const effective = useMemo(
    () => ({
      ...f,
      returnCity: same ? f.pickupCity : f.returnCity,
      returnAirport: same ? f.pickupAirport : f.returnAirport,
    }),
    [f, same],
  );

  const pax = f.passengers ? Number(f.passengers) : null;
  const bags = f.luggage !== "" ? Number(f.luggage) : null;
  const preferredId = vehicles.find((v) => v.name === f.category)?.id ?? null;
  const rec = recommend(vehicles, pax, bags, preferredId);
  const showRec = rec.status === "match" || rec.status === "preferred_too_small" || rec.status === "no_fit";

  function validate(): Quote | null {
    const r = quoteSchema.safeParse(effective);
    const errs: Record<string, string> = {};
    if (!r.success) {
      for (const issue of r.error.issues) {
        const key = String(issue.path[0] ?? "");
        if (errs[key]) continue;
        const val = (effective as Record<string, string>)[key];
        if (issue.message === "returnAfterPickup") errs.returnDate = t.quote.errors.returnAfterPickup;
        else if (key === "name") errs.name = t.quote.errors.name;
        else if (key === "flight") errs.flight = t.quote.errors.flight;
        else if (!val) errs[key] = t.quote.errors.required;
        else if (key.endsWith("Date")) errs[key] = t.quote.errors.date;
        else if (key.endsWith("Time")) errs[key] = t.quote.errors.time;
        else errs[key] = t.quote.errors.number;
      }
    }
    const today = todayLocal();
    if (effective.pickupDate && effective.pickupDate < today) errs.pickupDate = t.quote.errors.past;
    if (same) {
      if (errs.returnCity) errs.pickupCity ||= errs.returnCity;
      delete errs.returnCity;
      delete errs.returnAirport;
    }
    setErrors(errs);
    if (Object.keys(errs).length || !r.success) {
      const first = Object.keys(errs)[0];
      if (first) document.getElementById(`q-${first}`)?.focus();
      return null;
    }
    return r.data;
  }

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    const q = validate();
    if (!q) return;
    setOpened(false);
    setCopied(false);
    setSummary({ quote: q, message: buildWhatsAppMessage(q, locale) });
  }

  function onContinue() {
    if (!summary) return;
    logLead({ source: "form", locale, data: summary.quote, hp: hpRef.current?.value ?? "", t: Date.now() - shownAt.current });
    setOpened(true);
  }

  async function copy() {
    if (!summary) return;
    try {
      await navigator.clipboard.writeText(summary.message);
      setCopied(true);
    } catch {
      /* sin permiso de portapapeles */
    }
  }

  const err = (k: string) =>
    errors[k] ? (
      <p id={`q-${k}-err`} className="field-error" role="alert">{errors[k]}</p>
    ) : null;
  const aria = (k: string) => ({
    id: `q-${k}`,
    "aria-invalid": errors[k] ? true : undefined,
    "aria-describedby": errors[k] ? `q-${k}-err` : undefined,
  });

  const cityOptions = cities.map((c) => <option key={c.id} value={c.id}>{c.name}</option>);
  const airportOptions = (cityId: string) =>
    cities.filter((c) => !cityId || c.id === cityId).map((c) => (
      <option key={c.airport.code} value={c.airport.code}>{c.airport.code} – {c.airport.name}</option>
    ));

  return (
    <>
      <form ref={formRef} onSubmit={onSubmit} noValidate className="rounded-3xl bg-white p-5 shadow-2xl ring-1 ring-brand-100 sm:p-8">
        {/* Honeypot anti-bots: oculto para personas */}
        <div aria-hidden className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
          <label>Company<input ref={hpRef} type="text" name="company" tabIndex={-1} autoComplete="off" /></label>
        </div>

        <fieldset>
          <legend className="flex items-center gap-2 font-display text-lg font-extrabold text-brand-600"><PlaneIcon /> {t.quote.pickup}</legend>
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label className="field-label" htmlFor="q-pickupCity">{t.quote.city} *</label>
              <select className="field" {...aria("pickupCity")} value={f.pickupCity} onChange={(e) => set("pickupCity", e.target.value)} required>
                <option value="">{t.quote.select}</option>{cityOptions}
              </select>{err("pickupCity")}
            </div>
            <div>
              <label className="field-label" htmlFor="q-pickupAirport">{t.quote.airport} *</label>
              <select className="field" {...aria("pickupAirport")} value={f.pickupAirport} onChange={(e) => set("pickupAirport", e.target.value)} required>
                <option value="">{t.quote.select}</option>{airportOptions(f.pickupCity)}
              </select>{err("pickupAirport")}
            </div>
            <div>
              <label className="field-label" htmlFor="q-pickupDate">{t.quote.date} *</label>
              <input type="date" className="field" {...aria("pickupDate")} min={minDate || undefined} value={f.pickupDate} onChange={(e) => set("pickupDate", e.target.value)} required />
              {err("pickupDate")}
            </div>
            <div>
              <label className="field-label" htmlFor="q-pickupTime">{t.quote.time} *</label>
              <input type="time" className="field" {...aria("pickupTime")} value={f.pickupTime} onChange={(e) => set("pickupTime", e.target.value)} required />
              {err("pickupTime")}
            </div>
          </div>
        </fieldset>

        <fieldset className="mt-8">
          <legend className="flex items-center gap-2 font-display text-lg font-extrabold text-brand-600"><PlaneIcon className="rotate-90" /> {t.quote.return}</legend>
          <label className="mt-3 flex min-h-[44px] cursor-pointer items-center gap-3 text-sm font-medium">
            <input type="checkbox" className="h-5 w-5 accent-brand-600" checked={same} onChange={(e) => setSame(e.target.checked)} />
            {t.quote.sameAsPickup}
          </label>
          <div className="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {!same && (
              <>
                <div>
                  <label className="field-label" htmlFor="q-returnCity">{t.quote.city} *</label>
                  <select className="field" {...aria("returnCity")} value={f.returnCity} onChange={(e) => set("returnCity", e.target.value)} required>
                    <option value="">{t.quote.select}</option>{cityOptions}
                  </select>{err("returnCity")}
                </div>
                <div>
                  <label className="field-label" htmlFor="q-returnAirport">{t.quote.airport} *</label>
                  <select className="field" {...aria("returnAirport")} value={f.returnAirport} onChange={(e) => set("returnAirport", e.target.value)} required>
                    <option value="">{t.quote.select}</option>{airportOptions(f.returnCity)}
                  </select>{err("returnAirport")}
                </div>
              </>
            )}
            <div>
              <label className="field-label" htmlFor="q-returnDate">{t.quote.date} *</label>
              <input type="date" className="field" {...aria("returnDate")} min={f.pickupDate || minDate || undefined} value={f.returnDate} onChange={(e) => set("returnDate", e.target.value)} required />
              {err("returnDate")}
            </div>
            <div>
              <label className="field-label" htmlFor="q-returnTime">{t.quote.time} *</label>
              <input type="time" className="field" {...aria("returnTime")} value={f.returnTime} onChange={(e) => set("returnTime", e.target.value)} required />
              {err("returnTime")}
            </div>
          </div>
          {!same && effective.returnAirport && effective.pickupAirport && effective.returnAirport !== effective.pickupAirport && (
            <p className="mt-3 rounded-xl bg-lime-500/15 px-4 py-3 text-sm text-brand-900">{t.quote.differentNote}</p>
          )}
        </fieldset>

        <fieldset className="mt-8">
          <legend className="flex items-center gap-2 font-display text-lg font-extrabold text-brand-600"><UsersIcon /> {t.quote.trip}</legend>
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label className="field-label" htmlFor="q-passengers">{t.quote.passengers} *</label>
              <input type="number" inputMode="numeric" min={1} max={30} className="field" {...aria("passengers")} value={f.passengers} onChange={(e) => set("passengers", e.target.value)} required />
              {err("passengers")}
            </div>
            <div>
              <label className="field-label" htmlFor="q-luggage">{t.quote.luggage} *</label>
              <input type="number" inputMode="numeric" min={0} max={40} className="field" {...aria("luggage")} value={f.luggage} onChange={(e) => set("luggage", e.target.value)} required />
              {err("luggage")}
            </div>
            <div className="sm:col-span-2">
              <label className="field-label" htmlFor="q-category">{t.quote.category}</label>
              <select className="field" {...aria("category")} value={f.category} onChange={(e) => set("category", e.target.value)}>
                <option value="">{t.quote.categoryAny}</option>
                {vehicles.map((v) => <option key={v.id} value={v.name}>{v.name}</option>)}
              </select>
            </div>
          </div>
          {showRec && (
            <p className="mt-3 rounded-xl bg-brand-50 px-4 py-3 text-sm text-brand-800" aria-live="polite">
              {explainRecommendation(rec, pax, bags, locale)}
            </p>
          )}
        </fieldset>

        <fieldset className="mt-8">
          <legend className="font-display text-lg font-extrabold text-brand-600">{t.quote.you}</legend>
          <div className="mt-4 grid gap-4 sm:grid-cols-3">
            <div>
              <label className="field-label" htmlFor="q-name">{t.quote.name} *</label>
              <input className="field" autoComplete="name" maxLength={80} {...aria("name")} value={f.name} onChange={(e) => set("name", e.target.value)} required />
              {err("name")}
            </div>
            <div>
              <label className="field-label" htmlFor="q-contact">{t.quote.contact}</label>
              <input className="field" autoComplete="email" maxLength={120} {...aria("contact")} value={f.contact} onChange={(e) => set("contact", e.target.value)} />
            </div>
            <div>
              <label className="field-label" htmlFor="q-flight">{t.quote.flight}</label>
              <input className="field uppercase" maxLength={10} placeholder="AA1234" {...aria("flight")} value={f.flight} onChange={(e) => set("flight", e.target.value)} />
              {err("flight")}
            </div>
          </div>
        </fieldset>

        {Object.values(errors).some(Boolean) && <p className="mt-6 text-sm font-semibold text-red-600" role="alert">{t.quote.errors.fix}</p>}

        <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
          <button type="submit" className="btn-lime px-8 text-base">
            <WhatsAppIcon /> {t.quote.submit}
          </button>
          <a href={`tel:${phone.e164}`} className="btn-outline">
            <PhoneIcon /> {t.quote.callInstead}
          </a>
        </div>
        <p className="mt-4 text-sm text-ink-soft">{t.quote.priceNote}</p>
      </form>

      <dialog
        ref={dialogRef}
        onClose={() => setSummary(null)}
        className="m-auto w-[calc(100%-1.5rem)] max-w-lg rounded-3xl p-0 shadow-2xl"
        aria-labelledby="summary-title"
      >
        {summary && (
          <div className="flex max-h-[90dvh] flex-col">
            <div className="flex items-start justify-between gap-4 border-b border-gray-100 p-5">
              <div>
                <h3 id="summary-title" className="font-display text-xl font-extrabold text-ink">{t.summary.title}</h3>
                <p className="mt-1 text-sm text-ink-soft">{t.summary.lead}</p>
              </div>
              <button type="button" onClick={() => setSummary(null)} className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full hover:bg-gray-100" aria-label={t.nav.close}>
                <CloseIcon />
              </button>
            </div>
            <div className="overflow-y-auto p-5">
              <pre className="whitespace-pre-wrap rounded-2xl bg-brand-50 p-4 font-sans text-sm leading-relaxed text-ink">{summary.message}</pre>
              <button type="button" onClick={copy} className="mt-2 text-sm font-semibold text-brand-600 underline-offset-2 hover:underline">
                {copied ? `✓ ${t.summary.copied}` : t.summary.copy}
              </button>
              <p className="mt-4 text-xs leading-relaxed text-ink-soft">{t.summary.disclaimer}</p>
              {opened && <p className="mt-3 rounded-xl bg-lime-500/20 p-3 text-sm font-medium text-brand-900" role="status">{t.summary.opened}</p>}
            </div>
            <div className="grid gap-2 border-t border-gray-100 p-5">
              <a href={whatsappLink(summary.message, whatsapp)} target="_blank" rel="noopener noreferrer" onClick={onContinue} className="btn-lime text-base">
                <WhatsAppIcon /> {t.summary.continue}
              </a>
              <div className="grid grid-cols-2 gap-2">
                <button type="button" className="btn-outline" onClick={() => setSummary(null)}>{t.summary.edit}</button>
                <a href={`tel:${phone.e164}`} className="btn-outline"><PhoneIcon /> {t.summary.call}</a>
              </div>
            </div>
          </div>
        )}
      </dialog>
    </>
  );
}

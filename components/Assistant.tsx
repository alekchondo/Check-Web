"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import type { Dict } from "@/lib/i18n";
import type { City, Locale, VehicleCategory } from "@/lib/content";
import { AIRPORT_NAMES, CITY_NAMES, buildWhatsAppMessage, formatDate, formatTime, whatsappLink, type QuoteDraft } from "@/lib/quote";
import { explainRecommendation, recommend } from "@/lib/recommend";
import { logLead } from "@/lib/events";
import { ChatIcon, CloseIcon, PhoneIcon, SendIcon, WhatsAppIcon } from "./icons";

interface Props {
  t: Dict;
  locale: Locale;
  cities: City[];
  vehicles: VehicleCategory[];
  whatsapp: string;
  phoneE164: string;
}

type Msg = { role: "user" | "assistant"; content: string };
type Rec = { status: string; category: string | null; reason: string };
type Step =
  | "city" | "pickupDate" | "pickupTime" | "sameReturn" | "returnCity" | "returnDate" | "returnTime"
  | "passengers" | "luggage" | "category" | "name" | "contact" | "done";

const REQUIRED: (keyof QuoteDraft)[] = ["pickupCity", "pickupAirport", "pickupDate", "pickupTime", "returnAirport", "returnDate", "returnTime", "passengers", "luggage"];
const isComplete = (d: QuoteDraft) => REQUIRED.every((k) => d[k] !== null && d[k] !== undefined && d[k] !== "");

function today(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export default function Assistant({ t, locale, cities, vehicles, whatsapp, phoneE164 }: Props) {
  const A = t.assistant;
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<"loading" | "ai" | "guided">("loading");
  const [messages, setMessages] = useState<Msg[]>([{ role: "assistant", content: A.greeting }]);
  const [draft, setDraft] = useState<QuoteDraft>({});
  const [step, setStep] = useState<Step>("city");
  const [serverRec, setServerRec] = useState<Rec | null>(null);
  const [showSummary, setShowSummary] = useState(false);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [askedFor, setAskedFor] = useState<Set<Step>>(new Set());
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // abrir desde cualquier botón de la página
  useEffect(() => {
    const onOpen = () => setOpen(true);
    window.addEventListener("check:assistant", onOpen);
    return () => window.removeEventListener("check:assistant", onOpen);
  }, []);

  useEffect(() => {
    if (!open || mode !== "loading") return;
    fetch("/api/assistant")
      .then((r) => r.json())
      .then((j) => setMode(j.mode === "ai" ? "ai" : "guided"))
      .catch(() => setMode("guided"));
  }, [open, mode]);

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, showSummary, step, busy]);

  useEffect(() => {
    if (open) setTimeout(() => inputRef.current?.focus(), 50);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  /* ---------- recomendación ---------- */
  const localRec = (d: QuoteDraft): Rec => {
    const pref = d.category ? vehicles.find((v) => v.name === d.category)?.id ?? null : null;
    const r = recommend(vehicles, d.passengers, d.luggage, pref);
    const category = "category" in r ? r.category.name : null;
    return { status: r.status, category, reason: explainRecommendation(r, d.passengers, d.luggage, locale) };
  };
  const rec = mode === "ai" && serverRec ? serverRec : localRec(draft);

  /* ---------- modo guiado ---------- */
  const nextStep = useCallback((d: QuoteDraft, from: Step): Step => {
    const order: Step[] = ["city", "pickupDate", "pickupTime", "sameReturn", "returnCity", "returnDate", "returnTime", "passengers", "luggage", "category", "name", "contact", "done"];
    for (let i = order.indexOf(from) + 1; i < order.length; i++) {
      const s = order[i];
      if (s === "city" && d.pickupCity) continue;
      if (s === "pickupDate" && d.pickupDate) continue;
      if (s === "pickupTime" && d.pickupTime) continue;
      if ((s === "sameReturn" || s === "returnCity") && d.returnAirport) continue;
      if (s === "returnDate" && d.returnDate) continue;
      if (s === "returnTime" && d.returnTime) continue;
      if (s === "passengers" && d.passengers) continue;
      if (s === "luggage" && d.luggage != null) continue;
      if (s === "category" && d.category) continue;
      if (s === "name" && d.name) continue;
      if (s === "contact" && d.contact) continue;
      return s;
    }
    return "done";
  }, []);

  const question = (s: Step): string | null => {
    const g = A.guided;
    const map: Partial<Record<Step, string>> = {
      pickupDate: g.pickupDate, pickupTime: g.pickupTime, sameReturn: g.sameReturn, returnCity: g.returnCity,
      returnDate: g.returnDate, returnTime: g.returnTime, passengers: g.passengers, luggage: g.luggage,
      category: g.category, name: g.name, contact: g.contact, city: g.city,
    };
    return map[s] ?? null;
  };

  function answerGuided(display: string, patch: QuoteDraft, current: Step) {
    const d = { ...draft, ...patch };
    const ns = nextStep(d, current === "sameReturn" && !patch.returnAirport ? "sameReturn" : current);
    const forced: Step = current === "sameReturn" && !patch.returnAirport ? "returnCity" : ns;
    setDraft(d);
    const add: Msg[] = [{ role: "user", content: display }];
    const q = question(forced);
    if (forced !== "done" && q) add.push({ role: "assistant", content: q });
    setMessages((m) => [...m, ...add]);
    setStep(forced);
    if (forced === "done") setShowSummary(true);
  }

  function startGuidedFrom(d: QuoteDraft) {
    const s: Step = d.pickupCity ? nextStep(d, "city") : "city";
    setStep(s);
    const q = question(s);
    if (s === "done") setShowSummary(true);
    else if (q && !askedFor.has(s)) {
      setMessages((m) => [...m, { role: "assistant", content: q }]);
      setAskedFor((x) => new Set(x).add(s));
    }
  }

  /* ---------- modo IA ---------- */
  async function sendAi(text: string) {
    const next: Msg[] = [...messages, { role: "user", content: text }];
    setMessages(next);
    setBusy(true);
    try {
      const res = await fetch("/api/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ locale, messages: next.slice(-30), draft }),
      });
      const j = await res.json();
      if (!res.ok || j.mode !== "ai") {
        const d: QuoteDraft = j.draft ?? draft;
        setDraft(d);
        setMessages((m) => [...m, { role: "assistant", content: A.error }]);
        setMode("guided");
        startGuidedFrom(d);
        return;
      }
      setDraft(j.draft);
      setServerRec(j.recommendation);
      setMessages((m) => [...m, { role: "assistant", content: j.reply }]);
      if (j.ready) setShowSummary(true);
    } catch {
      setMessages((m) => [...m, { role: "assistant", content: A.error }]);
      setMode("guided");
      startGuidedFrom(draft);
    } finally {
      setBusy(false);
    }
  }

  function onSubmitText(e: React.FormEvent) {
    e.preventDefault();
    const text = input.trim().slice(0, 1000);
    if (!text || busy) return;
    setInput("");
    if (mode === "ai") return void sendAi(text);
    // modo guiado: texto libre solo en pasos de texto
    if (step === "name") return answerGuided(text, { name: text.slice(0, 80) }, "name");
    if (step === "contact") return answerGuided(text, { contact: text.slice(0, 120) }, "contact");
  }

  function restart() {
    setMessages([{ role: "assistant", content: A.greeting }]);
    setDraft({});
    setServerRec(null);
    setShowSummary(false);
    setStep("city");
    setAskedFor(new Set());
  }

  const finalDraft: QuoteDraft = { ...draft, category: draft.category || rec.category || null };
  const waMessage = buildWhatsAppMessage(finalDraft, locale);

  /* ---------- controles del modo guiado ---------- */
  function GuidedControls() {
    if (mode !== "guided" || showSummary) return null;
    const chip = "rounded-full border-2 border-brand-600 px-4 py-2 text-sm font-semibold text-brand-600 hover:bg-brand-600 hover:text-white min-h-[44px]";
    switch (step) {
      case "city":
        return (
          <div className="flex flex-wrap gap-2">
            {cities.map((c) => (
              <button key={c.id} type="button" className={chip} onClick={() => answerGuided(`${c.name} (${c.airport.code})`, { pickupCity: c.id as QuoteDraft["pickupCity"], pickupAirport: c.airport.code as QuoteDraft["pickupAirport"] }, "city")}>
                {c.name} · {c.airport.code}
              </button>
            ))}
          </div>
        );
      case "sameReturn":
        return (
          <div className="flex flex-wrap gap-2">
            <button type="button" className={chip} onClick={() => answerGuided(A.guided.yes, { returnCity: draft.pickupCity, returnAirport: draft.pickupAirport }, "sameReturn")}>{A.guided.yes}</button>
            <button type="button" className={chip} onClick={() => answerGuided(A.guided.no, {}, "sameReturn")}>{A.guided.no}</button>
          </div>
        );
      case "returnCity":
        return (
          <div className="flex flex-wrap gap-2">
            {cities.map((c) => (
              <button key={c.id} type="button" className={chip} onClick={() => answerGuided(`${c.name} (${c.airport.code})`, { returnCity: c.id as QuoteDraft["returnCity"], returnAirport: c.airport.code as QuoteDraft["returnAirport"] }, "returnCity")}>
                {c.name} · {c.airport.code}
              </button>
            ))}
          </div>
        );
      case "pickupDate":
      case "returnDate":
        return (
          <ValueInput
            key={step}
            type="date"
            min={step === "returnDate" ? draft.pickupDate ?? today() : today()}
            onDone={(v) => answerGuided(formatDate(v, locale), { [step]: v }, step)}
            label={A.next}
            fieldLabel={question(step) ?? A.next}
            errorText={step === "returnDate" ? A.invalid.returnDate : A.invalid.date}
          />
        );
      case "pickupTime":
      case "returnTime":
        return (
          <ValueInput
            key={step}
            type="time"
            validate={(v) => step !== "returnTime" || draft.returnDate !== draft.pickupDate || !draft.pickupTime || v > draft.pickupTime}
            onDone={(v) => answerGuided(formatTime(v, locale), { [step]: v }, step)}
            label={A.next}
            fieldLabel={question(step) ?? A.next}
            errorText={(v) => (v && step === "returnTime" ? A.invalid.returnTime : A.invalid.time)}
          />
        );
      case "passengers":
        return <ValueInput key={step} type="number" min="1" max="30" onDone={(v) => answerGuided(v, { passengers: Number(v) }, step)} label={A.next} fieldLabel={A.guided.passengers} errorText={A.invalid.number.replace("{min}", "1").replace("{max}", "30")} />;
      case "luggage":
        return <ValueInput key={step} type="number" min="0" max="40" onDone={(v) => answerGuided(v, { luggage: Number(v) }, step)} label={A.next} fieldLabel={A.guided.luggage} errorText={A.invalid.number.replace("{min}", "0").replace("{max}", "40")} />;
      case "category":
        return (
          <div className="flex flex-wrap gap-2">
            <button type="button" className={`${chip} border-lime-500 bg-lime-500 text-brand-900 hover:bg-lime-400 hover:text-brand-900`} onClick={() => answerGuided(A.guided.noPreference, {}, "category")}>{A.guided.noPreference}</button>
            {vehicles.map((v) => (
              <button key={v.id} type="button" className={chip} onClick={() => answerGuided(v.name, { category: v.name }, "category")}>{v.name}</button>
            ))}
          </div>
        );
      case "name":
      case "contact":
        return (
          <button type="button" className={chip} onClick={() => answerGuided(A.skip, {}, step)}>{A.skip}</button>
        );
      default:
        return null;
    }
  }

  const textEnabled = mode === "ai" || (mode === "guided" && (step === "name" || step === "contact") && !showSummary);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="fixed right-4 bottom-[84px] z-40 inline-flex h-14 items-center gap-2 rounded-full bg-brand-600 px-4 text-white shadow-xl ring-4 ring-white transition hover:bg-brand-700 md:bottom-6"
        aria-expanded={open}
        aria-controls="assistant-panel"
        aria-label={A.open}
      >
        {open ? <CloseIcon width={24} height={24} /> : <ChatIcon width={24} height={24} />}
        <span className="hidden text-sm font-bold sm:inline">{A.open}</span>
      </button>

      {open && (
        <section
          id="assistant-panel"
          role="dialog"
          aria-label={A.title}
          className="fixed inset-x-0 bottom-0 z-50 flex h-[100dvh] flex-col bg-white shadow-2xl sm:inset-x-auto sm:right-4 sm:bottom-24 sm:h-[min(640px,calc(100dvh-8rem))] sm:w-[400px] sm:rounded-3xl sm:ring-1 sm:ring-brand-100"
        >
          <header className="flex items-center justify-between gap-3 bg-brand-600 px-4 py-3 text-white sm:rounded-t-3xl">
            <div className="flex items-center gap-3">
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-lime-500 font-display font-black text-brand-900">✓</span>
              <div>
                <p className="font-display font-extrabold leading-tight">{A.title}</p>
                <p className="text-xs text-white/80">{A.subtitle}</p>
              </div>
            </div>
            <button type="button" onClick={() => setOpen(false)} className="inline-flex h-11 w-11 items-center justify-center rounded-full hover:bg-white/10" aria-label={t.nav.close}>
              <CloseIcon />
            </button>
          </header>

          <div ref={listRef} className="flex-1 space-y-3 overflow-y-auto bg-brand-50/50 p-4" aria-live="polite">
            {messages.map((m, i) => (
              <div key={i} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
                <p className={`max-w-[85%] whitespace-pre-wrap rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${m.role === "user" ? "rounded-br-sm bg-brand-600 text-white" : "rounded-bl-sm bg-white text-ink shadow-sm"}`}>
                  {i === 0 && m.role === "assistant" && mode === "guided" && m.content === A.greeting ? A.greetingGuided : m.content}
                </p>
              </div>
            ))}
            {mode === "guided" && step === "city" && messages.length === 1 && !showSummary && (
              <p className="max-w-[85%] rounded-2xl rounded-bl-sm bg-white px-4 py-2.5 text-sm text-ink shadow-sm">{A.guided.city}</p>
            )}
            {busy && <p className="text-sm text-ink-soft">{A.thinking}</p>}

            {showSummary && (
              <div className="rounded-2xl bg-white p-4 shadow-md ring-1 ring-brand-100">
                <p className="font-display font-extrabold text-brand-600">{A.summaryTitle}</p>
                <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-sm">
                  {summaryRows(finalDraft, locale, t).map(([k, v]) => (
                    <FragmentRow key={k} k={k} v={v} />
                  ))}
                </dl>
                {rec.category && (
                  <div className="mt-3 rounded-xl bg-lime-500/15 p-3">
                    <p className="text-xs font-bold uppercase tracking-wider text-brand-700">{A.recommended}</p>
                    <p className="font-display text-lg font-extrabold text-ink">{rec.category}</p>
                    <p className="text-sm text-ink-soft">{rec.reason}</p>
                  </div>
                )}
                {!rec.category && <p className="mt-3 text-sm text-ink-soft">{rec.reason}</p>}
                <p className="mt-3 text-xs text-ink-soft">{t.summary.disclaimer}</p>
                <a
                  href={whatsappLink(waMessage, whatsapp)}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => logLead({ source: "assistant", locale, data: finalDraft })}
                  className="btn-lime mt-3 w-full"
                >
                  <WhatsAppIcon /> {A.whatsapp}
                </a>
                <div className="mt-2 grid grid-cols-2 gap-2">
                  <a href={`tel:${phoneE164}`} className="btn-outline px-3 py-2 text-xs"><PhoneIcon width={16} height={16} /> {t.summary.call}</a>
                  <button type="button" onClick={restart} className="btn-outline px-3 py-2 text-xs">{A.restart}</button>
                </div>
              </div>
            )}
          </div>

          <div className="border-t border-gray-100 bg-white p-3">
            <div className="mb-2">{GuidedControls()}</div>
            {mode === "ai" && !showSummary && isComplete(draft) && (
              <button type="button" onClick={() => setShowSummary(true)} className="mb-2 w-full rounded-full bg-lime-500/20 px-3 py-2 text-sm font-semibold text-brand-800">
                {A.summaryTitle} →
              </button>
            )}
            {textEnabled && (
              <form onSubmit={onSubmitText} className="flex items-center gap-2">
                <label htmlFor="assistant-input" className="sr-only">{A.placeholder}</label>
                <input
                  id="assistant-input"
                  ref={inputRef}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  maxLength={1000}
                  placeholder={A.placeholder}
                  className="field flex-1 rounded-full py-2"
                  autoComplete="off"
                  disabled={busy}
                />
                <button type="submit" className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-lime-500 text-brand-900 hover:bg-lime-400 disabled:opacity-50" disabled={busy || !input.trim()} aria-label={A.send}>
                  <SendIcon />
                </button>
              </form>
            )}
            <p className="mt-2 text-center text-[11px] text-ink-soft">{A.disclaimer}</p>
          </div>
        </section>
      )}
    </>
  );
}

function FragmentRow({ k, v }: { k: string; v: string }) {
  return (
    <>
      <dt className="text-ink-soft">{k}</dt>
      <dd className="font-semibold text-ink">{v}</dd>
    </>
  );
}

function summaryRows(d: QuoteDraft, locale: Locale, t: Dict): [string, string][] {
  const q = t.quote;
  const rows: [string, string | null | undefined][] = [
    [q.name, d.name],
    [`${q.pickup} · ${q.city}`, d.pickupCity ? CITY_NAMES[d.pickupCity] : null],
    [`${q.pickup} · ${q.airport}`, d.pickupAirport ? AIRPORT_NAMES[d.pickupAirport] : null],
    [`${q.pickup} · ${q.date}`, d.pickupDate ? `${formatDate(d.pickupDate, locale)}${d.pickupTime ? ", " + formatTime(d.pickupTime, locale) : ""}` : null],
    [`${q.return} · ${q.airport}`, d.returnAirport ? AIRPORT_NAMES[d.returnAirport] : null],
    [`${q.return} · ${q.date}`, d.returnDate ? `${formatDate(d.returnDate, locale)}${d.returnTime ? ", " + formatTime(d.returnTime, locale) : ""}` : null],
    [q.passengers, d.passengers != null ? String(d.passengers) : null],
    [q.luggage, d.luggage != null ? String(d.luggage) : null],
    [q.flight.replace(/\s*\(.*\)/, ""), d.flight],
    [q.contact.replace(/\s*\(.*\)/, ""), d.contact],
  ];
  return rows.filter((r): r is [string, string] => Boolean(r[1]));
}

function ValueInput({ type, min, max, onDone, label, fieldLabel, errorText, validate }: { type: string; min?: string; max?: string; onDone: (v: string) => void; label: string; fieldLabel: string; errorText: string | ((v: string) => string); validate?: (v: string) => boolean }) {
  const [v, setV] = useState("");
  const [bad, setBad] = useState(false);
  const ok = (val: string) => {
    if (!val) return false;
    if (type === "number") {
      const n = Number(val);
      if (!Number.isInteger(n) || (min && n < Number(min)) || (max && n > Number(max))) return false;
    }
    if (type === "date" && min && val < min) return false;
    return validate ? validate(val) : true;
  };
  const errorId = `assistant-${type}-error`;
  return (
    <form
      noValidate
      className="flex flex-wrap gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        if (ok(v)) onDone(v);
        else setBad(true);
      }}
    >
      <input
        type={type}
        inputMode={type === "number" ? "numeric" : undefined}
        min={min}
        max={max}
        value={v}
        onChange={(e) => { setV(e.target.value); setBad(false); }}
        className="field flex-1 py-2"
        aria-invalid={bad || undefined}
        aria-label={fieldLabel}
        aria-describedby={bad ? errorId : undefined}
        autoFocus
      />
      <button type="submit" className="btn-brand px-4 py-2">{label}</button>
      {bad && (
        <p id={errorId} role="alert" className="field-error w-full">
          {typeof errorText === "function" ? errorText(v) : errorText}
        </p>
      )}
    </form>
  );
}

"use client";

import { useEffect, useMemo, useState } from "react";
import { Plus, Trash2, TrendingDown } from "lucide-react";

interface Option { id: number; name: string; rent: string; utilities: string; wifi: string; transport: string }
const KEY = "myroomza:budget-v1";
const zar = new Intl.NumberFormat("en-ZA", { style: "currency", currency: "ZAR", maximumFractionDigits: 0 });
const n = (v: string) => { const x = Number(String(v).replace(/[^\d.]/g, "")); return Number.isFinite(x) ? x : 0; };
const blank = (id: number, name: string): Option => ({ id, name, rent: "", utilities: "", wifi: "", transport: "" });

/** Compares the true monthly cost of up to 3 places against your income. Saved on this device only. */
export function BudgetCalculator({ initialRent = "" }: { initialRent?: string }) {
  const [income, setIncome] = useState("");
  const [food, setFood] = useState("1800");
  const [other, setOther] = useState("600");
  const [opts, setOpts] = useState<Option[]>([{ ...blank(1, "Place A"), rent: initialRent }, blank(2, "Place B")]);

  // Restoring saved values from localStorage after hydration is a deliberate sync with an external store.
  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    try {
      const s = JSON.parse(localStorage.getItem(KEY) ?? "null");
      if (s && typeof s === "object") {
        if (typeof s.income === "string") setIncome(s.income);
        if (typeof s.food === "string") setFood(s.food);
        if (typeof s.other === "string") setOther(s.other);
        if (Array.isArray(s.opts) && s.opts.length) setOpts(s.opts.slice(0, 3).map((o: Option, i: number) => ({ ...blank(i + 1, `Place ${"ABC"[i]}`), ...o, id: i + 1, ...(i === 0 && initialRent ? { rent: initialRent } : {}) })));
      }
    } catch { /* ignore */ }
  }, [initialRent]);
  /* eslint-enable react-hooks/set-state-in-effect */
  useEffect(() => { try { localStorage.setItem(KEY, JSON.stringify({ income, food, other, opts })); } catch { /* ignore */ } }, [income, food, other, opts]);

  const inc = n(income);
  const rows = useMemo(() => opts.map((o) => {
    const total = n(o.rent) + n(o.utilities) + n(o.wifi) + n(o.transport) + n(food) + n(other);
    const rentShare = inc > 0 ? (n(o.rent) / inc) * 100 : null;
    return { o, total, left: inc - total, rentShare };
  }), [opts, inc, food, other]);
  const best = rows.filter((r) => n(r.o.rent) > 0).sort((a, b) => a.total - b.total)[0];
  const upd = (id: number, k: keyof Option, v: string) => setOpts((s) => s.map((o) => (o.id === id ? { ...o, [k]: v } : o)));
  const money = (id: string, label: string, v: string, set: (v: string) => void, hint?: string) => (
    <div>
      <label htmlFor={id} className="mb-1 block text-xs font-semibold text-navy-900">{label}</label>
      <div className="relative"><span aria-hidden className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted">R</span>
        <input id={id} inputMode="numeric" value={v} onChange={(e) => set(e.target.value.replace(/[^\d]/g, "").slice(0, 7))} placeholder="0" className="field !min-h-11 pl-7 text-sm" /></div>
      {hint && <p className="mt-0.5 text-[11px] text-muted">{hint}</p>}
    </div>
  );
  const max = Math.max(1, ...rows.map((r) => r.total), inc);

  return (
    <div className="space-y-6">
      <section className="card grid gap-4 p-5 sm:grid-cols-3" aria-label="Your monthly figures">
        {money("b-inc", "Your monthly income", income, setIncome, "Allowance, bursary or NSFAS living allowance, plus any job")}
        {money("b-food", "Food and groceries", food, setFood)}
        {money("b-oth", "Phone, laundry and other", other, setOther)}
      </section>

      <div className="grid gap-4 lg:grid-cols-3">
        {rows.map(({ o, total, left, rentShare }, i) => (
          <section key={o.id} className={`card p-5 ${best?.o.id === o.id && rows.length > 1 ? "ring-2 ring-emerald-500" : ""}`} aria-label={o.name}>
            <div className="flex items-center justify-between gap-2">
              <label className="sr-only" htmlFor={`b-name-${o.id}`}>Name of option {i + 1}</label>
              <input id={`b-name-${o.id}`} value={o.name} onChange={(e) => upd(o.id, "name", e.target.value.slice(0, 30))} className="w-full rounded-lg border border-transparent px-2 py-1 text-lg font-bold text-navy-900 hover:border-line focus:border-royal-500" />
              {opts.length > 1 && <button type="button" onClick={() => setOpts((s) => s.filter((x) => x.id !== o.id))} aria-label={`Remove ${o.name}`} className="rounded-full p-2 text-muted hover:bg-royal-50"><Trash2 size={16} aria-hidden /></button>}
            </div>
            {best?.o.id === o.id && rows.length > 1 && <p className="mt-1 flex items-center gap-1 text-xs font-bold text-emerald-700"><TrendingDown size={14} aria-hidden /> Lowest total cost</p>}
            <div className="mt-3 grid grid-cols-2 gap-3">
              {money(`b-rent-${o.id}`, "Rent", o.rent, (v) => upd(o.id, "rent", v))}
              {money(`b-ut-${o.id}`, "Utilities", o.utilities, (v) => upd(o.id, "utilities", v), "If not included")}
              {money(`b-wf-${o.id}`, "Wi-Fi / data", o.wifi, (v) => upd(o.id, "wifi", v))}
              {money(`b-tr-${o.id}`, "Transport", o.transport, (v) => upd(o.id, "transport", v), "To campus, per month")}
            </div>
            <div className="mt-4 border-t border-line pt-3">
              <div className="flex items-baseline justify-between"><span className="text-sm text-muted">Total per month</span><span className="text-xl font-extrabold text-navy-900">{zar.format(total)}</span></div>
              <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-royal-50" aria-hidden><div className={`h-full rounded-full ${inc > 0 && total > inc ? "bg-coral-600" : "bg-royal-600"}`} style={{ width: `${Math.min(100, (total / max) * 100)}%` }} /></div>
              {inc > 0 && <p className={`mt-2 text-sm font-semibold ${left < 0 ? "text-coral-700" : "text-emerald-700"}`}>{left < 0 ? `${zar.format(-left)} over your income` : `${zar.format(left)} left over`}</p>}
              {rentShare != null && n(o.rent) > 0 && <p className="text-xs text-muted">Rent is {rentShare.toFixed(0)}% of your income{rentShare > 40 ? ". That is above the usual 40% guide." : "."}</p>}
            </div>
          </section>
        ))}
        {opts.length < 3 && (
          <button type="button" onClick={() => setOpts((s) => [...s, blank(Math.max(...s.map((x) => x.id)) + 1, `Place ${"ABC"[s.length]}`)])}
            className="flex min-h-40 items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-line font-semibold text-royal-700 hover:bg-royal-50"><Plus size={18} aria-hidden /> Compare another place</button>
        )}
      </div>
      <p className="text-xs text-muted">Your numbers stay in this browser. Nothing is sent to MyRoomza. This is a planning aid, not financial advice.</p>
    </div>
  );
}

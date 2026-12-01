"use client";

import { useId, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { GraduationCap, MapPin, Search, Landmark } from "lucide-react";

export interface Suggestion { kind: "city" | "province" | "institution"; value: string; label: string; hint: string }

const icons = { city: MapPin, province: Landmark, institution: GraduationCap };
const budgets = [2500, 3500, 4500, 6000, 8000];
const quick: [string, string][] = [
  ["Under R3,500", "/accommodation?maxPrice=3500"],
  ["Single rooms", "/accommodation?roomType=single"],
  ["Shared rooms", "/accommodation?roomType=sharing-2"],
  ["Wi-Fi", "/accommodation?wifi=1"],
  ["Meals included", "/accommodation?meals=1"],
  ["Furnished", "/accommodation?furnished=1"],
];

export function SearchPanel({ suggestions }: { suggestions: Suggestion[] }) {
  const router = useRouter();
  const listId = useId();
  const [text, setText] = useState("");
  const [picked, setPicked] = useState<Suggestion | null>(null);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const [budget, setBudget] = useState("");

  const matches = useMemo(() => {
    const t = text.trim().toLowerCase();
    if (!t) return suggestions.filter((s) => s.kind !== "province").slice(0, 6);
    return suggestions.filter((s) => s.label.toLowerCase().includes(t) || s.hint.toLowerCase().includes(t)).slice(0, 8);
  }, [text, suggestions]);

  const choose = (s: Suggestion) => { setPicked(s); setText(s.label); setOpen(false); setActive(-1); };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const p = new URLSearchParams();
    if (picked && picked.label === text) p.set(picked.kind, picked.value);
    else if (text.trim()) p.set("q", text.trim());
    if (budget) p.set("maxPrice", budget);
    router.push(`/accommodation${p.size ? `?${p}` : ""}`);
  };

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") { e.preventDefault(); setOpen(true); setActive((i) => Math.min(i + 1, matches.length - 1)); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setActive((i) => Math.max(i - 1, 0)); }
    else if (e.key === "Enter" && open && active >= 0) { e.preventDefault(); choose(matches[active]); }
    else if (e.key === "Escape") setOpen(false);
  };

  return (
    <form onSubmit={submit} role="search" aria-label="Search student accommodation"
      className="rounded-2xl border border-white/60 bg-white p-3 shadow-panel sm:p-4">
      <div className="grid gap-3 md:grid-cols-[1fr_14rem_auto]">
        <div className="relative">
          <label htmlFor="search-where" className="mb-1 block text-xs font-bold uppercase tracking-wide text-muted">Where</label>
          <div className="relative">
            <Search size={18} aria-hidden className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />
            <input id="search-where" className="field pl-10" placeholder="City, suburb, university or residence"
              role="combobox" aria-expanded={open && matches.length > 0} aria-controls={listId} aria-autocomplete="list"
              aria-activedescendant={active >= 0 ? `${listId}-${active}` : undefined} autoComplete="off"
              value={text} onChange={(e) => { setText(e.target.value); setPicked(null); setOpen(true); setActive(-1); }}
              onFocus={() => setOpen(true)} onBlur={() => setTimeout(() => setOpen(false), 120)} onKeyDown={onKey} />
          </div>
          {open && matches.length > 0 && (
            <ul id={listId} role="listbox" aria-label="Suggestions"
              className="absolute z-30 mt-1 max-h-72 w-full overflow-auto rounded-xl border border-line bg-white py-1 shadow-lift">
              {matches.map((s, i) => {
                const Icon = icons[s.kind];
                return (
                  <li key={s.kind + s.value} id={`${listId}-${i}`} role="option" aria-selected={i === active}
                    onMouseDown={(e) => { e.preventDefault(); choose(s); }}
                    className={`flex cursor-pointer items-center gap-3 px-3 py-2.5 text-sm ${i === active ? "bg-royal-50" : "hover:bg-surface"}`}>
                    <Icon size={16} aria-hidden className="shrink-0 text-royal-600" />
                    <span className="font-semibold text-navy-900">{s.label}</span>
                    <span className="ml-auto text-xs text-muted">{s.hint}</span>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <div>
          <label htmlFor="search-budget" className="mb-1 block text-xs font-bold uppercase tracking-wide text-muted">Max budget / month</label>
          <select id="search-budget" className="field" value={budget} onChange={(e) => setBudget(e.target.value)}>
            <option value="">Any budget</option>
            {budgets.map((b) => <option key={b} value={b}>Up to R{b.toLocaleString("en-ZA")}</option>)}
          </select>
        </div>

        <div className="flex items-end">
          <button type="submit" className="btn btn-accent h-12 w-full md:w-auto md:px-8"><Search size={18} aria-hidden /> Search</button>
        </div>
      </div>

      {/* Quick filters live inside the panel so they are always attached to the search and share its width */}
      <div className="mt-3 flex items-center gap-2 border-t border-line pt-3">
        <span className="hidden shrink-0 text-xs font-bold uppercase tracking-wide text-muted sm:inline">Quick filters</span>
        <ul className="scrollbar-none -mr-1 flex min-w-0 flex-1 gap-2 overflow-x-auto pb-0.5" aria-label="Quick filters">
          {quick.map(([label, href]) => (
            <li key={label} className="shrink-0">
              <Link href={href} className="inline-flex h-9 items-center rounded-full border border-line bg-surface px-3.5 text-sm font-semibold text-navy-900 transition-colors hover:border-royal-500 hover:bg-royal-50">{label}</Link>
            </li>
          ))}
        </ul>
      </div>
    </form>
  );
}

"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { SlidersHorizontal, X } from "lucide-react";
import { AMENITY_KEYS, PROVIDER_TYPES, ROOM_TYPES } from "@/lib/types";
import { FUNDING_FILTERS, GENDER_POLICY, SA_ROOM_KINDS } from "@/lib/sa";

interface Opt { slug: string; name: string; group?: string }
interface Props {
  action: string; values: Record<string, string>;
  provinces: Opt[]; cities: Opt[]; institutions: Opt[]; activeCount: number;
  campuses?: { institution: string; name: string }[];
  /** Extra hidden params to preserve (e.g. view mode). */
  keep?: Record<string, string>;
  /** Keep the drawer behaviour at every screen width (used by the map page). */
  drawerOnly?: boolean;
}

const Group = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <fieldset className="border-t border-line pt-4"><legend className="mb-2 text-sm font-bold text-navy-900">{title}</legend>{children}</fieldset>
);

/**
 * One filter form, rendered as a sticky sidebar on desktop and a full-screen drawer on mobile.
 * It is a plain GET form, so filter state lives in the URL (shareable, back-button friendly).
 */
export function FilterPanel({ action, values, provinces, cities, institutions, campuses = [], activeCount, keep = {}, drawerOnly = false }: Props) {
  const lg = (cls: string) => (drawerOnly ? "" : cls);
  const [open, setOpen] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);
  const v = (k: string) => values[k] ?? "";

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    panelRef.current?.focus();
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", esc);
    return () => { document.body.style.overflow = prev; document.removeEventListener("keydown", esc); };
  }, [open]);

  const cityGroups = provinces.map((p) => ({ p, list: cities.filter((c) => c.group === p.slug) })).filter((g) => g.list.length);

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} aria-haspopup="dialog" aria-expanded={open}
        className={`btn btn-outline w-full ${lg("lg:hidden")}`}><SlidersHorizontal size={18} aria-hidden /> Filters{activeCount ? ` (${activeCount})` : ""}</button>

      <div ref={panelRef} tabIndex={-1} role={open ? "dialog" : undefined} aria-modal={open ? true : undefined} aria-label="Filters"
        className={`${open ? "fixed inset-0 z-[70] flex flex-col bg-white" : "hidden"} ${lg("lg:static lg:z-auto lg:flex lg:flex-col lg:bg-transparent")}`}>
        <div className={`flex items-center justify-between border-b border-line px-4 py-3 ${lg("lg:hidden")}`}>
          <h2 className="text-lg font-extrabold text-navy-900">Filters</h2>
          <button type="button" onClick={() => setOpen(false)} aria-label="Close filters" className="flex size-11 items-center justify-center rounded-full hover:bg-royal-50"><X size={22} aria-hidden /></button>
        </div>

        <form action={action} method="get" className={`flex min-h-0 flex-1 flex-col ${lg("lg:block")}`}>
          {Object.entries(keep).map(([k, val]) => <input key={k} type="hidden" name={k} value={val} />)}
          <div className={`flex-1 space-y-4 overflow-y-auto px-4 py-4 ${lg("lg:overflow-visible lg:p-0")}`}>
            <div>
              <label htmlFor="flt-q" className="mb-1 block text-sm font-bold text-navy-900">Search</label>
              <input id="flt-q" name="q" defaultValue={v("q")} maxLength={80} className="field" placeholder="Residence, suburb or city" />
            </div>
            <Group title="Location">
              <div className="space-y-3">
                <div><label htmlFor="flt-province" className="mb-1 block text-sm">Province</label>
                  <select id="flt-province" name="province" defaultValue={v("province")} className="field"><option value="">All provinces</option>{provinces.map((p) => <option key={p.slug} value={p.slug}>{p.name}</option>)}</select></div>
                <div><label htmlFor="flt-city" className="mb-1 block text-sm">City / town</label>
                  <select id="flt-city" name="city" defaultValue={v("city")} className="field"><option value="">All cities</option>
                    {cityGroups.map((g) => <optgroup key={g.p.slug} label={g.p.name}>{g.list.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}</optgroup>)}</select></div>
                <div><label htmlFor="flt-inst" className="mb-1 block text-sm">University / college</label>
                  <select id="flt-inst" name="institution" defaultValue={v("institution")} className="field"><option value="">Any</option>{institutions.map((i) => <option key={i.slug} value={i.slug}>{i.name}</option>)}</select></div>
                {v("institution") && campuses.some((c) => c.institution === v("institution")) && (
                  <div><label htmlFor="flt-campus" className="mb-1 block text-sm">Specific campus</label>
                    <select id="flt-campus" name="campus" defaultValue={v("campus")} className="field"><option value="">Any campus</option>{campuses.filter((c) => c.institution === v("institution")).map((c) => <option key={c.name} value={c.name}>{c.name}</option>)}</select>
                    <p className="mt-1 text-xs text-muted">Pick an institution and press Show results to see its campuses.</p></div>
                )}
                <div><label htmlFor="flt-dist" className="mb-1 block text-sm">Max distance from institution</label>
                  <select id="flt-dist" name="maxDistanceKm" defaultValue={v("maxDistanceKm")} className="field"><option value="">Any distance</option>{[1, 2, 5, 10, 20].map((d) => <option key={d} value={d}>Within {d} km</option>)}</select>
                  <p className="mt-1 text-xs text-muted">Straight-line distance. Needs an institution selected.</p></div>
              </div>
            </Group>
            <Group title="Monthly rent (ZAR)">
              <div className="grid grid-cols-2 gap-3">
                <div><label htmlFor="flt-min" className="mb-1 block text-sm">Min</label><input id="flt-min" name="minPrice" type="number" inputMode="numeric" min={0} step={100} defaultValue={v("minPrice")} className="field" /></div>
                <div><label htmlFor="flt-max" className="mb-1 block text-sm">Max</label><input id="flt-max" name="maxPrice" type="number" inputMode="numeric" min={0} step={100} defaultValue={v("maxPrice")} className="field" /></div>
              </div>
            </Group>
            <Group title="Funding (South Africa)">
              <div className="space-y-3">
                <select aria-label="Funding compatibility" name="funding" defaultValue={v("funding")} className="field"><option value="">Any funding</option>{FUNDING_FILTERS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
                <div><label htmlFor="flt-topup" className="mb-1 block text-sm">Max NSFAS top-up per month (R)</label><input id="flt-topup" name="maxTopUp" type="number" inputMode="numeric" min={0} step={50} defaultValue={v("maxTopUp")} className="field" /></div>
                <p className="text-xs text-muted">A top-up is the part of the rent above the NSFAS cap that the student pays. &ldquo;Accredited&rdquo; is what the provider declares. MyRoomza does not verify it.</p>
              </div>
            </Group>
            <Group title="Power, Wi-Fi and commute">
              <div className="space-y-3">
                <label className="flex min-h-9 items-center gap-2 text-sm"><input type="checkbox" name="wifiIncluded" value="1" defaultChecked={v("wifiIncluded") === "1"} className="size-5 accent-[var(--color-royal-600)]" />Wi-Fi included</label>
                <label className="flex min-h-9 items-center gap-2 text-sm"><input type="checkbox" name="backupPower" value="1" defaultChecked={v("backupPower") === "1"} className="size-5 accent-[var(--color-royal-600)]" />Backup power (solar, generator or inverter)</label>
                <select aria-label="Max walking time" name="maxWalkMinutes" defaultValue={v("maxWalkMinutes")} className="field"><option value="">Any walking time</option>{[5, 10, 15, 20, 30].map((m) => <option key={m} value={m}>Within {m} min walk</option>)}</select>
              </div>
            </Group>
            <Group title="Room type and gender policy">
              <div className="space-y-3">
                <select aria-label="Room type (student housing)" name="saRoom" defaultValue={v("saRoom")} className="field"><option value="">Any room type</option>{SA_ROOM_KINDS.map((k) => <option key={k} value={k}>{k}</option>)}</select>
                <select aria-label="Gender policy" name="gender" defaultValue={v("gender")} className="field"><option value="">Any gender policy</option>{GENDER_POLICY.map((k) => <option key={k} value={k}>{k}</option>)}</select>
              </div>
            </Group>
            <Group title="Room and sharing">
              <div className="space-y-3">
                <select aria-label="Room type" name="roomType" defaultValue={v("roomType")} className="field"><option value="">Any room type</option>{ROOM_TYPES.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
                <select aria-label="Bathroom" name="bathroom" defaultValue={v("bathroom")} className="field"><option value="">Any bathroom arrangement</option><option value="private">Private bathroom</option><option value="shared">Shared bathroom</option></select>
              </div>
            </Group>
            <Group title="Facilities">
              <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
                {[...AMENITY_KEYS, ["utilities", "Utilities included"] as const].map(([k, l]) => (
                  <label key={k} className="flex min-h-9 items-center gap-2 text-sm"><input type="checkbox" name={k} value="1" defaultChecked={v(k) === "1"} className="size-5 accent-[var(--color-royal-600)]" />{l}</label>
                ))}
              </div>
              <p className="mt-2 text-xs text-muted">Only listings where the provider stated the facility are matched.</p>
            </Group>
            <Group title="Availability and provider">
              <div className="space-y-3">
                <div><label htmlFor="flt-by" className="mb-1 block text-sm">Move in by</label><input id="flt-by" type="date" name="availableBy" defaultValue={v("availableBy")} className="field" /></div>
                <select aria-label="Provider type" name="providerType" defaultValue={v("providerType")} className="field"><option value="">Any provider type</option>{PROVIDER_TYPES.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
              </div>
            </Group>
            <div>
              <label htmlFor="flt-sort" className="mb-1 block text-sm font-bold text-navy-900">Sort by</label>
              <select id="flt-sort" name="sort" defaultValue={v("sort")} className="field">
                <option value="">Recommended</option><option value="price-asc">Lowest price</option><option value="price-desc">Highest price</option>
                <option value="recent">Recently added</option><option value="closest">Closest to selected institution</option><option value="relevance">Most relevant to search</option>
              </select>
            </div>
          </div>
          <div className={`flex gap-2 border-t border-line bg-white px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] ${lg("lg:mt-4 lg:border-0 lg:bg-transparent lg:p-0")}`}>
            <Link href={action} onClick={() => setOpen(false)} className="btn btn-outline flex-1">Clear all</Link>
            <button type="submit" className="btn btn-primary flex-[2]">Show results</button>
          </div>
        </form>
      </div>
    </>
  );
}

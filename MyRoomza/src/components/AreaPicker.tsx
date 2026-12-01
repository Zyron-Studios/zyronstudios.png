"use client";

import { useRouter } from "next/navigation";
import { useId, useState } from "react";
import { MapPinned } from "lucide-react";

export interface AreaGroup { province: { slug: string; name: string; count: number }; cities: { slug: string; name: string; count: number }[] }

/**
 * "Add an area first": choose a province or city, then open the full map filtered to it.
 * Deliberately not a search landmark (the home page already has one) and its label avoids the words used by the main search.
 */
export function AreaPicker({ groups, current, tone = "dark" }: { groups: AreaGroup[]; current?: string; tone?: "dark" | "light" }) {
  const router = useRouter();
  const id = useId();
  const [value, setValue] = useState(current ?? "");
  const dark = tone === "dark";
  return (
    <form className="w-full" onSubmit={(e) => {
      e.preventDefault();
      if (!value) router.push("/map");
      else { const [kind, slug] = value.split(":"); router.push(`/map?${kind === "province" ? "province" : "city"}=${encodeURIComponent(slug)}`); }
    }}>
      <label htmlFor={id} className={`mb-1.5 block text-sm font-semibold ${dark ? "text-white" : "text-navy-900"}`}>Choose your area</label>
      <div className="flex flex-col gap-2 sm:flex-row">
        <select id={id} value={value} onChange={(e) => setValue(e.target.value)}
          className={`field min-h-12 flex-1 ${dark ? "!border-white/25 !bg-white/10 !text-white [&_option]:text-navy-900 [&_optgroup]:text-navy-900" : ""}`}>
          <option value="">All of South Africa</option>
          {groups.map((g) => (
            <optgroup key={g.province.slug} label={g.province.name}>
              <option value={`province:${g.province.slug}`}>Whole of {g.province.name} ({g.province.count})</option>
              {g.cities.map((c) => <option key={c.slug} value={`city:${c.slug}`}>{c.name} ({c.count})</option>)}
            </optgroup>
          ))}
        </select>
        <button type="submit" className="btn btn-accent min-h-12 shrink-0"><MapPinned size={18} aria-hidden /> Show residences</button>
      </div>
    </form>
  );
}

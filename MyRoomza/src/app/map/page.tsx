import type { Metadata } from "next";
import Link from "next/link";
import { List, Map as MapIcon } from "lucide-react";
import { FilterPanel } from "@/components/FilterPanel";
import { MapSearch, type MapItem } from "@/components/MapSearch";
import { toCardData } from "@/components/ResidenceCard";
import { RememberSearch } from "@/components/RememberSearch";
import { searchResidences } from "@/lib/repo";
import { parseQuery, withParam, type SP } from "@/lib/query";
import { filterOptions } from "@/lib/filterOptions";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Explore the map",
  description: "See student accommodation across South Africa on a map, with clustering and filters.",
  alternates: { canonical: "/map" },
};

export default async function MapPage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const { query, values, chips, error } = parseQuery(sp);
  const results = error ? [] : searchResidences(query);
  const mapped: MapItem[] = [], unmapped = [];
  for (const { r, distanceKm } of results) {
    const card = toCardData(r, distanceKm);
    if (r.lat != null && r.lng != null) mapped.push({ ...card, lat: r.lat, lng: r.lng });
    else unmapped.push(card);
  }
  const opts = filterOptions();

  return (
    <div className="mx-auto max-w-[96rem] px-4 py-6 sm:px-6">
      <RememberSearch />
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-navy-900 sm:text-3xl">Explore the map</h1>
          <p className="text-sm text-muted">Markers use each listing&apos;s saved coordinates. Approximate locations are labelled.</p>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-44"><FilterPanel drawerOnly action="/map" values={values} activeCount={chips.length} {...opts} /></div>
          <div role="group" aria-label="View mode" className="hidden rounded-xl border border-line bg-white p-1 shadow-card sm:inline-flex">
            <Link href={withParam("/accommodation", values)} className="inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-sm font-semibold text-navy-900 hover:bg-royal-50"><List size={16} aria-hidden /> List</Link>
            <span aria-current="page" className="inline-flex items-center gap-1.5 rounded-lg bg-royal-600 px-4 py-2 text-sm font-semibold text-white"><MapIcon size={16} aria-hidden /> Map</span>
          </div>
        </div>
      </div>
      {error && <p role="alert" className="mb-3 rounded-xl bg-coral-100 p-3 text-sm font-semibold text-coral-700">{error}</p>}
      <MapSearch key={JSON.stringify(values)} items={mapped} unmapped={unmapped} />
    </div>
  );
}

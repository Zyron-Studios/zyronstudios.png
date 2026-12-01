import type { Metadata } from "next";
import Link from "next/link";
import { List, Map as MapIcon, SearchX, X } from "lucide-react";
import { ResidenceCard } from "@/components/ResidenceCard";
import { FilterPanel } from "@/components/FilterPanel";
import { Pagination } from "@/components/Pagination";
import { RememberSearch } from "@/components/RememberSearch";
import { searchResidences, hasDemoListings } from "@/lib/repo";
import { parseQuery, withParam, type SP } from "@/lib/query";
import { filterOptions } from "@/lib/filterOptions";

export const dynamic = "force-dynamic";
const PAGE_SIZE = 12;

export async function generateMetadata({ searchParams }: { searchParams: Promise<SP> }): Promise<Metadata> {
  const filtered = Object.keys(await searchParams).length > 0;
  return {
    title: "Find student accommodation",
    description: "Browse student accommodation across South Africa by city, province, institution, budget and facilities.",
    alternates: { canonical: "/accommodation" },
    // Filtered/paginated URLs are not indexed, avoiding thin duplicate pages.
    robots: filtered ? { index: false, follow: true } : undefined,
  };
}

export default async function AccommodationPage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const { query, values, chips, error, page } = parseQuery(sp);
  const results = error ? [] : searchResidences(query);
  const pages = Math.max(1, Math.ceil(results.length / PAGE_SIZE));
  const current = Math.min(page, pages);
  const slice = results.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE);
  const opts = filterOptions();
  const demo = hasDemoListings();
  const mapHref = withParam("/map", { ...values, page: "" });

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <RememberSearch />
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-navy-900">Find student accommodation</h1>
          <p className="mt-1 text-muted">Search, filter and compare residences across South Africa.</p>
        </div>
        <div role="group" aria-label="View mode" className="inline-flex rounded-xl border border-line bg-white p-1 shadow-card">
          <span aria-current="page" className="inline-flex items-center gap-1.5 rounded-lg bg-royal-600 px-4 py-2 text-sm font-semibold text-white"><List size={16} aria-hidden /> List</span>
          <Link href={mapHref} className="inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-sm font-semibold text-navy-900 hover:bg-royal-50"><MapIcon size={16} aria-hidden /> Map</Link>
        </div>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[19rem_1fr]">
        <aside className="lg:sticky lg:top-24 lg:max-h-[calc(100dvh-7rem)] lg:self-start lg:overflow-y-auto lg:pr-2" aria-label="Filters">
          <FilterPanel action="/accommodation" values={values} activeCount={chips.length} {...opts} />
        </aside>

        <section aria-label="Results">
          {chips.length > 0 && (
            <div className="mb-4 flex flex-wrap items-center gap-2" aria-label="Active filters">
              {chips.map((c) => (
                <Link key={c.key} href={withParam("/accommodation", values, c.key)} className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-royal-100 bg-royal-50 px-3 text-sm font-semibold text-royal-700 hover:bg-royal-100">
                  {c.label} <X size={14} aria-hidden /><span className="sr-only">Remove filter</span>
                </Link>
              ))}
              <Link href="/accommodation" className="text-sm font-semibold text-coral-700 underline">Clear all</Link>
            </div>
          )}

          {error && <p role="alert" className="mb-4 rounded-xl bg-coral-100 p-3 text-sm font-semibold text-coral-700">{error}</p>}
          {!error && (
            <p className="mb-4 text-sm text-muted" role="status" aria-live="polite">
              {results.length} {demo ? "demo " : ""}listing{results.length === 1 ? "" : "s"} found
              {pages > 1 && ` · page ${current} of ${pages}`}
            </p>
          )}

          {slice.length > 0 ? (
            <ul className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
              {slice.map(({ r, distanceKm }, i) => <li key={r.id}><ResidenceCard r={r} distanceKm={distanceKm} priority={i < 2} /></li>)}
            </ul>
          ) : !error && (
            <div className="card flex flex-col items-center gap-3 p-10 text-center">
              <SearchX size={40} aria-hidden className="text-royal-600" />
              <h2 className="text-xl font-bold text-navy-900">No listings match your search</h2>
              <p className="max-w-md text-muted">Try widening your budget, choosing a nearby city, or removing some filters. Some areas may not have listings yet.</p>
              <Link href="/accommodation" className="btn btn-primary">Clear all filters</Link>
            </div>
          )}
          <Pagination page={current} pages={pages} hrefFor={(p) => withParam("/accommodation", values, undefined, { page: p > 1 ? String(p) : "" })} />
        </section>
      </div>
    </div>
  );
}

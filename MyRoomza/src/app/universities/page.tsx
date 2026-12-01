import type { Metadata } from "next";
import Link from "next/link";
import { PageBand } from "@/components/PageHeader";
import { countForInstitution, getInstitutions, getProvinces, cityName } from "@/lib/repo";
import type { InstitutionType } from "@/lib/types";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Universities and colleges",
  description: "Directory of South African public universities and TVET colleges. Find student accommodation near each campus.",
  alternates: { canonical: "/universities" },
};

const KINDS: [string, string, InstitutionType[]][] = [
  ["university", "Universities", ["university", "comprehensive-university", "university-of-technology"]],
  ["tvet", "TVET colleges", ["tvet-college"]],
  ["private", "Private institutions", ["private-institution"]],
];
const TYPE_LABEL: Record<InstitutionType, string> = {
  university: "University", "comprehensive-university": "Comprehensive university", "university-of-technology": "University of technology",
  "tvet-college": "Public TVET college", "private-institution": "Private institution", other: "Institution",
};
const order = (t: InstitutionType) => (t === "tvet-college" ? 1 : t === "private-institution" || t === "other" ? 2 : 0);

export default async function UniversitiesPage({ searchParams }: { searchParams: Promise<{ q?: string; province?: string; kind?: string }> }) {
  const sp = await searchParams;
  const q = sp.q?.trim().toLowerCase().slice(0, 80) ?? "";
  const kind = KINDS.find(([k]) => k === sp.kind);
  const provinces = getProvinces();
  const list = getInstitutions()
    .filter((i) => {
      if (sp.province && i.province !== sp.province) return false;
      if (kind && !kind[2].includes(i.type)) return false;
      if (!q) return true;
      return [i.name, i.shortName ?? "", ...i.campuses.flatMap((c) => [c.name, cityName(c.city)])].join(" ").toLowerCase().includes(q);
    })
    .sort((a, b) => order(a.type) - order(b.type) || a.name.localeCompare(b.name));
  return (
    <>
      <PageBand crumbs={[{ label: "Home", href: "/" }, { label: "Universities & colleges" }]} title="Universities and colleges"
        intro="All 26 public universities and all 50 public TVET colleges, based on the Department of Higher Education and Training's published lists. Campus locations are still being added and verified, and private institutions are not listed yet." />
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
        <form method="get" className="card grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-[1fr_14rem_14rem_auto]" role="search" aria-label="Search institutions">
          <div><label htmlFor="iq" className="mb-1 block text-sm font-semibold">Institution, campus or city</label><input id="iq" name="q" defaultValue={sp.q} maxLength={80} className="field" /></div>
          <div><label htmlFor="ik" className="mb-1 block text-sm font-semibold">Type</label>
            <select id="ik" name="kind" defaultValue={kind?.[0] ?? ""} className="field"><option value="">All types</option>{KINDS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></div>
          <div><label htmlFor="ip" className="mb-1 block text-sm font-semibold">Province</label>
            <select id="ip" name="province" defaultValue={sp.province ?? ""} className="field"><option value="">All provinces</option>{provinces.map((p) => <option key={p.slug} value={p.slug}>{p.name}</option>)}</select></div>
          <div className="flex items-end"><button className="btn btn-primary w-full">Search</button></div>
        </form>
        <p className="mt-4 text-sm text-muted" role="status">{list.length} institution{list.length === 1 ? "" : "s"}</p>
        {list.length ? (
          <ul className="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {list.map((i) => {
              const n = countForInstitution(i.slug);
              const where = [provinces.find((p) => p.slug === i.province)?.name, [...new Set(i.campuses.map((c) => cityName(c.city)))].join(", ")].filter(Boolean).join(" · ");
              return (
                <li key={i.slug}><Link href={`/universities/${i.slug}`} className="card card-hover flex h-full flex-col p-5">
                  <span className="flex items-center justify-between gap-2">
                    <span className="flex size-11 items-center justify-center rounded-xl bg-royal-50 text-sm font-extrabold text-royal-700">{(i.shortName ?? i.name).slice(0, 4)}</span>
                    <span className="rounded-full bg-surface px-2.5 py-1 text-xs font-semibold text-muted">{TYPE_LABEL[i.type]}</span>
                  </span>
                  <span className="mt-3 text-lg font-bold text-navy-900">{i.name}</span>
                  <span className="text-sm text-muted">{where}</span>
                  <span className="mt-auto pt-3 text-sm font-semibold text-royal-700">
                    {n ? `${n} nearby listing${n === 1 ? "" : "s"}` : i.campuses.length ? "No linked listings yet" : "Campus locations not added yet"}
                  </span>
                </Link></li>
              );
            })}
          </ul>
        ) : <div className="card mt-4 p-8 text-center text-muted">No institutions match. Try a different name or clear the filters.</div>}
      </div>
    </>
  );
}

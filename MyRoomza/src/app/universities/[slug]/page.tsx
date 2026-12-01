import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ExternalLink } from "lucide-react";
import { PageBand } from "@/components/PageHeader";
import { ResidenceCard } from "@/components/ResidenceCard";
import { cityName, getInstitution, provinceName, searchResidences } from "@/lib/repo";

export const dynamic = "force-dynamic";
type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const i = getInstitution((await params).slug);
  if (!i) return {};
  return {
    title: `Student accommodation near ${i.name}`,
    description: `Find student accommodation near ${i.name} (${[cityName(i.campuses[0]?.city ?? null), provinceName(i.province)].filter(Boolean).join(", ")}). Compare prices and see distances to campus.`,
    alternates: { canonical: `/universities/${i.slug}` },
  };
}

export default async function InstitutionPage({ params }: Props) {
  const i = getInstitution((await params).slug);
  if (!i || !i.active) notFound();
  // Only residences explicitly linked to this institution are shown (never "same province" guesses).
  const results = searchResidences({ institution: i.slug, sort: "closest" });
  return (
    <>
      <PageBand crumbs={[{ label: "Home", href: "/" }, { label: "Universities", href: "/universities" }, { label: i.shortName ?? i.name }]}
        title={`Accommodation near ${i.name}`} intro={`${provinceName(i.province)} · ${results.length} linked listing${results.length === 1 ? "" : "s"}`}>
        <div className="mt-5 flex flex-wrap gap-3">
          <Link href={`/accommodation?institution=${i.slug}`} className="btn btn-accent">Filter and sort</Link>
          <Link href={`/map?institution=${i.slug}`} className="btn border border-white/40 text-white hover:bg-white/10">View on map</Link>
          {i.website && <a href={i.website} rel="noopener noreferrer" target="_blank" className="btn border border-white/40 text-white hover:bg-white/10">Official website <ExternalLink size={15} aria-hidden /></a>}
        </div>
      </PageBand>
      <div className="mx-auto max-w-7xl space-y-12 px-4 py-12 sm:px-6">
        <section aria-labelledby="cp-h">
          <h2 id="cp-h" className="text-xl font-extrabold text-navy-900">Campuses</h2>
          {i.campuses.length === 0 && (
            <p className="mt-3 rounded-2xl border border-dashed border-line bg-surface p-5 text-sm text-muted">
              No campus locations have been added for this institution yet, so distances can&apos;t be shown.
              {i.website && <> See the <a className="font-semibold text-royal-700 underline" href={i.website} target="_blank" rel="noopener noreferrer">official website</a> for campus addresses.</>}
            </p>
          )}
          <ul className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {i.campuses.map((c) => (
              <li key={c.name} className="card p-4">
                <p className="font-bold text-navy-900">{c.name}</p>
                <p className="text-sm text-muted">{cityName(c.city)}</p>
                <p className="mt-2 text-xs font-semibold text-muted">{c.coordinatesVerified ? "Coordinates verified" : "Approximate coordinates, not yet verified"}</p>
              </li>
            ))}
          </ul>
        </section>
        <section aria-labelledby="ls-h">
          <h2 id="ls-h" className="text-xl font-extrabold text-navy-900">Nearby residences</h2>
          {results.length ? <ul className="mt-4 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">{results.map(({ r, distanceKm }) => <li key={r.id}><ResidenceCard r={r} distanceKm={distanceKm} /></li>)}</ul>
            : <div className="card mt-4 p-8 text-center"><p className="text-muted">No residences are linked to this institution yet.</p>{i.campuses[0] ? <Link href={`/cities/${i.campuses[0].city}`} className="btn btn-primary mt-4">Browse the city</Link> : <Link href={`/provinces/${i.province}`} className="btn btn-primary mt-4">Browse {provinceName(i.province)}</Link>}</div>}
        </section>
      </div>
    </>
  );
}

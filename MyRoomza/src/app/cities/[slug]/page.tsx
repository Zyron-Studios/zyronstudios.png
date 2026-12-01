import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PageBand } from "@/components/PageHeader";
import { ResidenceCard } from "@/components/ResidenceCard";
import { getCity, getInstitutions, provinceName, searchResidences } from "@/lib/repo";

export const dynamic = "force-dynamic";
type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const c = getCity((await params).slug);
  if (!c) return {};
  const n = searchResidences({ city: c.slug }).length;
  return {
    title: `Student accommodation in ${c.name}`,
    description: `Find student accommodation in ${c.name}, ${provinceName(c.province)}. Compare prices, facilities and locations near universities and colleges.`,
    alternates: { canonical: `/cities/${c.slug}` },
    robots: n === 0 ? { index: false, follow: true } : undefined, // avoid indexing empty/thin pages
  };
}

export default async function CityPage({ params }: Props) {
  const c = getCity((await params).slug);
  if (!c) notFound();
  const results = searchResidences({ city: c.slug });
  const suburbs = [...new Set(results.map((x) => x.r.suburb).filter(Boolean))] as string[];
  const insts = getInstitutions().filter((i) => i.campuses.some((cp) => cp.city === c.slug));
  return (
    <>
      <PageBand crumbs={[{ label: "Home", href: "/" }, { label: "Provinces", href: "/provinces" }, { label: provinceName(c.province), href: `/provinces/${c.province}` }, { label: c.name }]}
        title={`Student accommodation in ${c.name}`} intro={`${results.length} listing${results.length === 1 ? "" : "s"} in ${c.name}, ${provinceName(c.province)}.`}>
        <div className="mt-5 flex flex-wrap gap-3">
          <Link href={`/accommodation?city=${c.slug}`} className="btn btn-accent">Filter and sort</Link>
          <Link href={`/map?city=${c.slug}`} className="btn border border-white/40 text-white hover:bg-white/10">View on map</Link>
        </div>
      </PageBand>
      <div className="mx-auto max-w-7xl space-y-12 px-4 py-12 sm:px-6">
        {insts.length > 0 && (
          <section aria-labelledby="ci-h"><h2 id="ci-h" className="text-xl font-extrabold text-navy-900">Institutions with a campus in {c.name}</h2>
            <ul className="mt-3 flex flex-wrap gap-2">{insts.map((i) => <li key={i.slug}><Link className="inline-flex min-h-10 items-center rounded-full border border-line bg-white px-4 text-sm font-semibold text-navy-900 hover:border-royal-500" href={`/universities/${i.slug}`}>{i.name}</Link></li>)}</ul></section>
        )}
        {suburbs.length > 0 && (
          <section aria-labelledby="su-h"><h2 id="su-h" className="text-xl font-extrabold text-navy-900">Suburbs with listings</h2>
            <ul className="mt-3 flex flex-wrap gap-2">{suburbs.map((s) => <li key={s}><Link className="inline-flex min-h-10 items-center rounded-full bg-royal-50 px-4 text-sm font-semibold text-royal-700 hover:bg-royal-100" href={`/accommodation?city=${c.slug}&q=${encodeURIComponent(s)}`}>{s}</Link></li>)}</ul></section>
        )}
        <section aria-labelledby="li-h"><h2 id="li-h" className="sr-only">Listings</h2>
          {results.length ? <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">{results.map(({ r }) => <li key={r.id}><ResidenceCard r={r} /></li>)}</ul>
            : <div className="card p-8 text-center"><p className="text-muted">No residences are listed in {c.name} yet.</p><Link href="/accommodation" className="btn btn-primary mt-4">Search other areas</Link></div>}
        </section>
      </div>
    </>
  );
}

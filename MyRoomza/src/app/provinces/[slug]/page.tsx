import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PageBand } from "@/components/PageHeader";
import { ResidenceCard } from "@/components/ResidenceCard";
import { countsBy, getCities, getInstitutions, getProvince, searchResidences } from "@/lib/repo";

export const dynamic = "force-dynamic";
type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = getProvince((await params).slug);
  if (!p) return {};
  return {
    title: `Student accommodation in ${p.name}`,
    description: `Find student accommodation in ${p.name}: cities, universities and colleges, and residences listed on MyRoomza.`,
    alternates: { canonical: `/provinces/${p.slug}` },
  };
}

export default async function ProvincePage({ params }: Props) {
  const p = getProvince((await params).slug);
  if (!p) notFound();
  const cities = getCities({ province: p.slug }), insts = getInstitutions({ province: p.slug });
  const counts = countsBy("city_slug");
  const listings = searchResidences({ province: p.slug });
  return (
    <>
      <PageBand crumbs={[{ label: "Home", href: "/" }, { label: "Provinces", href: "/provinces" }, { label: p.name }]} title={`Student accommodation in ${p.name}`}
        intro={`${cities.length} cities and ${insts.length} institutions in our directory.`}>
        <Link href={`/accommodation?province=${p.slug}`} className="btn btn-accent mt-5">Search all of {p.name}</Link>
      </PageBand>
      <div className="mx-auto max-w-7xl space-y-14 px-4 py-12 sm:px-6">
        <section aria-labelledby="c-h">
          <h2 id="c-h" className="text-2xl font-extrabold text-navy-900">Cities and towns</h2>
          <ul className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-4">
            {cities.map((c) => (
              <li key={c.slug}><Link href={`/cities/${c.slug}`} className="card card-hover block p-4"><span className="font-bold text-navy-900">{c.name}</span>
                <span className="mt-0.5 block text-sm text-muted">{counts[c.slug] ? `${counts[c.slug]} listing${counts[c.slug] === 1 ? "" : "s"}` : "No listings yet"}</span></Link></li>
            ))}
          </ul>
        </section>
        <section aria-labelledby="i-h">
          <h2 id="i-h" className="text-2xl font-extrabold text-navy-900">Universities and colleges</h2>
          {insts.length ? (
            <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {insts.map((i) => <li key={i.slug}><Link href={`/universities/${i.slug}`} className="card card-hover block p-4"><span className="font-bold text-navy-900">{i.name}</span><span className="block text-sm text-muted">{i.campuses.length} campus{i.campuses.length === 1 ? "" : "es"} listed</span></Link></li>)}
            </ul>
          ) : <p className="mt-3 text-muted">No institutions have been added for this province yet.</p>}
        </section>
        <section aria-labelledby="l-h">
          <h2 id="l-h" className="text-2xl font-extrabold text-navy-900">Residences in {p.name}</h2>
          {listings.length ? (
            <ul className="mt-4 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">{listings.slice(0, 8).map(({ r }) => <li key={r.id}><ResidenceCard r={r} /></li>)}</ul>
          ) : <p className="card mt-4 p-6 text-muted">No residences have been listed in {p.name} yet.</p>}
        </section>
      </div>
    </>
  );
}

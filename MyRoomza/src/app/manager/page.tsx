import Link from "next/link";
import { redirect } from "next/navigation";
import { BedDouble, Building2, ClipboardList, Users } from "lucide-react";
import { requireProvider } from "@/server/auth";
import { get } from "@/server/db";
import { getResidencesByProvider, cityName } from "@/lib/repo";
import { bedsFor, kpis } from "@/server/manager";
import { Kpi, Notice, Pill } from "@/components/ManagerUi";
import { clearSampleDataAction, generateBedsAction, loadSampleDataAction } from "@/app/actions/manager";
import { nsfasState } from "@/lib/sa";

export default async function ManagerOverview({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const u = await requireProvider();
  const sp = await searchParams;
  if (!get("SELECT 1 FROM provider_profiles WHERE user_id = ?", u.id)) redirect("/provider/onboarding");
  const props = getResidencesByProvider(u.id);
  const ids = props.map((p) => p.id);
  const k = kpis(ids);
  const beds = bedsFor(ids);

  return (
    <div className="space-y-6">
      <div><h1 className="text-3xl font-extrabold text-navy-900">Residence manager</h1><p className="text-muted">Beds, applicants and tenants across your properties.</p></div>
      {sp.sample === "loaded" && <Notice>Sample beds, applicants and tenants added. They are labelled Sample and can be removed at any time.</Notice>}
      {sp.sample === "cleared" && <Notice>Sample data removed.</Notice>}
      {sp.sample === "exists" && <Notice tone="err">Sample data is already loaded for that property.</Notice>}

      <section aria-label="Portfolio" className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        <Kpi label="Total beds" value={k.beds} />
        <Kpi label="Occupancy" value={`${k.occupancy}%`} hint={`${k.occupied} occupied · ${k.reserved} reserved`} />
        <Kpi label="Available beds" value={k.vacant} />
        <Kpi label="Pending applications" value={k.pending} />
        <Kpi label="NSFAS vs private" value={`${k.nsfas} / ${k.privateT}`} hint="Active tenants" />
      </section>

      {props.length === 0 ? (
        <div className="card flex flex-col items-center gap-3 p-10 text-center">
          <Building2 size={36} aria-hidden className="text-royal-600" />
          <h2 className="text-xl font-bold text-navy-900">Add a property to start managing beds</h2>
          <Link href="/provider" className="btn btn-primary">Go to my listings</Link>
        </div>
      ) : (
        <ul className="space-y-4">
          {props.map((p) => {
            const pb = beds.filter((b) => b.residence_id === p.id);
            const occ = pb.filter((b) => b.status === "occupied").length, res = pb.filter((b) => b.status === "reserved").length;
            const st = nsfasState(p.sa);
            const hasSample = pb.some((b) => b.is_demo === 1);
            return (
              <li key={p.id} className="card p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-bold text-navy-900">{p.name}</h2>
                    <p className="text-sm text-muted">{[p.suburb, cityName(p.citySlug)].filter(Boolean).join(", ") || "Location not set"}</p>
                    <p className="mt-2 flex flex-wrap gap-1.5"><Pill tone={p.status === "published" ? "green" : "grey"}>{p.status}</Pill>
                      <Pill tone={st === "accredited" ? "green" : st === "claimed" ? "amber" : "grey"}>{st === "accredited" ? "NSFAS accredited (declared)" : st === "claimed" ? "NSFAS: number missing" : "Non-NSFAS"}</Pill>
                      {!p.sa && <Pill tone="amber">SA details not filled in</Pill>}</p>
                  </div>
                  <Link href={`/manager/properties/${p.id}`} className="btn btn-primary !min-h-10"><BedDouble size={16} aria-hidden /> Manage beds and details</Link>
                </div>
                {pb.length > 0 ? (
                  <div className="mt-4">
                    <div className="flex h-3 overflow-hidden rounded-full bg-slate-100" role="img" aria-label={`${occ} occupied, ${res} reserved, ${pb.length - occ - res} vacant of ${pb.length} beds`}>
                      <span className="bg-royal-600" style={{ width: `${(occ / pb.length) * 100}%` }} /><span className="bg-amber-400" style={{ width: `${(res / pb.length) * 100}%` }} />
                    </div>
                    <p className="mt-1 text-xs text-muted">{occ} occupied · {res} reserved · {pb.length - occ - res} vacant · {pb.length} beds</p>
                  </div>
                ) : <p className="mt-4 rounded-xl bg-surface p-3 text-sm text-muted">No beds recorded yet. Generate them from your room options, add them by hand, or load labelled sample data to explore the portal.</p>}
                <div className="mt-4 flex flex-wrap gap-2">
                  {!pb.some((b) => !b.is_demo) && <form action={generateBedsAction}><input type="hidden" name="residenceId" value={p.id} /><input type="hidden" name="back" value="/manager" /><button className="btn btn-outline !min-h-10">Generate beds from room options</button></form>}
                  {hasSample
                    ? <form action={clearSampleDataAction}><input type="hidden" name="residenceId" value={p.id} /><input type="hidden" name="back" value="/manager" /><button className="btn btn-outline !min-h-10 !text-coral-700">Remove sample data</button></form>
                    : <form action={loadSampleDataAction}><input type="hidden" name="residenceId" value={p.id} /><input type="hidden" name="back" value="/manager" /><button className="btn btn-outline !min-h-10">Load sample data</button></form>}
                </div>
              </li>
            );
          })}
        </ul>
      )}
      <div className="grid gap-3 sm:grid-cols-2">
        <Link href="/manager/applications" className="card flex items-center gap-3 p-4 font-semibold text-navy-900 hover:shadow-lift"><ClipboardList size={20} aria-hidden className="text-royal-600" /> Screen applications</Link>
        <Link href="/manager/tenants" className="card flex items-center gap-3 p-4 font-semibold text-navy-900 hover:shadow-lift"><Users size={20} aria-hidden className="text-royal-600" /> Active tenants and leases</Link>
      </div>
    </div>
  );
}

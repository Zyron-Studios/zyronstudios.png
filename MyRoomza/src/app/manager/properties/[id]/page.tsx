import Link from "next/link";
import { notFound } from "next/navigation";
import { requireProvider } from "@/server/auth";
import { getResidenceById, getInstitution } from "@/lib/repo";
import { bedsFor } from "@/server/manager";
import { SaForm } from "@/components/SaForm";
import { Notice, Pill, SamplePill } from "@/components/ManagerUi";
import { addBedsAction, deleteBedAction, generateBedsAction, setBedStatusAction } from "@/app/actions/manager";
import { SA_ROOM_KINDS } from "@/lib/sa";

const ERR: Record<string, string> = { bed: "Enter a unit name and a bed count.", limit: "That would exceed 400 beds.", hasbeds: "This property already has beds.", norooms: "Add room options to the listing first.", occupied: "That bed is occupied. End the tenant's lease to free it." };

export default async function PropertyPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | undefined>> }) {
  const u = await requireProvider();
  const { id } = await params;
  const sp = await searchParams;
  const r = getResidenceById(id);
  if (!r || (u.role !== "admin" && r.providerUserId !== u.id)) notFound();
  const beds = bedsFor([r.id]);
  const campuses = [...new Set(r.nearbyInstitutionSlugs.flatMap((s) => getInstitution(s)?.campuses.map((c) => c.name) ?? []))];
  const units = [...new Set(beds.map((b) => b.unit))];
  const here = `/manager/properties/${r.id}`;

  return (
    <div className="space-y-6">
      <div><Link href="/manager" className="text-sm font-semibold text-royal-700 underline">Back to overview</Link><h1 className="mt-1 text-3xl font-extrabold text-navy-900">{r.name}</h1></div>
      {sp.added && <Notice>Beds added.</Notice>}{sp.generated && <Notice>Beds generated from your room options.</Notice>}
      {sp.error && <Notice tone="err">{ERR[sp.error] ?? "Something went wrong."}</Notice>}

      <section className="card p-5" aria-labelledby="beds-h">
        <h2 id="beds-h" className="text-xl font-extrabold text-navy-900">Bed inventory</h2>
        <p className="text-sm text-muted">Mark beds vacant or reserved. A bed becomes occupied when you approve an applicant, and is freed when you end the tenant&apos;s lease.</p>
        {units.length === 0 && <p className="mt-3 rounded-xl bg-surface p-3 text-sm text-muted">No beds yet.</p>}
        <div className="mt-4 space-y-4">
          {units.map((unit) => (
            <div key={unit}>
              <h3 className="text-sm font-bold text-navy-900">{unit}</h3>
              <ul className="mt-2 grid gap-2 sm:grid-cols-2">
                {beds.filter((b) => b.unit === unit).map((b) => (
                  <li key={b.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line p-3 text-sm">
                    <span><b>{b.label}</b>{b.is_demo ? <SamplePill /> : null}<br /><span className="text-muted">{[b.room_kind, b.price_zar ? `R${b.price_zar.toLocaleString("en-ZA")}` : null].filter(Boolean).join(" · ") || "No details"}</span></span>
                    <span className="flex items-center gap-1.5">
                      <Pill tone={b.status === "vacant" ? "green" : b.status === "reserved" ? "amber" : "blue"}>{b.status}</Pill>
                      {b.status !== "occupied" && (
                        <>
                          <form action={setBedStatusAction}><input type="hidden" name="bedId" value={b.id} /><input type="hidden" name="back" value={here} /><input type="hidden" name="to" value={b.status === "vacant" ? "reserved" : "vacant"} /><button className="btn btn-outline !min-h-8 !px-2.5 !text-xs">{b.status === "vacant" ? "Reserve" : "Release"}</button></form>
                          <form action={deleteBedAction}><input type="hidden" name="bedId" value={b.id} /><input type="hidden" name="back" value={here} /><button className="btn btn-outline !min-h-8 !px-2.5 !text-xs !text-coral-700" aria-label={`Delete ${b.label}`}>Delete</button></form>
                        </>
                      )}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <form action={addBedsAction} className="mt-5 grid gap-3 border-t border-line pt-4 sm:grid-cols-5">
          <input type="hidden" name="residenceId" value={r.id} /><input type="hidden" name="back" value={here} />
          <div className="sm:col-span-2"><label htmlFor="unit" className="mb-1 block text-sm font-semibold">Unit or room</label><input id="unit" name="unit" required maxLength={60} className="field" placeholder="e.g. Unit 14B" /></div>
          <div><label htmlFor="count" className="mb-1 block text-sm font-semibold">Beds</label><input id="count" name="count" type="number" min={1} max={12} defaultValue={1} className="field" /></div>
          <div><label htmlFor="price" className="mb-1 block text-sm font-semibold">Price (R)</label><input id="price" name="price" type="number" min={0} className="field" /></div>
          <div><label htmlFor="rk" className="mb-1 block text-sm font-semibold">Type</label><select id="rk" name="roomKind" className="field"><option value="">Any</option>{SA_ROOM_KINDS.map((k) => <option key={k}>{k}</option>)}</select></div>
          <div className="flex flex-wrap gap-2 sm:col-span-5"><button className="btn btn-primary">Add beds</button>
            {!beds.some((b) => !b.is_demo) && <button formAction={generateBedsAction} className="btn btn-outline">Generate from room options</button>}</div>
        </form>
      </section>

      <section className="card p-5" aria-labelledby="sa-h">
        <h2 id="sa-h" className="text-xl font-extrabold text-navy-900">NSFAS, utilities and commute</h2>
        <p className="mb-4 text-sm text-muted">These appear on your public listing and power the student filters. Only fill in what is true. Students are told these are declared by you and not verified by MyRoomza.</p>
        <SaForm residenceId={r.id} sa={r.sa ?? null} campuses={campuses} />
      </section>
    </div>
  );
}

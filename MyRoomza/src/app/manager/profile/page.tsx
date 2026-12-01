import { requireProvider } from "@/server/auth";
import { get } from "@/server/db";
import { getResidencesByProvider } from "@/lib/repo";
import { kpis, responseRate } from "@/server/manager";
import { ManagerProfileForm } from "@/components/ManagerProfileForm";
import { Kpi, Pill } from "@/components/ManagerUi";
import { nsfasState } from "@/lib/sa";

export default async function ManagerProfile() {
  const u = await requireProvider();
  const pp = get<{ business_name: string; contact_person: string; phone: string; provider_type: string }>("SELECT business_name, contact_person, phone, provider_type FROM provider_profiles WHERE user_id = ?", u.id);
  const mp = get<{ entity_type: string | null; registration_no: string | null; accreditation_note: string | null }>("SELECT entity_type, registration_no, accreditation_note FROM manager_profiles WHERE user_id = ?", u.id);
  const props = getResidencesByProvider(u.id);
  const k = kpis(props.map((p) => p.id));
  const rate = responseRate(u.id);
  const declared = props.filter((p) => nsfasState(p.sa) === "accredited").length;
  return (
    <div className="space-y-6">
      <div><h1 className="text-3xl font-extrabold text-navy-900">Manager profile</h1><p className="text-muted">How students and MyRoomza see you.</p></div>
      <section className="card flex flex-wrap items-center justify-between gap-3 p-5">
        <div><p className="text-lg font-extrabold text-navy-900">{pp?.business_name ?? u.name}</p><p className="text-sm text-muted">{pp ? `${pp.contact_person} · ${pp.phone}` : "Complete your provider profile to appear on listings."}</p></div>
        <p className="flex flex-wrap gap-2"><Pill tone="grey">Not verified by MyRoomza</Pill>{declared > 0 && <Pill tone="green">{declared} NSFAS-accredited {declared === 1 ? "property" : "properties"} (declared)</Pill>}{mp?.registration_no && <Pill tone="blue">CIPC no. declared</Pill>}</p>
      </section>
      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4" aria-label="Summary">
        <Kpi label="Properties" value={props.length} /><Kpi label="Total beds" value={k.beds} /><Kpi label="Occupancy" value={`${k.occupancy}%`} />
        <Kpi label="Response rate" value={rate == null ? "New" : `${rate}%`} hint="Chats you have replied to" />
      </section>
      <section className="card p-5"><h2 className="mb-3 text-xl font-extrabold text-navy-900">Business details</h2>
        <p className="mb-3 text-sm text-muted">Everything here is declared by you. MyRoomza does not verify accreditation, company registration or any provider status, and never labels a provider &ldquo;verified&rdquo; unless it has passed a real check.</p>
        <ManagerProfileForm entity={mp?.entity_type ?? null} registrationNo={mp?.registration_no ?? null} note={mp?.accreditation_note ?? null} /></section>
    </div>
  );
}

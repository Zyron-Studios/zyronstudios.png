import { BadgeCheck, BatteryCharging, Bus, Droplets, ShieldCheck, Users, Wifi, Zap, Footprints, Info } from "lucide-react";
import { nsfasState, type SaInfo } from "@/lib/sa";

const zar = new Intl.NumberFormat("en-ZA", { style: "currency", currency: "ZAR", maximumFractionDigits: 0 });

function Row({ icon: I, label, value }: { icon: typeof Wifi; label: string; value: React.ReactNode }) {
  return <div className="flex gap-3 rounded-xl bg-surface p-3"><I size={18} aria-hidden className="mt-0.5 shrink-0 text-royal-600" /><div><dt className="text-xs font-bold uppercase tracking-wide text-muted">{label}</dt><dd className="text-sm font-semibold text-navy-900">{value}</dd></div></div>;
}

/** NSFAS, utilities, backup power and commute details for a listing. Shows only what the provider stated. */
export function SaPanel({ sa, depositZar, isDemo }: { sa: SaInfo; depositZar: number | null; isDemo: boolean }) {
  const state = nsfasState(sa);
  return (
    <div className="space-y-4">
      {isDemo && <p className="rounded-xl bg-amber-50 p-3 text-sm text-amber-900">Sample details for a demo listing. Accreditation numbers and figures here are fictional.</p>}
      <div className={`rounded-2xl border p-4 ${state === "accredited" ? "border-emerald-200 bg-emerald-50" : "border-line bg-white"}`}>
        <p className="flex flex-wrap items-center gap-2 font-bold text-navy-900">
          <BadgeCheck size={18} aria-hidden className={state === "accredited" ? "text-emerald-700" : "text-slate-500"} />
          {state === "accredited" ? `NSFAS-accredited (declared)${sa.nsfasGrade ? ` · Grade ${sa.nsfasGrade}` : ""}` : state === "claimed" ? "Says NSFAS-accredited, no accreditation number given" : "Non-NSFAS (private, cash or bursary)"}
        </p>
        <dl className="mt-3 grid gap-3 sm:grid-cols-2">
          {state === "accredited" && <Row icon={Info} label="Accreditation number" value={sa.nsfasNumber} />}
          {sa.nsfasAccredited && <Row icon={Zap} label="NSFAS top-up" value={(sa.nsfasTopUp ?? 0) > 0 ? `${zar.format(sa.nsfasTopUp!)} per month paid by the student` : "None, fully covered by the NSFAS cap"} />}
          <Row icon={Users} label="Accepted funding" value={sa.fundingTypes.length ? sa.fundingTypes.join(", ") : "Not stated"} />
          <Row icon={Info} label="Deposit" value={depositZar != null ? zar.format(depositZar) : sa.depositNote ?? "Ask the provider"} />
        </dl>
        <p className="mt-3 text-xs text-muted">MyRoomza does not verify NSFAS accreditation. Ask for the accreditation number and confirm it with NSFAS and the institution before you sign.</p>
      </div>
      <dl className="grid gap-3 sm:grid-cols-2">
        {sa.wifi && <Row icon={Wifi} label="Wi-Fi" value={sa.wifi} />}
        {sa.electricity && <Row icon={Zap} label="Electricity" value={sa.electricity} />}
        {sa.water && <Row icon={Droplets} label="Water" value={sa.water} />}
        {sa.backupPower && <Row icon={BatteryCharging} label="Backup power" value={sa.backupPower} />}
        {sa.security.length > 0 && <Row icon={ShieldCheck} label="Security" value={sa.security.join(" · ")} />}
        {sa.genderPolicy && <Row icon={Users} label="Gender policy" value={sa.genderPolicy} />}
      </dl>
      {(sa.transitMode || sa.walkingMinutes != null) && (
        <dl className="grid gap-3 sm:grid-cols-2">
          {sa.walkingMinutes != null && <Row icon={Footprints} label={`Walk to ${sa.campus ?? "campus"}`} value={`${sa.walkingMinutes} min${sa.distanceKm != null ? ` · about ${sa.distanceKm} km` : ""}`} />}
          {sa.transitMode && <Row icon={Bus} label="Getting to campus" value={`${sa.transitMode}${sa.shuttleStopM != null ? ` · shuttle stop ${sa.shuttleStopM} m away` : ""}`} />}
        </dl>
      )}
      {sa.roomKinds.length > 0 && <p className="text-sm text-muted"><b className="text-navy-900">Room types:</b> {sa.roomKinds.join(", ")}</p>}
    </div>
  );
}

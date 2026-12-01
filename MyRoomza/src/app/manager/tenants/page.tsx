import Link from "next/link";
import { requireProvider } from "@/server/auth";
import { getResidencesByProvider } from "@/lib/repo";
import { PAYMENT_STATUSES, bedsFor, tenantsFor } from "@/server/manager";
import { Drawer, Notice, Pill, SamplePill } from "@/components/ManagerUi";
import { endLeaseAction, updateTenantAction } from "@/app/actions/manager";
import { SubmitButton } from "@/components/forms";

const payTone = (p: string) => (p === "Rent Up to Date" || p === "NSFAS Portal Assigned" ? "green" : p === "Arrears" ? "red" : "amber") as "green" | "red" | "amber";
const fmt = (d: string | null) => (d ? new Date(d + "T00:00:00").toLocaleDateString("en-ZA", { day: "2-digit", month: "short" }) : "-");

export default async function Tenants({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const u = await requireProvider();
  const sp = await searchParams;
  const props = getResidencesByProvider(u.id);
  const ids = props.map((p) => p.id);
  const tenants = tenantsFor(ids);
  const beds = bedsFor(ids);
  const open = sp.open ? tenants.find((t) => t.id === sp.open) : undefined;
  const bedLabel = (id: string | null) => beds.find((b) => b.id === id)?.label ?? "No bed";
  const propName = (id: string) => props.find((p) => p.id === id)?.name ?? "";

  return (
    <div className="space-y-5">
      <div><h1 className="text-3xl font-extrabold text-navy-900">Active tenants</h1><p className="text-muted">Everyone currently placed, with lease and payment health.</p></div>
      {sp.ended && <Notice>Lease ended. The bed is vacant again.</Notice>}
      {tenants.length === 0 ? (
        <div className="card p-8 text-center text-muted">No active tenants yet. Approve an application and the student appears here, or load sample data from the Overview.</div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-line bg-white">
          <table className="w-full min-w-[44rem] text-left text-sm">
            <caption className="sr-only">Active tenants</caption>
            <thead className="bg-surface text-navy-900"><tr><th scope="col" className="p-3">Tenant</th><th scope="col" className="p-3">Property and bed</th><th scope="col" className="p-3">Funding</th><th scope="col" className="p-3">Lease</th><th scope="col" className="p-3">Payment</th><th scope="col" className="p-3"><span className="sr-only">Open</span></th></tr></thead>
            <tbody>{tenants.map((t) => (
              <tr key={t.id} className="border-t border-line">
                <th scope="row" className="p-3 font-semibold">{t.full_name}{t.is_demo ? <SamplePill /> : null}<br /><span className="font-normal text-muted">{t.student_number ?? ""}</span></th>
                <td className="p-3 text-muted">{propName(t.residence_id)}<br />{bedLabel(t.bed_id)}</td>
                <td className="p-3">{t.funding_source}</td>
                <td className="p-3">{fmt(t.lease_start)} – {fmt(t.lease_end)}<br /><span className="text-xs text-muted">{t.lease_signed ? "Signed" : "Unsigned"} · {t.deposit_paid ? "Deposit paid" : "No deposit"}</span></td>
                <td className="p-3"><Pill tone={payTone(t.payment_status)}>{t.payment_status}</Pill></td>
                <td className="p-3 text-right"><Link href={`/manager/tenants?open=${t.id}`} className="btn btn-outline !min-h-9 !px-3 !text-xs">Open</Link></td>
              </tr>))}
            </tbody>
          </table>
        </div>
      )}
      {open && (
        <Drawer title={open.full_name} closeHref="/manager/tenants">
          {sp.saved && <Notice>Saved.</Notice>}
          <p className="text-sm text-muted">{propName(open.residence_id)} · {bedLabel(open.bed_id)} · {open.funding_source}</p>
          <form action={updateTenantAction} className="space-y-3">
            <input type="hidden" name="tenantId" value={open.id} />
            <div><label htmlFor="pay" className="mb-1 block text-sm font-semibold">Payment status</label><select id="pay" name="payment" defaultValue={open.payment_status} className="field">{PAYMENT_STATUSES.map((p) => <option key={p}>{p}</option>)}</select></div>
            <div className="flex flex-wrap gap-4 text-sm"><label className="flex items-center gap-2"><input type="checkbox" name="leaseSigned" defaultChecked={!!open.lease_signed} className="size-5 accent-[var(--color-royal-600)]" />Lease signed</label><label className="flex items-center gap-2"><input type="checkbox" name="depositPaid" defaultChecked={!!open.deposit_paid} className="size-5 accent-[var(--color-royal-600)]" />Deposit paid</label></div>
            <div className="grid grid-cols-2 gap-3"><div><label htmlFor="ls" className="mb-1 block text-sm font-semibold">Lease start</label><input id="ls" type="date" name="leaseStart" defaultValue={open.lease_start ?? ""} className="field" /></div><div><label htmlFor="le" className="mb-1 block text-sm font-semibold">Lease end</label><input id="le" type="date" name="leaseEnd" defaultValue={open.lease_end ?? ""} className="field" /></div></div>
            <div><label htmlFor="nok" className="mb-1 block text-sm font-semibold">Emergency contact / next of kin</label><input id="nok" name="nextOfKin" defaultValue={open.next_of_kin ?? ""} maxLength={200} className="field" placeholder="Name and phone number" /></div>
            <div><label htmlFor="nt" className="mb-1 block text-sm font-semibold">Internal notes</label><textarea id="nt" name="notes" defaultValue={open.notes ?? ""} maxLength={1000} className="field min-h-24 py-3" /></div>
            <SubmitButton pendingLabel="Saving…">Save changes</SubmitButton>
          </form>
          <form action={endLeaseAction} className="border-t border-line pt-4"><input type="hidden" name="tenantId" value={open.id} /><button className="btn btn-outline !text-coral-700">End lease and free the bed</button></form>
        </Drawer>
      )}
    </div>
  );
}

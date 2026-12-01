import Link from "next/link";
import { requireProvider } from "@/server/auth";
import { getResidencesByProvider } from "@/lib/repo";
import { APP_STATUS, DOC_STATES, applicationsFor, bedsFor, type AppRow } from "@/server/manager";
import { Drawer, Notice, Pill, SamplePill, docLabel, docTone } from "@/components/ManagerUi";
import { applicationAction } from "@/app/actions/manager";
import { SubmitButton } from "@/components/forms";

const tone = (s: AppRow["status"]) => (s === "approved" ? "green" : s === "declined" ? "red" : s === "new" ? "blue" : "amber") as "green" | "red" | "blue" | "amber";
const MSG: Record<string, string> = { approved: "Approved. The bed is now occupied and the student is on your tenant roster.", docs_requested: "Documents requested. The student was emailed.", waitlisted: "Moved to the waitlist.", declined: "Application declined.", docs: "Document statuses saved." };
const ERR: Record<string, string> = { bed: "Choose a free bed to assign.", reason: "Give a short reason before declining.", done: "This application is already approved." };

export default async function Applications({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const u = await requireProvider();
  const sp = await searchParams;
  const props = getResidencesByProvider(u.id);
  const ids = props.map((p) => p.id);
  const all = applicationsFor(ids);
  const status = sp.status && sp.status in APP_STATUS ? sp.status : "";
  const funding = ["NSFAS", "Bursary", "Cash/Parent"].includes(sp.funding ?? "") ? sp.funding! : "";
  const rows = all.filter((a) => (!status || a.status === status) && (!funding || a.funding_source === funding));
  const open = sp.open ? all.find((a) => a.id === sp.open) : undefined;
  const beds = open ? bedsFor([open.residence_id]).filter((b) => b.status !== "occupied") : [];
  const q = (extra: Record<string, string>) => { const p = new URLSearchParams({ ...(status && { status }), ...(funding && { funding }), ...extra }); const s = p.toString(); return `/manager/applications${s ? `?${s}` : ""}`; };
  const closeHref = q({});
  const propName = (id: string) => props.find((p) => p.id === id)?.name ?? "";

  return (
    <div className="space-y-5">
      <div><h1 className="text-3xl font-extrabold text-navy-900">Applications</h1><p className="text-muted">Screen students, check funding and documents, then approve a bed.</p></div>
      <form className="card flex flex-wrap items-end gap-3 p-4" role="search" aria-label="Filter applications">
        <div><label htmlFor="st" className="mb-1 block text-xs font-bold uppercase text-muted">Status</label><select id="st" name="status" defaultValue={status} className="field !min-h-10"><option value="">All</option>{Object.entries(APP_STATUS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></div>
        <div><label htmlFor="fu" className="mb-1 block text-xs font-bold uppercase text-muted">Funding</label><select id="fu" name="funding" defaultValue={funding} className="field !min-h-10"><option value="">All</option><option value="NSFAS">NSFAS</option><option value="Bursary">Bursary</option><option value="Cash/Parent">Cash / parent</option></select></div>
        <button className="btn btn-primary !min-h-10">Filter</button><Link href="/manager/applications" className="btn btn-outline !min-h-10">Clear</Link>
      </form>

      {rows.length === 0 ? (
        <div className="card p-8 text-center text-muted">No applications yet. Students apply from your listing page, or load sample data from the Overview to explore this screen.</div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-line bg-white">
          <table className="w-full min-w-[44rem] text-left text-sm">
            <caption className="sr-only">Applications</caption>
            <thead className="bg-surface text-navy-900"><tr><th scope="col" className="p-3">Applicant</th><th scope="col" className="p-3">Property</th><th scope="col" className="p-3">Funding</th><th scope="col" className="p-3">Documents</th><th scope="col" className="p-3">Status</th><th scope="col" className="p-3"><span className="sr-only">Open</span></th></tr></thead>
            <tbody>{rows.map((a) => {
              const verified = [a.doc_id, a.doc_registration, a.doc_funding].filter((d) => d === "verified").length;
              return (
                <tr key={a.id} className="border-t border-line">
                  <th scope="row" className="p-3 font-semibold">{a.full_name}{a.is_demo ? <SamplePill /> : null}<br /><span className="font-normal text-muted">{[a.course, a.year_of_study].filter(Boolean).join(" · ") || "-"}</span></th>
                  <td className="p-3 text-muted">{propName(a.residence_id)}</td>
                  <td className="p-3">{a.funding_source}{a.nsfas_status && <><br /><span className="text-xs text-muted">{a.nsfas_status}</span></>}</td>
                  <td className="p-3"><Pill tone={verified === 3 ? "green" : verified ? "amber" : "red"}>{verified}/3 verified</Pill></td>
                  <td className="p-3"><Pill tone={tone(a.status)}>{APP_STATUS[a.status]}</Pill></td>
                  <td className="p-3 text-right"><Link href={q({ open: a.id })} className="btn btn-outline !min-h-9 !px-3 !text-xs">Review</Link></td>
                </tr>
              );
            })}</tbody>
          </table>
        </div>
      )}

      {open && (
        <Drawer title={open.full_name} closeHref={closeHref}>
          {sp.saved && <Notice>{MSG[sp.saved] ?? "Saved."}</Notice>}
          {sp.error && <Notice tone="err">{ERR[sp.error] ?? "Something went wrong."}</Notice>}
          <p className="flex flex-wrap gap-2"><Pill tone={tone(open.status)}>{APP_STATUS[open.status]}</Pill>{open.is_demo ? <SamplePill /> : null}<span className="text-sm text-muted">for {propName(open.residence_id)}</span></p>

          <section aria-label="Academic profile"><h3 className="font-bold text-navy-900">Academic profile</h3>
            <dl className="mt-2 grid grid-cols-2 gap-2 text-sm">{([["Student number", open.student_number], ["Institution", open.institution], ["Campus", open.campus], ["Course", open.course], ["Year", open.year_of_study], ["Email", open.email]] as const).map(([l, v]) => <div key={l} className="rounded-xl bg-surface p-2.5"><dt className="text-xs font-bold uppercase text-muted">{l}</dt><dd className="break-words font-semibold text-navy-900">{v || "Not given"}</dd></div>)}</dl></section>

          <section aria-label="Funding"><h3 className="font-bold text-navy-900">Funding and affordability</h3>
            <dl className="mt-2 grid grid-cols-2 gap-2 text-sm">
              <div className="rounded-xl bg-surface p-2.5"><dt className="text-xs font-bold uppercase text-muted">Source</dt><dd className="font-semibold">{open.funding_source}</dd></div>
              {open.funding_source === "NSFAS" && <div className="rounded-xl bg-surface p-2.5"><dt className="text-xs font-bold uppercase text-muted">NSFAS status</dt><dd className="font-semibold">{open.nsfas_status ?? "Not given"}</dd></div>}
              {open.sponsor && <div className="rounded-xl bg-surface p-2.5"><dt className="text-xs font-bold uppercase text-muted">Bursary sponsor</dt><dd className="font-semibold">{open.sponsor}</dd></div>}
              {open.affordability_note && <div className="col-span-2 rounded-xl bg-surface p-2.5"><dt className="text-xs font-bold uppercase text-muted">Affordability</dt><dd>{open.affordability_note}</dd></div>}
            </dl></section>

          <section aria-label="Preferences"><h3 className="font-bold text-navy-900">Lifestyle and roommate preferences</h3>
            <p className="mt-1 text-sm text-muted">{[open.gender, open.study_style && `${open.study_style} study habits`, open.preferred_room, open.move_in && `move in ${open.move_in}`].filter(Boolean).join(" · ") || "None given"}</p></section>

          <section aria-label="Documents"><h3 className="font-bold text-navy-900">Verification documents</h3>
            <p className="text-xs text-muted">MyRoomza does not store documents here. Check them however you receive them, then record the result.</p>
            <form action={applicationAction} className="mt-2 space-y-2">
              <input type="hidden" name="applicationId" value={open.id} /><input type="hidden" name="back" value={q({ open: open.id })} /><input type="hidden" name="intent" value="docs" />
              {([["docId", "Certified SA ID", open.doc_id], ["docReg", "Proof of registration / acceptance", open.doc_registration], ["docFunding", "Proof of funding", open.doc_funding]] as const).map(([name, label, val]) => (
                <div key={name} className="flex items-center justify-between gap-2 rounded-xl border border-line p-2.5 text-sm">
                  <span><label htmlFor={`d-${name}`} className="font-semibold">{label}</label> <Pill tone={docTone(val)}>{docLabel(val)}</Pill></span>
                  <select id={`d-${name}`} name={name} defaultValue={val} className="field !min-h-9 !w-40 !py-1 text-sm">{DOC_STATES.map((d) => <option key={d} value={d}>{docLabel(d)}</option>)}</select>
                </div>
              ))}
              <SubmitButton className="btn btn-outline !min-h-10" pendingLabel="Saving…">Save document status</SubmitButton>
            </form></section>

          {open.status === "approved" ? <Notice>Approved and assigned to a bed.</Notice> : (
            <section aria-label="Decision" className="space-y-3 border-t border-line pt-4"><h3 className="font-bold text-navy-900">Decision</h3>
              {open.status === "declined" && open.decline_reason && <p className="rounded-xl bg-coral-100 p-3 text-sm text-coral-700"><b>Declined:</b> {open.decline_reason}</p>}
              <form action={applicationAction} className="space-y-2">
                <input type="hidden" name="applicationId" value={open.id} /><input type="hidden" name="back" value={q({ open: open.id })} />
                <label htmlFor="bedId" className="block text-sm font-semibold">Assign a bed</label>
                <select id="bedId" name="bedId" className="field" defaultValue=""><option value="">{beds.length ? "Choose a bed" : "No free beds. Add beds first."}</option>{beds.map((b) => <option key={b.id} value={b.id}>{b.label}{b.status === "reserved" ? " (reserved)" : ""}</option>)}</select>
                <button name="intent" value="approve" className="btn btn-primary w-full" disabled={!beds.length}>Approve and assign bed</button>
              </form>
              <form action={applicationAction} className="flex flex-wrap gap-2"><input type="hidden" name="applicationId" value={open.id} /><input type="hidden" name="back" value={q({ open: open.id })} />
                <button name="intent" value="request_docs" className="btn btn-outline !min-h-10">Request missing docs</button><button name="intent" value="waitlist" className="btn btn-outline !min-h-10">Waitlist</button></form>
              <form action={applicationAction} className="space-y-2"><input type="hidden" name="applicationId" value={open.id} /><input type="hidden" name="back" value={q({ open: open.id })} />
                <label htmlFor="reason" className="block text-sm font-semibold">Reason for declining</label><input id="reason" name="reason" maxLength={300} className="field" placeholder="e.g. No bed matches the requested room type" />
                <button name="intent" value="decline" className="btn btn-outline !text-coral-700">Decline</button></form>
            </section>
          )}
        </Drawer>
      )}
    </div>
  );
}

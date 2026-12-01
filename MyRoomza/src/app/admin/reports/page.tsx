import type { Metadata } from "next";
import Link from "next/link";
import { all } from "@/server/db";
import { updateReportAction } from "@/app/actions/admin";

export const metadata: Metadata = { title: "Reports" };

interface R { id: string; reason: string; details: string; status: string; reporter_email: string | null; resolution_note: string | null; created_at: string; residence_id: string | null; name: string | null }

export default function AdminReports() {
  const reports = all<R>("SELECT rp.*, r.name FROM reports rp LEFT JOIN residences r ON r.id = rp.residence_id ORDER BY (rp.status IN ('resolved','dismissed')), rp.created_at DESC LIMIT 200");
  return (
    <div>
      <h1 className="text-3xl font-extrabold text-navy-900">Reports and complaints</h1>
      <p className="text-muted">Reports about listings, suspected scams and general complaints.</p>
      {reports.length === 0 ? <div className="card mt-6 p-8 text-center text-muted">No reports yet.</div> : (
        <ul className="mt-6 space-y-4">{reports.map((r) => (
          <li key={r.id} className="card p-5" data-testid="report">
            <div className="flex flex-wrap justify-between gap-2"><b className="text-navy-900">{r.reason}</b><span className="rounded-full bg-surface px-3 py-1 text-xs font-bold capitalize">{r.status}</span></div>
            <p className="mt-1 text-sm text-muted">{new Date(r.created_at).toLocaleString("en-ZA")} · {r.reporter_email ?? "anonymous"} · {r.residence_id ? <Link className="font-semibold text-royal-700 underline" href={`/admin/listings/${r.residence_id}`}>{r.name}</Link> : "no listing"}</p>
            <p className="mt-2 whitespace-pre-line text-sm">{r.details}</p>
            <form action={updateReportAction} className="mt-3 grid gap-2 sm:grid-cols-[10rem_1fr_auto]">
              <input type="hidden" name="reportId" value={r.id} />
              <label className="sr-only" htmlFor={`st-${r.id}`}>Status</label>
              <select id={`st-${r.id}`} name="status" defaultValue={r.status} className="field !min-h-10"><option value="open">Open</option><option value="investigating">Investigating</option><option value="resolved">Resolved</option><option value="dismissed">Dismissed</option></select>
              <label className="sr-only" htmlFor={`nt-${r.id}`}>Resolution note</label>
              <input id={`nt-${r.id}`} name="note" defaultValue={r.resolution_note ?? ""} placeholder="Resolution note" className="field !min-h-10" maxLength={1000} />
              <button className="btn btn-primary !min-h-10">Update</button>
            </form>
          </li>))}</ul>
      )}
    </div>
  );
}

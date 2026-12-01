import type { Metadata } from "next";
import { requireProvider } from "@/server/auth";
import { all } from "@/server/db";

export const metadata: Metadata = { title: "Enquiries" };

export default async function EnquiriesPage() {
  const u = await requireProvider();
  const rows = all<{ id: string; name: string; email: string; phone: string | null; message: string; created_at: string; residence: string }>(
    `SELECT e.id, e.name, e.email, e.phone, e.message, e.created_at, r.name AS residence
     FROM enquiries e JOIN residences r ON r.id = e.residence_id WHERE r.provider_user_id = ? ORDER BY e.created_at DESC LIMIT 100`, u.id);
  return (
    <div>
      <h1 className="text-3xl font-extrabold text-navy-900">Enquiries</h1>
      <p className="text-muted">Messages sent by students about your listings. Reply to them directly.</p>
      {rows.length === 0 ? <div className="card mt-6 p-8 text-center text-muted">No enquiries yet. They will appear here, and be emailed to you if email delivery is configured.</div> : (
        <ul className="mt-6 space-y-3">{rows.map((e) => (
          <li key={e.id} className="card p-4"><div className="flex flex-wrap justify-between gap-2"><b className="text-navy-900">{e.name}</b><span className="text-sm text-muted">{new Date(e.created_at).toLocaleString("en-ZA")} · {e.residence}</span></div>
            <p className="mt-2 whitespace-pre-line text-sm">{e.message}</p>
            <p className="mt-2 text-sm"><a className="font-semibold text-royal-700 underline" href={`mailto:${e.email}`}>{e.email}</a>{e.phone && <> · <a className="font-semibold text-royal-700 underline" href={`tel:${e.phone}`}>{e.phone}</a></>}</p></li>))}</ul>
      )}
    </div>
  );
}

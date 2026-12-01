import type { Metadata } from "next";
import { all } from "@/server/db";

export const metadata: Metadata = { title: "Audit log" };

export default function AuditPage() {
  const rows = all<{ id: number; actor_email: string | null; action: string; target_type: string | null; target_id: string | null; detail: string | null; created_at: string }>("SELECT * FROM audit_logs ORDER BY id DESC LIMIT 300");
  return (
    <div>
      <h1 className="text-3xl font-extrabold text-navy-900">Audit log</h1>
      <p className="text-muted">Sensitive actions by administrators and providers, most recent first.</p>
      <div className="mt-4 overflow-x-auto rounded-2xl border border-line bg-white">
        <table className="w-full min-w-[44rem] text-left text-sm">
          <caption className="sr-only">Audit log</caption>
          <thead className="bg-surface"><tr><th scope="col" className="p-3">When</th><th scope="col" className="p-3">Who</th><th scope="col" className="p-3">Action</th><th scope="col" className="p-3">Target</th><th scope="col" className="p-3">Detail</th></tr></thead>
          <tbody>{rows.map((r) => <tr key={r.id} className="border-t border-line"><td className="p-3 whitespace-nowrap text-muted">{new Date(r.created_at).toLocaleString("en-ZA")}</td><td className="p-3">{r.actor_email ?? "system"}</td><th scope="row" className="p-3 font-semibold">{r.action}</th><td className="p-3 text-muted">{r.target_type} {r.target_id?.slice(0, 8)}</td><td className="p-3 text-muted">{r.detail}</td></tr>)}
            {rows.length === 0 && <tr><td colSpan={5} className="p-6 text-center text-muted">No recorded actions yet.</td></tr>}</tbody>
        </table>
      </div>
    </div>
  );
}

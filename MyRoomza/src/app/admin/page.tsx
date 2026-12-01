import Link from "next/link";
import { get } from "@/server/db";
import { expireStale } from "@/server/listings";

const n = (sql: string) => get<{ n: number }>(sql)?.n ?? 0;

export default function AdminHome() {
  expireStale();
  const stats: [string, number, string][] = [
    ["Pending review", n("SELECT COUNT(*) n FROM residences WHERE status = 'pending'"), "/admin/listings?status=pending"],
    ["Published listings", n("SELECT COUNT(*) n FROM residences WHERE status = 'published' AND is_demo = 0"), "/admin/listings?status=published"],
    ["Demo listings", n("SELECT COUNT(*) n FROM residences WHERE is_demo = 1"), "/admin/listings?demo=1"],
    ["Open reports", n("SELECT COUNT(*) n FROM reports WHERE status IN ('open','investigating')"), "/admin/reports"],
    ["Students", n("SELECT COUNT(*) n FROM users WHERE role = 'student'"), "/admin/users"],
    ["Providers", n("SELECT COUNT(*) n FROM users WHERE role = 'provider'"), "/admin/users"],
    ["Enquiries sent", n("SELECT COUNT(*) n FROM enquiries"), "/admin/listings"],
    ["Deletion requests", n("SELECT COUNT(*) n FROM users WHERE deletion_requested_at IS NOT NULL"), "/admin/users"],
  ];
  return (
    <div>
      <h1 className="text-3xl font-extrabold text-navy-900">Admin overview</h1>
      <p className="text-muted">Counts come straight from recorded data.</p>
      <ul className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        {stats.map(([label, v, href]) => <li key={label}><Link href={href} className="card card-hover block p-5"><span className="text-3xl font-extrabold text-navy-900">{v}</span><span className="mt-1 block text-sm text-muted">{label}</span></Link></li>)}
      </ul>
    </div>
  );
}

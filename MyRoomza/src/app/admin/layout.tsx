import type { Metadata } from "next";
import Link from "next/link";
import { requireAdmin } from "@/server/auth";

export const metadata: Metadata = { title: { default: "Admin", template: "%s | Admin | MyRoomza" }, robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await requireAdmin(); // server-side guard; every admin action also re-checks the role
  const tabs = [["/admin", "Overview"], ["/admin/listings", "Listings"], ["/admin/reports", "Reports"], ["/admin/users", "Users"], ["/admin/locations", "Locations"], ["/admin/audit", "Audit log"]];
  return (
    <div className="bg-surface">
      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
        <nav aria-label="Admin" className="mb-6 flex gap-1 overflow-x-auto rounded-xl border border-navy-900 bg-navy-900 p-1 shadow-card">
          {tabs.map(([href, label]) => <Link key={href} href={href} className="shrink-0 rounded-lg px-4 py-2 text-sm font-semibold text-white hover:bg-white/15">{label}</Link>)}
        </nav>
        {children}
      </div>
    </div>
  );
}

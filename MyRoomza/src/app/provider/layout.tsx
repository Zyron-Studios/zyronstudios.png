import type { Metadata } from "next";
import Link from "next/link";
import { requireProvider } from "@/server/auth";

export const metadata: Metadata = { title: { default: "Provider dashboard", template: "%s | Provider | MyRoomza" }, robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function ProviderLayout({ children }: { children: React.ReactNode }) {
  await requireProvider(); // server-side guard for every provider route
  const tabs = [["/provider", "Dashboard"], ["/manager", "Manager portal"], ["/provider/enquiries", "Enquiries"], ["/messages", "Messages"], ["/refer", "Refer & Earn"], ["/provider/onboarding", "Profile & contact"]];
  return (
    <div className="bg-surface">
      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
        <nav aria-label="Provider" className="mb-6 flex gap-1 overflow-x-auto rounded-xl border border-line bg-white p-1 shadow-card">
          {tabs.map(([href, label]) => <Link key={href} href={href} className="shrink-0 rounded-lg px-4 py-2 text-sm font-semibold text-navy-900 hover:bg-royal-50">{label}</Link>)}
        </nav>
        {children}
      </div>
    </div>
  );
}

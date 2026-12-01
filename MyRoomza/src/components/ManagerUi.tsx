import Link from "next/link";
import { X } from "lucide-react";

const TONES: Record<string, string> = {
  green: "bg-emerald-100 text-emerald-900", amber: "bg-amber-100 text-amber-900", red: "bg-coral-100 text-coral-700",
  blue: "bg-royal-100 text-royal-700", grey: "bg-slate-100 text-slate-800",
};
export const Pill = ({ tone = "grey", children }: { tone?: keyof typeof TONES; children: React.ReactNode }) => <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-bold ${TONES[tone]}`}>{children}</span>;
export const SamplePill = () => <span className="ml-1 rounded-full bg-navy-900 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white">Sample</span>;

export const docTone = (s: string) => (s === "verified" ? "green" : s === "pending" ? "amber" : "red") as "green" | "amber" | "red";
export const docLabel = (s: string) => (s === "verified" ? "Verified" : s === "pending" ? "Pending review" : "Missing");

export function Kpi({ label, value, hint }: { label: string; value: React.ReactNode; hint?: string }) {
  return <div className="card p-4"><p className="text-xs font-bold uppercase tracking-wide text-muted">{label}</p><p className="mt-1 font-display text-3xl font-extrabold text-navy-900">{value}</p>{hint && <p className="mt-0.5 text-xs text-muted">{hint}</p>}</div>;
}

/** Right-hand slide-over rendered on the server. Closing it is a plain link, so it works without JavaScript. */
export function Drawer({ title, closeHref, children }: { title: string; closeHref: string; children: React.ReactNode }) {
  return (
    <div className="fixed inset-0 z-[60]" role="dialog" aria-modal="true" aria-label={title}>
      <Link href={closeHref} aria-label="Close panel" className="absolute inset-0 bg-navy-950/50" />
      <aside className="absolute inset-y-0 right-0 flex w-full max-w-xl flex-col overflow-y-auto bg-white shadow-2xl">
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-line bg-white px-5 py-4">
          <h2 className="text-lg font-extrabold text-navy-900">{title}</h2>
          <Link href={closeHref} aria-label="Close" className="flex size-10 items-center justify-center rounded-full hover:bg-royal-50"><X size={20} aria-hidden /></Link>
        </div>
        <div className="space-y-5 p-5">{children}</div>
      </aside>
    </div>
  );
}

export const Notice = ({ children, tone = "ok" }: { children: React.ReactNode; tone?: "ok" | "err" }) => (
  <p role={tone === "err" ? "alert" : "status"} className={`rounded-xl p-3 text-sm font-semibold ${tone === "err" ? "bg-coral-100 text-coral-700" : "bg-emerald-50 text-emerald-900"}`}>{children}</p>
);

import type { Metadata } from "next";
import Link from "next/link";
import { Camera, ClipboardCheck, MapPin, ShieldCheck } from "lucide-react";
import { PageBand } from "@/components/PageHeader";
import { getUser } from "@/server/auth";

export const metadata: Metadata = { title: "List your residence", description: "Advertise your student accommodation to students searching across South Africa.", alternates: { canonical: "/list-your-residence" } };

export default async function ListPage() {
  const u = await getUser();
  const cta = u ? (u.role === "student" ? null : <Link href="/provider" className="btn btn-accent">Go to provider dashboard</Link>) : <Link href="/register?role=provider" className="btn btn-accent">Create a provider account</Link>;
  return (
    <>
      <PageBand crumbs={[{ label: "Home", href: "/" }, { label: "List your residence" }]} title="List your residence on MyRoomza" intro="Reach students searching for accommodation near their university or college." />
      <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6">
        <ul className="grid gap-4 sm:grid-cols-2">{[
          [ClipboardCheck, "Guided listing form", "Seven steps cover details, location, rooms and prices, facilities, photos, contact and a preview."],
          [Camera, "Photos that sell", "Upload up to 15 photos, reorder them, and add descriptions."],
          [MapPin, "On the map", "Pin your location, or share only an approximate area to protect residents' privacy."],
          [ShieldCheck, "Reviewed before going live", "Our team checks every listing. You'll see the status and any notes in your dashboard."],
        ].map(([Icon, t, d]) => { const I = Icon as typeof MapPin; return (
          <li key={t as string} className="card flex gap-4 p-5"><span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-royal-50 text-royal-700"><I size={22} aria-hidden /></span><div><h2 className="font-bold text-navy-900">{t as string}</h2><p className="text-sm text-muted">{d as string}</p></div></li>); })}
        </ul>
        <div className="mt-8 rounded-2xl bg-surface p-5 text-sm text-muted"><p>No fees are charged at present. You stay responsible for the accuracy of your listing. Please read the <Link className="font-semibold text-royal-700 underline" href="/legal/listing-rules">Listing Rules</Link> and <Link className="font-semibold text-royal-700 underline" href="/legal/provider-agreement">Provider Agreement</Link>.</p></div>
        <div className="mt-6 flex flex-wrap items-center gap-3">
          {cta ?? <p className="text-sm text-muted">You&apos;re signed in with a student account. To list a residence, <Link className="font-semibold text-royal-700 underline" href="/register?role=provider">register a provider account</Link> using a different email.</p>}
          {!u && <Link href="/sign-in?next=/provider" className="btn btn-outline">I already have an account</Link>}
        </div>
      </div>
    </>
  );
}

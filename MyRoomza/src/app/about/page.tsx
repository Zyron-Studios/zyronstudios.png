import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Eye, HeartHandshake, MessagesSquare, ShieldCheck } from "lucide-react";
import { PageBand } from "@/components/PageHeader";
import { Reveal } from "@/components/Reveal";
import { CountUp } from "@/components/CountUp";
import { getSiteStats } from "@/lib/repo";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "About MyRoomza", description: "MyRoomza helps South African students discover, compare and contact student accommodation, with honest ratings and direct chat.", alternates: { canonical: "/about" } };

const VALUES = [
  [Eye, "Clear and honest", "Prices, facilities and photos laid out the same way, with ratings that only appear once real reviews exist."],
  [MessagesSquare, "Direct", "Chat with hosts inside MyRoomza and get an email when they reply. No middlemen."],
  [ShieldCheck, "Safety first", "Fraud guidance on every step. We never handle rent or deposits and we flag demo content clearly."],
  [HeartHandshake, "Fair to both sides", "Students review hosts and hosts review students, so good behaviour is rewarded on both sides."],
] as const;

export default function AboutPage() {
  const s = getSiteStats();
  return (
    <>
      <PageBand crumbs={[{ label: "Home", href: "/" }, { label: "About" }]} title="About MyRoomza" intro="Find your place. Focus on your future." />

      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
        <div className="grid items-center gap-10 lg:grid-cols-2">
          <Reveal>
            <p className="text-sm font-bold uppercase tracking-wider text-coral-600">Our story</p>
            <h2 className="mt-1 font-display text-3xl font-extrabold tracking-tight text-navy-900 sm:text-4xl">Finding a student home should not be a gamble</h2>
            <div className="mt-4 space-y-4 leading-relaxed text-ink">
              <p>MyRoomza makes it easier for students to discover, compare and contact student accommodation across South Africa. Instead of searching through scattered social media posts, students can search by city, institution and budget, see where a residence is in relation to campus, and chat with the provider directly.</p>
              <p>For residence owners, landlords and property managers, MyRoomza is a professional, low-effort way to advertise rooms, build a reputation through reviews and keep availability up to date.</p>
            </div>
            <div className="mt-6 flex flex-wrap gap-3"><Link href="/accommodation" className="btn btn-primary">Find accommodation</Link><Link href="/list-your-residence" className="btn btn-outline">List your residence</Link></div>
          </Reveal>
          <Reveal delay={120}>
            <div className="relative aspect-[4/3] overflow-hidden rounded-3xl shadow-lift"><Image src="/images/site/features/street.webp" alt="A tidy residential street" fill priority sizes="(min-width:1024px) 600px, 100vw" className="object-cover" /></div>
          </Reveal>
        </div>
      </section>

      <section className="bg-navy-950 py-12 text-white" aria-label="MyRoomza in numbers">
        <dl className="mx-auto grid max-w-5xl grid-cols-2 gap-6 px-4 text-center sm:px-6 lg:grid-cols-4">
          {[[s.residences, s.sample ? "Sample residences" : "Residences"], [s.cities, "Cities and towns"], [s.institutions, "Institutions"], [s.provinces, "Provinces"]].map(([n, l]) => (
            <div key={String(l)}><dd className="font-display text-4xl font-extrabold text-amber-300"><CountUp to={Number(n)} /></dd><dt className="mt-1 text-sm text-slate-300">{l}</dt></div>
          ))}
        </dl>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6" aria-labelledby="values-h">
        <h2 id="values-h" className="font-display text-3xl font-extrabold text-navy-900">What we stand for</h2>
        <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {VALUES.map(([I, t, d], i) => (
            <li key={t}><Reveal delay={i * 80} className="h-full"><div className="card h-full p-5"><span className="flex size-11 items-center justify-center rounded-xl bg-royal-50 text-royal-700"><I size={22} aria-hidden /></span><h3 className="mt-4 font-bold text-navy-900">{t}</h3><p className="mt-1 text-sm text-muted">{d}</p></div></Reveal></li>
          ))}
        </ul>
        <div className="mt-10 rounded-3xl bg-surface p-6 sm:p-8">
          <h2 className="text-xl font-extrabold text-navy-900">What we do and don&apos;t do</h2>
          <ul className="mt-3 list-disc space-y-1.5 pl-5 text-muted">
            <li>We list accommodation and review listings before they are published.</li>
            <li>We don&apos;t handle rent or deposits, and we don&apos;t guarantee any listing.</li>
            <li>We don&apos;t currently verify providers, and we won&apos;t say a listing is verified unless it has passed a real process.</li>
            <li>Sample listings and sample reviews are always labelled as such.</li>
          </ul>
        </div>
      </section>
    </>
  );
}

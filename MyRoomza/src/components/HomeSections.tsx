import Link from "next/link";
import Image from "next/image";
import { ArrowRight, Building2, GraduationCap, Home, MapPinned, Quote, ShieldCheck, Star, Wifi, Zap, Sofa, Trees, Car, Shirt } from "lucide-react";
import { CountUp } from "./CountUp";
import { Reveal } from "./Reveal";
import { SectionHeading } from "./SectionHeading";
import type { FeaturedReview } from "@/server/social";
import type { SiteStats } from "@/lib/repo";

export function StatsBand({ s }: { s: SiteStats }) {
  const items = [
    { Icon: Home, n: s.residences, label: s.sample ? "Sample residences" : "Residences listed" },
    { Icon: MapPinned, n: s.cities, label: "Cities and towns" },
    { Icon: GraduationCap, n: s.institutions, label: "Universities and colleges" },
    { Icon: Building2, n: s.provinces, label: "Provinces covered" },
  ];
  return (
    <section aria-label="MyRoomza at a glance" className="mx-auto max-w-7xl px-4 pt-10 sm:px-6">
      <Reveal>
        <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-3xl border border-line bg-line shadow-card lg:grid-cols-4">
          {items.map(({ Icon, n, label }) => (
            <div key={label} className="flex items-center gap-4 bg-white p-5 sm:p-6">
              <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-royal-50 text-royal-700"><Icon size={24} aria-hidden /></span>
              <div><dd className="font-display text-3xl font-extrabold leading-none text-navy-900"><CountUp to={n} /></dd><dt className="mt-1 text-sm text-muted">{label}</dt></div>
            </div>
          ))}
        </dl>
      </Reveal>
    </section>
  );
}

const PERKS = [[Wifi, "Fast Wi-Fi"], [Zap, "Prepaid electricity"], [ShieldCheck, "Security"], [Shirt, "Laundry"], [Sofa, "Furnished rooms"], [Trees, "Outdoor areas"], [Car, "Parking"]] as const;

export function Showcase() {
  return (
    <section className="mx-auto max-w-7xl px-4 pt-20 sm:px-6" aria-labelledby="show-h">
      <div className="grid items-center gap-8 lg:grid-cols-2">
        <Reveal>
          <p className="text-sm font-bold uppercase tracking-wider text-coral-600">Student living</p>
          <h2 id="show-h" className="mt-1 font-display text-3xl font-extrabold tracking-tight text-navy-900 sm:text-4xl">Find the details that make a place feel like home</h2>
          <p className="mt-3 max-w-xl text-muted">Every listing spells out what is included, so you can compare Wi-Fi, security, laundry, parking and more side by side instead of guessing.</p>
          <ul className="mt-5 flex flex-wrap gap-2">
            {PERKS.map(([I, t]) => <li key={t} className="inline-flex items-center gap-1.5 rounded-full border border-line bg-white px-3.5 py-2 text-sm font-semibold text-navy-900 shadow-card"><I size={16} aria-hidden className="text-royal-600" /> {t}</li>)}
          </ul>
          <Link href="/accommodation" className="btn btn-primary mt-6">Browse accommodation <ArrowRight size={18} aria-hidden /></Link>
        </Reveal>
        <Reveal delay={120}>
          <div className="grid grid-cols-2 gap-3">
            <div className="relative col-span-2 aspect-[16/9] overflow-hidden rounded-3xl"><Image src="/images/site/homes/int-8.webp" alt="Sample photo: a bright shared living area" fill sizes="(min-width:1024px) 600px, 100vw" className="object-cover transition duration-700 hover:scale-105" /></div>
            <div className="relative aspect-[4/3] overflow-hidden rounded-3xl"><Image src="/images/site/features/patio.webp" alt="Sample photo: an outdoor dining area" fill sizes="(min-width:1024px) 300px, 50vw" className="object-cover transition duration-700 hover:scale-105" /></div>
            <div className="relative aspect-[4/3] overflow-hidden rounded-3xl"><Image src="/images/site/homes/int-6.webp" alt="Sample photo: a modern shared kitchen" fill sizes="(min-width:1024px) 300px, 50vw" className="object-cover transition duration-700 hover:scale-105" /></div>
          </div>
          <p className="mt-2 text-xs text-muted">Illustrative stock photos. Real listings show the provider&apos;s own photos.</p>
        </Reveal>
      </div>
    </section>
  );
}

export function ReviewsSection({ reviews }: { reviews: FeaturedReview[] }) {
  if (!reviews.length) return null;
  const sample = reviews.every((r) => r.isDemo);
  return (
    <section className="mt-20 bg-surface py-16" aria-labelledby="rev-h">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <SectionHeading eyebrow={sample ? "Sample reviews" : "Student reviews"} title="What students say about their hosts" intro={sample ? "These are illustrative sample reviews that show how ratings and reviews will look. Real student reviews appear as they are written." : "Honest ratings from students who have stayed. Listings with no reviews show no rating."} />
        <ul className="flex snap-x gap-4 overflow-x-auto pb-4">
          {reviews.map((r) => (
            <li key={r.id} className="w-[19rem] shrink-0 snap-start">
              <figure className="card flex h-full flex-col p-5">
                  <Quote size={22} aria-hidden className="text-coral-600" />
                  <div className="mt-2 flex items-center gap-0.5" aria-label={`${r.rating} out of 5`}>{Array.from({ length: 5 }, (_, k) => <Star key={k} size={16} aria-hidden className={k < r.rating ? "fill-amber-400 text-amber-400" : "text-slate-300"} />)}</div>
                  <blockquote className="mt-2 flex-1 text-sm leading-relaxed text-ink">{r.body.length > 180 ? `${r.body.slice(0, 177)}…` : r.body}</blockquote>
                  <figcaption className="mt-4 border-t border-line pt-3 text-sm">
                    <span className="font-bold text-navy-900">{r.authorName}</span>{r.isDemo && <span className="ml-2 rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-600">Sample</span>}
                    <Link href={`/residences/${r.residenceSlug}`} className="block truncate text-xs text-royal-700 hover:underline">{r.residenceName}</Link>
                  </figcaption>
                </figure>
              
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

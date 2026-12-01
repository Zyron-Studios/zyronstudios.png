import Link from "next/link";
import Image from "next/image";
import type { Metadata } from "next";
import { Building, CheckCircle2, GraduationCap, MapPinned, MessageSquare, Scale, Search, Star } from "lucide-react";
import { SearchPanel, type Suggestion } from "@/components/SearchPanel";
import { ResidenceCard } from "@/components/ResidenceCard";
import { SectionHeading } from "@/components/SectionHeading";
import { ProvinceCard } from "@/components/ProvinceCard";
import { HeroLiveMap, WaveBackdrop } from "@/components/HeroLiveMap";
import { AreaPicker } from "@/components/AreaPicker";
import { getLiveMapData } from "@/lib/liveMap";
import { countsBy, getCities, getFeaturedResidences, getInstitutions, getProvinces, getSiteStats, hasDemoListings, provinceName, searchResidences } from "@/lib/repo";
import { HeroVideo } from "@/components/HeroVideo";
import { HomeRibbons } from "@/components/HomeRibbons";
import { site } from "@/config/site";
import { ReviewsSection, Showcase, StatsBand } from "@/components/HomeSections";
import { RecentlyViewed } from "@/components/RecentlyViewed";
import { getFeaturedReviews } from "@/server/social";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Student accommodation across South Africa",
  description: "Search student accommodation near South African universities and colleges. Compare prices, facilities and locations, then contact providers directly.",
  alternates: { canonical: "/" },
};

const checklist = [
  "Is the location close to your campus or on a safe transport route?",
  "Does the monthly price include electricity, water and Wi-Fi?",
  "Which deposit and extra costs apply, and when are they refundable?",
  "Can you view it in person or on a live video call before paying?",
  "Is the provider reachable using the contact details on the listing?",
];

export default function HomePage() {
  const provinces = getProvinces(), allCities = getCities(), institutions = getInstitutions();
  const popular = getCities({ featuredOnly: true }).slice(0, 8);
  const featured = getFeaturedResidences(4);
  const cityCounts = countsBy("city_slug");
  const live = getLiveMapData();
  const stats = getSiteStats();
  const featuredReviews = getFeaturedReviews(6);
  const mappedCount = searchResidences().filter((x) => x.r.lat != null && x.r.lng != null).length;

  const suggestions: Suggestion[] = [
    ...allCities.map((c) => ({ kind: "city" as const, value: c.slug, label: c.name, hint: provinceName(c.province) })),
    ...institutions.map((i) => ({ kind: "institution" as const, value: i.slug, label: i.name, hint: i.shortName ?? "Institution" })),
    ...provinces.map((p) => ({ kind: "province" as const, value: p.slug, label: p.name, hint: "Province" })),
  ];
  const demo = hasDemoListings();

  const jsonLd = [
    { "@context": "https://schema.org", "@type": "Organization", name: "MyRoomza", url: site.url, description: "South African student accommodation discovery platform with student and host reviews, direct chat and a referral programme." },
    { "@context": "https://schema.org", "@type": "WebSite", name: "MyRoomza", url: site.url, inLanguage: "en-ZA",
      potentialAction: { "@type": "SearchAction", target: { "@type": "EntryPoint", urlTemplate: `${site.url}/accommodation?q={search_term_string}` }, "query-input": "required name=search_term_string" } },
    { "@context": "https://schema.org", "@type": "ItemList", name: "Top rated student accommodation in South Africa",
      itemListElement: live.pins.filter((p) => !p.demo).map((p, i) => ({ "@type": "ListItem", position: i + 1, url: `${site.url}/residences/${p.slug}`, name: p.name })) },
  ];

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <div className="bg-navy-950">
      {/* HERO: video-led, dark atmospheric overlay, floating pill nav sits above it */}
      <section className="relative isolate overflow-hidden bg-navy-950 text-white" aria-labelledby="hero-title">
        {/* Video sits flush against the right edge at its natural proportions (no cropping or zoom); the blue haze fades in from the left */}
        <HeroVideo src="/video/hero.mp4" poster="/video/hero-poster.jpg" className="absolute inset-y-0 right-0 -z-20 h-full w-auto max-w-none [filter:brightness(1.15)_saturate(1.1)]" />
        <div aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-r from-navy-950 from-[34%] via-navy-950/70 via-[52%] to-transparent to-[88%] max-lg:from-[10%] max-lg:via-navy-950/80 max-lg:via-[55%]" />
        <div aria-hidden className="absolute inset-x-0 bottom-0 -z-10 h-40 bg-gradient-to-t from-navy-950 to-transparent" />
        <div aria-hidden className="absolute inset-x-0 top-0 -z-10 h-32 bg-gradient-to-b from-navy-950/70 to-transparent" />
        <div aria-hidden className="absolute -left-24 top-1/3 -z-10 size-96 rounded-full bg-royal-600/30 blur-3xl" />

        <div className="mx-auto flex min-h-[34rem] max-w-7xl flex-col justify-center px-4 pb-44 pt-32 sm:px-6 lg:min-h-[42rem] lg:pb-52 lg:pt-40">
          <p className="reveal inline-flex w-fit items-center gap-2 rounded-full border border-white/25 bg-white/10 px-3.5 py-1.5 text-sm font-semibold backdrop-blur">
            <GraduationCap size={16} aria-hidden /> Student accommodation across South Africa
          </p>
          <h1 id="hero-title" className="reveal mt-5 max-w-3xl text-4xl font-extrabold leading-[1.08] tracking-tight [text-shadow:0_2px_24px_rgb(0_0_0/0.35)] sm:text-5xl lg:text-6xl">
            Find a place to call <span className="mr-bulb mr-bulb-light">home</span> while you study.
          </h1>
          <p className="reveal mt-5 max-w-xl text-base text-slate-100 sm:text-lg">
            Discover student accommodation near South African universities and colleges. Compare spaces, prices and facilities, then contact residences directly.
          </p>
        </div>
      </section>

      {/* Search panel overlaps the hero; the wrapper keeps the area behind it navy so no white gap shows */}
      <div className="relative z-20 mx-auto -mt-36 max-w-7xl px-4 sm:px-6 lg:-mt-40">
        <SearchPanel suggestions={suggestions} />
      </div>

      {/* LIVE MAP: top rated residences pop up over a schematic map of South Africa on a moving wave backdrop */}
      <section className="relative isolate overflow-hidden bg-navy-950 pb-16 pt-14 text-white sm:pt-16" aria-labelledby="live-h">
        <WaveBackdrop />
        <div className="relative mx-auto grid max-w-7xl items-center gap-10 px-4 sm:px-6 lg:grid-cols-[1fr_1.15fr]">
          <div>
            <p className="inline-flex items-center gap-1.5 text-sm font-bold uppercase tracking-wider text-coral-100"><Star size={15} aria-hidden className="fill-amber-300 text-amber-300" /> Top rated right now</p>
            <h2 id="live-h" className="font-display mt-2 text-3xl font-semibold leading-tight tracking-tight sm:text-5xl">The best-rated student homes across South Africa</h2>
            <p className="mt-4 max-w-xl text-slate-200">
              Watch the highest-rated residences light up on the map. The higher the rank, the bigger the pop-up. Ratings come from students; listings with no reviews show no rating.
            </p>
            <div className="mt-6 max-w-xl rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur sm:p-5">
              <AreaPicker groups={live.groups} />
              <p className="mt-3 text-xs text-slate-300">{mappedCount} mapped {mappedCount === 1 ? "residence" : "residences"}{demo ? " (sample data)" : ""}. Pick an area to open the full map filtered to it, or show all of South Africa.</p>
            </div>
            <p className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
              <Link href="/map" className="font-semibold text-white underline-offset-4 hover:underline">Open the full map</Link>
            </p>
          </div>
          <HeroLiveMap pins={live.pins} areas={live.areas} />
        </div>
      </section>

      </div>

      <HomeRibbons />
      <StatsBand s={stats} />
      <RecentlyViewed />

      {/* Popular cities (white) */}
      <section className="mx-auto max-w-7xl px-4 pt-16 sm:px-6">
        <SectionHeading eyebrow="Popular student cities" title="Start with a student hub" href="/provinces" hrefLabel="All provinces & cities" />
        <ul className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-4">
          {popular.map((c) => (
            <li key={c.slug}>
              <Link href={`/cities/${c.slug}`} className="card-hover group relative isolate flex aspect-[4/3] flex-col justify-end overflow-hidden rounded-2xl bg-navy-900 p-4 text-white shadow-card transition">
                <Image src={`/images/cities/${c.slug}.svg`} alt="" fill unoptimized sizes="(min-width:768px) 25vw, 50vw" className="-z-10 object-cover transition-transform duration-700 group-hover:scale-110" />
                <span aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-t from-navy-950/85 via-navy-950/15 to-transparent" />
                <span className="text-lg font-bold">{c.name}</span>
                <span className="text-sm text-slate-200">{provinceName(c.province)}</span>
                <span className="mt-1 text-xs font-semibold text-coral-100">{cityCounts[c.slug] ? `${cityCounts[c.slug]} ${demo ? "demo " : ""}listing${cityCounts[c.slug] === 1 ? "" : "s"}` : "Browse city"}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {/* Provinces (pale blue) */}
      <section className="mt-20 bg-surface py-16" aria-labelledby="prov-h">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <SectionHeading eyebrow="Browse by province" title="All nine provinces" intro="Pick a province to see its cities, institutions and accommodation." href="/provinces" hrefLabel="Province overview" />
          <h2 id="prov-h" className="sr-only">Provinces</h2>
          <ul className="grid grid-cols-1 gap-4 min-[420px]:grid-cols-2 lg:grid-cols-3">
            {provinces.map((p) => (
              <li key={p.slug}><ProvinceCard slug={p.slug} name={p.name} cities={allCities.filter((c) => c.province === p.slug).length} institutions={institutions.filter((i) => i.province === p.slug).length} /></li>
            ))}
          </ul>
        </div>
      </section>

      {/* Institutions (white) */}
      <section className="mx-auto max-w-7xl px-4 pt-16 sm:px-6">
        <SectionHeading eyebrow="Near your institution" title="Find accommodation near campus"
          intro="Public universities are shown here. The full directory also lists all 50 public TVET colleges; private institutions are still being added." href="/universities" hrefLabel="All institutions" />
        <ul className="scrollbar-none -mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-2 sm:mx-0 sm:grid sm:grid-cols-2 sm:overflow-visible sm:px-0 lg:grid-cols-4">
          {institutions.filter((i) => i.type !== "tvet-college" && i.type !== "private-institution").slice(0, 8).map((i) => (
            <li key={i.slug} className="w-64 shrink-0 snap-start sm:w-auto">
              <Link href={`/universities/${i.slug}`} className="card card-hover flex h-full items-center gap-3 p-4">
                <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-royal-50 text-sm font-extrabold text-royal-700">{(i.shortName ?? i.name).slice(0, 4)}</span>
                <span className="min-w-0"><span className="line-clamp-2 font-bold leading-snug text-navy-900">{i.name}</span>
                  <span className="text-sm text-muted">{provinceName(i.province)}</span></span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {/* Featured (pale blue) */}
      <section className="mt-16 bg-surface py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <SectionHeading eyebrow="Featured residences" title={demo ? "Sample listings" : "Featured residences"}
            intro={demo ? "These demo listings show how real residences will appear. They are not available accommodation." : "Hand-picked by the MyRoomza team."}
            href="/accommodation" hrefLabel="See all" />
          {featured.length ? (
            <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {featured.map((r) => <li key={r.id}><ResidenceCard r={r} /></li>)}
            </ul>
          ) : (
            <p className="card p-8 text-center text-muted">No residences have been published yet. Check back soon, or <Link className="font-semibold text-royal-700 underline" href="/list-your-residence">list yours</Link>.</p>
          )}
        </div>
      </section>

      <Showcase />
      <ReviewsSection reviews={featuredReviews} />

      {/* Why (white) */}
      <section className="mx-auto max-w-7xl px-4 pt-20 sm:px-6">
        <SectionHeading eyebrow="Why students use MyRoomza" title="Less scrolling, clearer choices" />
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            [Search, "One place to look", "Search by city, campus or budget instead of scattered posts."],
            [Scale, "Compare easily", "Prices, room types and facilities laid out the same way."],
            [MapPinned, "Understand location", "See where a residence is relative to your campus."],
            [MessageSquare, "Contact directly", "Reach the provider using the contact options they supply."],
          ].map(([Icon, t, d]) => {
            const I = Icon as typeof Search;
            return (
              <li key={t as string} className="card p-5">
                <span className="flex size-11 items-center justify-center rounded-xl bg-royal-50 text-royal-700"><I size={22} aria-hidden /></span>
                <h3 className="mt-4 font-bold text-navy-900">{t as string}</h3>
                <p className="mt-1 text-sm text-muted">{d as string}</p>
              </li>
            );
          })}
        </ul>
      </section>

      {/* How it works + checklist (white) */}
      <section className="mx-auto max-w-7xl px-4 pt-16 sm:px-6">
        <div className="grid gap-6 lg:grid-cols-2">
          <div>
            <SectionHeading eyebrow="How it works" title="Three steps to your shortlist" href="/how-it-works" hrefLabel="Learn more" />
            <ol className="space-y-3">
              {[["Search", "Pick a city or institution and set your budget."], ["Compare", "Check photos, prices, facilities and the map."], ["Contact", "Message or call the provider and ask your questions."]].map(([t, d], i) => (
                <li key={t} className="card flex gap-4 p-4">
                  <span aria-hidden className="flex size-10 shrink-0 items-center justify-center rounded-full bg-royal-600 font-bold text-white">{i + 1}</span>
                  <div><h3 className="font-bold text-navy-900"><span className="sr-only">Step {i + 1}: </span>{t}</h3><p className="text-sm text-muted">{d}</p></div>
                </li>
              ))}
            </ol>
          </div>
          <div className="rounded-3xl border border-line bg-surface p-6 sm:p-8">
            <p className="text-sm font-bold uppercase tracking-wider text-coral-600">Before you contact a provider</p>
            <h2 className="mt-1 text-2xl font-extrabold text-navy-900">How to choose a residence</h2>
            <ul className="mt-4 space-y-3">
              {checklist.map((c) => <li key={c} className="flex gap-3 text-sm text-ink"><CheckCircle2 size={20} aria-hidden className="mt-0.5 shrink-0 text-royal-600" />{c}</li>)}
            </ul>
            <Link href="/safety" className="mt-5 inline-block text-sm font-bold text-royal-700 underline">Read our safety and fraud guidance</Link>
          </div>
        </div>
      </section>

      {/* Owners */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-navy-900 to-royal-700 p-8 text-white sm:p-12">
          <div aria-hidden className="absolute -right-10 -top-10 size-56 rounded-full bg-coral-600/25 blur-2xl" />
          <div className="relative grid items-center gap-6 lg:grid-cols-[1.5fr_1fr]">
            <div>
              <p className="text-sm font-bold uppercase tracking-wider text-coral-100">For residence owners</p>
              <h2 className="mt-1 text-2xl font-extrabold sm:text-3xl">Reach students looking in your area</h2>
              <p className="mt-3 max-w-xl text-slate-200">Create a professional listing with photos, room options, pricing and a map location. Every listing is reviewed before it goes live.</p>
            </div>
            <div className="flex flex-col gap-3">
              <Link href="/list-your-residence" className="btn btn-accent"><Building size={18} aria-hidden /> List your residence</Link>
              <Link href="/accommodation" className="btn bg-white text-navy-900 hover:bg-royal-50">Start searching</Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}

import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ResidenceView } from "@/components/ResidenceView";
import { BackToResults } from "@/components/RememberSearch";
import { cityName, getResidenceBySlug, isPubliclyVisible, lowestPrice } from "@/lib/repo";
import { getUser } from "@/server/auth";
import { site } from "@/config/site";
import { getResidenceReviews } from "@/server/social";

export const dynamic = "force-dynamic";
type Props = { params: Promise<{ slug: string }>; searchParams?: Promise<{ chat?: string }> };

async function load(slug: string) {
  const r = getResidenceBySlug(slug);
  if (!r) return null;
  if (isPubliclyVisible(r)) return r;
  // Non-public listings are visible only to their owner and administrators (as a preview).
  const u = await getUser();
  if (u && (u.role === "admin" || u.id === r.providerUserId)) return r;
  return null;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const r = await load((await params).slug);
  if (!r) return { title: "Listing not found", robots: { index: false } };
  const desc = `${r.name} in ${r.suburb ?? ""} ${cityName(r.citySlug)}. From R${lowestPrice(r).toLocaleString("en-ZA")} per month. ${r.summary}`.slice(0, 200);
  return {
    title: r.name, description: desc, alternates: { canonical: `/residences/${r.slug}` },
    robots: r.isDemo || !isPubliclyVisible(r) ? { index: false, follow: false } : undefined,
    openGraph: { title: r.name, description: desc, url: `${site.url}/residences/${r.slug}`, images: r.images[0] ? [r.images[0].url] : undefined },
  };
}

export default async function ResidencePage({ params, searchParams }: Props) {
  const r = await load((await params).slug);
  if (!r) notFound();
  const u = await getUser();
  const chatNotice = (await searchParams)?.chat;
  const publicView = isPubliclyVisible(r);
  const jsonLd = {
    "@context": "https://schema.org", "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: site.url },
      { "@type": "ListItem", position: 2, name: cityName(r.citySlug), item: `${site.url}/cities/${r.citySlug}` },
      { "@type": "ListItem", position: 3, name: r.name },
    ],
  };
  // Structured data for search and AI answers. Ratings are only emitted from genuine (non-sample) reviews of real listings.
  const real = publicView && !r.isDemo ? getResidenceReviews(r.id).filter((x) => !x.isDemo) : [];
  const lodging = publicView && !r.isDemo ? {
    "@context": "https://schema.org", "@type": "LodgingBusiness", name: r.name, url: `${site.url}/residences/${r.slug}`,
    description: r.summary || undefined, image: r.images[0]?.url,
    address: { "@type": "PostalAddress", addressLocality: r.suburb ?? cityName(r.citySlug), addressRegion: cityName(r.citySlug), addressCountry: "ZA" },
    priceRange: `From R${lowestPrice(r).toLocaleString("en-ZA")} per month`,
    ...(real.length ? { aggregateRating: { "@type": "AggregateRating", ratingValue: Number((real.reduce((a, x) => a + x.rating, 0) / real.length).toFixed(1)), reviewCount: real.length, bestRating: 5, worstRating: 1 } } : {}),
  } : null;
  return (
    <>
      {lodging && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(lodging).replace(/</g, "\\u003c") }} />}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <div className="mx-auto max-w-7xl px-4 pt-4 sm:px-6"><BackToResults /></div>
      <ResidenceView r={r} mode={publicView ? "public" : "preview"} userName={u?.name} userEmail={u?.email} chatNotice={chatNotice} />
    </>
  );
}

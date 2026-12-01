import type { Metadata } from "next";
import Link from "next/link";
import { PageBand } from "@/components/PageHeader";
import { ReportForm } from "@/components/SimpleForms";
import { get } from "@/server/db";

export const metadata: Metadata = { title: "Report a listing", description: "Report an inaccurate, misleading or suspicious accommodation listing.", alternates: { canonical: "/report" } };

export default async function ReportPage({ searchParams }: { searchParams: Promise<{ listing?: string }> }) {
  const { listing } = await searchParams;
  const r = listing ? get<{ slug: string; name: string }>("SELECT slug, name FROM residences WHERE slug = ?", listing) : undefined;
  return (
    <>
      <PageBand crumbs={[{ label: "Home", href: "/" }, { label: "Report a listing" }]} title="Report a listing" intro="Help us keep MyRoomza trustworthy. Tell us what looks wrong." />
      <div className="mx-auto grid max-w-5xl gap-8 px-4 py-10 sm:px-6 md:grid-cols-[1fr_18rem]">
        <div className="card p-6"><ReportForm listing={r?.slug} listingName={r?.name} /></div>
        <aside className="space-y-3 text-sm text-muted"><p>An administrator reviews every report. Read how we handle them in the <Link className="font-semibold text-royal-700 underline" href="/legal/complaints">complaints procedure</Link>.</p>
          <p>Think you&apos;ve been scammed? See our <Link className="font-semibold text-royal-700 underline" href="/safety">safety guidance</Link> and contact your bank and the police.</p></aside>
      </div>
    </>
  );
}

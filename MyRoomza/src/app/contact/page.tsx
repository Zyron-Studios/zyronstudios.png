import type { Metadata } from "next";
import Link from "next/link";
import { PageBand } from "@/components/PageHeader";
import { ContactForm } from "@/components/SimpleForms";
import { site } from "@/config/site";

export const metadata: Metadata = { title: "Contact us", description: "Get in touch with the MyRoomza team.", alternates: { canonical: "/contact" } };

export default function ContactPage() {
  return (
    <>
      <PageBand crumbs={[{ label: "Home", href: "/" }, { label: "Contact" }]} title="Contact us" intro="Questions, feedback or a complaint? Send us a message." />
      <div className="mx-auto grid max-w-5xl gap-8 px-4 py-10 sm:px-6 md:grid-cols-[1fr_18rem]">
        <div className="card p-6"><ContactForm /></div>
        <aside className="space-y-2 text-sm text-muted">
          <h2 className="font-bold text-navy-900">Other ways to reach us</h2>
          <p>Email: {site.contact.email ?? "to be supplied"}</p>
          {site.contact.phone && <p>Phone: {site.contact.phone}</p>}
          {site.contact.address && <p>{site.contact.address}</p>}
          <p>To report a listing, use the Report button on the listing or the <Link className="font-semibold text-royal-700 underline" href="/report">report form</Link>.</p>
        </aside>
      </div>
    </>
  );
}

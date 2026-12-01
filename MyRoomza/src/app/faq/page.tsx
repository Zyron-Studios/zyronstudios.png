import type { Metadata } from "next";
import { PageBand } from "@/components/PageHeader";
import { faqs } from "@/content/faqs";

export const metadata: Metadata = { title: "Frequently asked questions", description: "Answers about finding student accommodation in South Africa, ratings and reviews, chatting with hosts, Premium status and referrals on MyRoomza.", alternates: { canonical: "/faq" } };

export default function FaqPage() {
  const jsonLd = {
    "@context": "https://schema.org", "@type": "FAQPage",
    mainEntity: faqs.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
  };
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <PageBand crumbs={[{ label: "Home", href: "/" }, { label: "FAQ" }]} title="Frequently asked questions" />
      <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
        <div className="space-y-3">{faqs.map((f) => (
          <details key={f.q} className="card group p-5"><summary className="cursor-pointer list-none font-bold text-navy-900 after:float-right after:content-['+'] group-open:after:content-['–']">{f.q}</summary><p className="mt-3 text-muted">{f.a}</p></details>
        ))}</div>
      </div>
    </>
  );
}

import Link from "next/link";
import { AlertTriangle } from "lucide-react";
import { DRAFT_NOTICE, legalDocs, type LegalDoc } from "@/content/legal";
import { PageBand } from "./PageHeader";

export function LegalDocument({ doc, draft = true }: { doc: LegalDoc; draft?: boolean }) {
  return (
    <>
      <PageBand crumbs={[{ label: "Home", href: "/" }, { label: doc.title }]} title={doc.title} intro={doc.summary} />
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-10 sm:px-6 lg:grid-cols-[1fr_16rem]">
        <article className="max-w-3xl">
          {draft && <p role="note" className="mb-8 flex gap-3 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950"><AlertTriangle size={20} aria-hidden className="shrink-0" />{DRAFT_NOTICE}</p>}
          {doc.sections.map((s) => (
            <section key={s.h} className="mb-8"><h2 className="text-xl font-extrabold text-navy-900">{s.h}</h2>
              {s.p.map((t) => <p key={t} className="mt-3 leading-relaxed text-ink">{t}</p>)}</section>
          ))}
        </article>
        <aside className="lg:sticky lg:top-24 lg:self-start" aria-label="Other policies">
          <h2 className="text-sm font-bold uppercase tracking-wide text-muted">Legal documents</h2>
          <ul className="mt-3 space-y-1 text-sm">{legalDocs.filter((d) => d.slug !== "safety").map((d) => (
            <li key={d.slug}><Link className={`block rounded-lg px-3 py-2 hover:bg-royal-50 ${d.slug === doc.slug ? "bg-royal-50 font-bold text-royal-700" : "text-navy-900"}`} href={`/legal/${d.slug}`}>{d.title}</Link></li>))}
            <li><Link className="block rounded-lg px-3 py-2 text-navy-900 hover:bg-royal-50" href="/safety">Safety & fraud guidance</Link></li></ul>
        </aside>
      </div>
    </>
  );
}

import Link from "next/link";
import { ChevronRight } from "lucide-react";

export function Breadcrumb({ items }: { items: { label: string; href?: string }[] }) {
  return (
    <nav aria-label="Breadcrumb" className="text-sm text-muted">
      <ol className="flex flex-wrap items-center gap-1">
        {items.map((it, i) => (
          <li key={it.label} className="flex items-center gap-1">
            {it.href ? <Link href={it.href} className="hover:text-royal-700 hover:underline">{it.label}</Link> : <span aria-current="page" className="font-semibold text-navy-900">{it.label}</span>}
            {i < items.length - 1 && <ChevronRight size={14} aria-hidden />}
          </li>
        ))}
      </ol>
    </nav>
  );
}

/** Dark hero band used by browse/landing pages so inner pages share the premium look. */
export function PageBand({ crumbs, title, intro, children }: { crumbs?: { label: string; href?: string }[]; title: string; intro?: string; children?: React.ReactNode }) {
  return (
    <div className="relative overflow-hidden bg-navy-950 text-white">
      <div aria-hidden className="absolute -right-20 -top-20 size-80 rounded-full bg-royal-600/30 blur-3xl" />
      <div aria-hidden className="absolute -bottom-24 left-1/3 size-64 rounded-full bg-coral-600/15 blur-3xl" />
      <div className="relative mx-auto max-w-7xl px-4 pb-10 pt-8 sm:px-6 sm:pb-12">
        {crumbs && <div className="[&_*]:!text-slate-300 [&_[aria-current]]:!text-white"><Breadcrumb items={crumbs} /></div>}
        <h1 className="mt-3 text-3xl font-extrabold tracking-tight sm:text-4xl">{title}</h1>
        {intro && <p className="mt-2 max-w-2xl text-slate-200">{intro}</p>}
        {children}
      </div>
    </div>
  );
}

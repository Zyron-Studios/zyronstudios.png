import Link from "next/link";
import { Compass, Home, Map, Search } from "lucide-react";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-20 text-center">
      <p className="font-display text-7xl font-extrabold text-royal-600">404</p>
      <h1 className="mt-2 font-display text-3xl font-extrabold text-navy-900">We couldn&apos;t find that page</h1>
      <p className="mt-2 text-muted">The link may be broken or the page may have moved. Try a search, or jump to one of these.</p>
      <form action="/accommodation" className="mx-auto mt-6 flex max-w-md gap-2" role="search">
        <label htmlFor="nf-q" className="sr-only">Search accommodation</label>
        <input id="nf-q" name="q" className="field flex-1" placeholder="City, suburb or university" />
        <button className="btn btn-primary" aria-label="Search"><Search size={18} aria-hidden /></button>
      </form>
      <ul className="mt-6 grid gap-3 sm:grid-cols-3">
        {[[Home, "Home", "/"], [Compass, "Find accommodation", "/accommodation"], [Map, "Explore the map", "/map"]].map(([I, t, h]) => {
          const Icon = I as typeof Home;
          return <li key={h as string}><Link href={h as string} className="card flex items-center justify-center gap-2 p-4 font-semibold text-navy-900 hover:shadow-lift"><Icon size={18} aria-hidden className="text-royal-600" /> {t as string}</Link></li>;
        })}
      </ul>
    </div>
  );
}

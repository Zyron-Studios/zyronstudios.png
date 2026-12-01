import Link from "next/link";
import { ArrowUpRight, MapPin } from "lucide-react";

/** Province tile: real counts of cities and institutions in the dataset. No listing counts are invented. */
export function ProvinceCard({ slug, name, cities, institutions }: { slug: string; name: string; cities: number; institutions: number }) {
  return (
    <Link href={`/provinces/${slug}`}
      className="group relative flex h-full min-h-36 flex-col justify-between overflow-hidden rounded-2xl border border-line bg-white p-5 shadow-card transition duration-300 hover:-translate-y-1 hover:border-royal-500 hover:shadow-lift">
      <svg aria-hidden className="absolute -right-6 -top-6 size-36 text-royal-100 transition-transform duration-500 group-hover:scale-110 group-hover:text-royal-100" viewBox="0 0 100 100" fill="none" stroke="currentColor" strokeWidth="1.2">
        <circle cx="50" cy="50" r="12" /><circle cx="50" cy="50" r="24" /><circle cx="50" cy="50" r="36" /><circle cx="50" cy="50" r="48" />
      </svg>
      <span className="relative flex size-11 items-center justify-center rounded-xl bg-gradient-to-br from-royal-600 to-navy-900 text-white shadow-card">
        <MapPin size={20} aria-hidden />
      </span>
      <span className="relative mt-5 block">
        <span className="block text-lg font-extrabold leading-tight text-navy-900">{name}</span>
        <span className="mt-0.5 block text-sm text-muted">{cities} {cities === 1 ? "city" : "cities"} · {institutions} institution{institutions === 1 ? "" : "s"}</span>
        <span className="mt-3 inline-flex items-center gap-1 text-sm font-bold text-coral-700">Explore accommodation <ArrowUpRight size={15} aria-hidden className="transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" /></span>
      </span>
    </Link>
  );
}

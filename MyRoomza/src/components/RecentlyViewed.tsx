"use client";

import Link from "next/link";
import Image from "next/image";
import { useEffect, useMemo } from "react";
import { setStored, useStored } from "@/lib/useStored";
import { Clock, X } from "lucide-react";

export interface Seen { slug: string; name: string; location: string; price: number; image: string | null }
const KEY = "myroomza:recent-v1";
const parse = (raw: string | null | undefined): Seen[] => { try { const v = JSON.parse(raw ?? "[]"); return Array.isArray(v) ? v.filter((x) => x && typeof x.slug === "string").slice(0, 8) : []; } catch { return []; } };

const read = (): Seen[] => parse(localStorage.getItem(KEY));

/** Renders nothing; remembers this residence in the visitor's browser so it can be listed under "Recently viewed". */
export function TrackView(p: Seen) {
  useEffect(() => {
    try { setStored(KEY, JSON.stringify([p, ...read().filter((x) => x.slug !== p.slug)].slice(0, 8))); } catch { /* storage unavailable */ }
  }, [p.slug]); // eslint-disable-line react-hooks/exhaustive-deps
  return null;
}

/** "Pick up where you left off": the last few residences this visitor opened, kept only on their device. */
export function RecentlyViewed() {
  // useStored returns undefined on the server and during hydration, so server and client HTML match.
  const raw = useStored(KEY);
  const items = useMemo(() => parse(raw), [raw]);
  if (!items.length) return null;
  const zar = new Intl.NumberFormat("en-ZA", { style: "currency", currency: "ZAR", maximumFractionDigits: 0 });
  return (
    <section className="mx-auto max-w-7xl px-4 pt-12 sm:px-6" aria-labelledby="recent-h">
      <div className="flex items-center justify-between gap-3">
        <h2 id="recent-h" className="flex items-center gap-2 text-xl font-extrabold text-navy-900"><Clock size={20} aria-hidden className="text-royal-600" /> Pick up where you left off</h2>
        <button type="button" onClick={() => { try { setStored(KEY, "[]"); } catch { /* ignore */ } }} className="inline-flex items-center gap-1 text-sm font-semibold text-muted hover:text-navy-900"><X size={14} aria-hidden /> Clear</button>
      </div>
      <ul className="mt-4 flex snap-x gap-3 overflow-x-auto pb-2">
        {items.map((s) => (
          <li key={s.slug} className="w-60 shrink-0 snap-start">
            <Link href={`/residences/${s.slug}`} className="card group block overflow-hidden transition hover:shadow-lift">
              <div className="relative aspect-[16/10] bg-royal-50">{s.image && <Image src={s.image} alt="" fill sizes="240px" unoptimized={s.image.startsWith("/api/")} className="object-cover transition duration-500 group-hover:scale-105" />}</div>
              <div className="p-3"><p className="truncate font-bold text-navy-900">{s.name}</p><p className="truncate text-xs text-muted">{s.location}</p>{s.price > 0 && <p className="mt-1 text-sm font-bold text-royal-700">from {zar.format(s.price)}</p>}</div>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

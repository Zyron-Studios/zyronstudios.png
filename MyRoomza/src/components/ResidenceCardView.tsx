import Link from "next/link";
import Image from "next/image";
import { Building2, Camera, Check, MapPin, Navigation, Star } from "lucide-react";
import { SaveButton } from "./SaveButton";
import { AMENITY_KEYS, type AmenityKey, type Tri } from "@/lib/types";
import { formatKm } from "@/lib/geo";

export const zar = new Intl.NumberFormat("en-ZA", { style: "currency", currency: "ZAR", maximumFractionDigits: 0 });

export interface CardData {
  id: string; slug: string; name: string; isDemo: boolean; featured?: boolean;
  location: string; institutionLabel: string | null;
  roomLabel: string; price: number;
  amenities: Record<AmenityKey, Tri>;
  availableFrom: string | null;
  image: { url: string; alt: string } | null; imageCount: number;
  distanceKm: number | null;
  approximate?: boolean;
  /** Student reviews of this host. With 0 reviews no score is shown. */
  rating?: { value: number; count: number };
  /** South African tags: NSFAS state, monthly top-up and walking minutes (only when the provider stated them). */
  sa?: { nsfas: "accredited" | "claimed" | "none"; topUp: number | null; walkMin: number | null } | null;
}

export function RatingLine({ value, count, className = "" }: { value: number; count: number; className?: string }) {
  if (count === 0) return <p className={`text-sm font-medium text-muted ${className}`}>No reviews yet</p>;
  return (
    <p className={`flex items-center gap-1 text-sm text-navy-900 ${className}`} aria-label={`Rated ${value.toFixed(1)} out of 5 from ${count} review${count === 1 ? "" : "s"}`}>
      <Star size={14} aria-hidden className="fill-amber-400 text-amber-400" />
      <span className="font-bold">{value.toFixed(1)}</span>
      <span className="text-muted">· {count} review{count === 1 ? "" : "s"}</span>
    </p>
  );
}

export function ResidenceCardView({ c, priority = false, selected = false, stretch = true }: { c: CardData; priority?: boolean; selected?: boolean; stretch?: boolean }) {
  // Only amenities the provider explicitly confirmed (true) are shown. Unknown is never shown as present.
  const chips = AMENITY_KEYS.filter(([k]) => c.amenities[k] === true).slice(0, 3);
  return (
    <article className={`card card-hover group relative flex h-full flex-col overflow-hidden ${selected ? "ring-2 ring-royal-500" : ""}`}>
      <div className="relative aspect-[4/3] overflow-hidden bg-royal-50">
        {c.image ? (
          <Image src={c.image.url} alt={c.image.alt} fill priority={priority} loading={priority ? undefined : "lazy"}
            sizes="(min-width:1280px) 25vw, (min-width:640px) 45vw, 100vw" className="object-cover transition-transform duration-500 group-hover:scale-105" />
        ) : (
          <div className="relative flex h-full flex-col items-center justify-center gap-2 overflow-hidden bg-gradient-to-br from-navy-900 to-royal-700 text-white">
            <span aria-hidden className="absolute -right-8 -top-8 size-32 rounded-full bg-white/10" />
            <span aria-hidden className="absolute -bottom-10 -left-6 size-36 rounded-full bg-coral-600/20" />
            <Building2 size={38} aria-hidden strokeWidth={1.5} className="relative" />
            <span className="relative text-sm font-semibold">No photos supplied</span>
          </div>
        )}
        <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-navy-950/50 to-transparent" />
        <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
          {c.isDemo && <span className="rounded-full bg-navy-900 px-2.5 py-1 text-xs font-bold text-white">Demo listing</span>}
        </div>
        {c.imageCount > 1 && (
          <span className="absolute bottom-3 left-3 inline-flex items-center gap-1 rounded-full bg-navy-950/80 px-2.5 py-1 text-xs font-semibold text-white">
            <Camera size={13} aria-hidden /> {c.imageCount}
          </span>
        )}
        <div className="absolute right-3 top-3"><SaveButton id={c.id} name={c.name} /></div>
      </div>

      <div className="flex flex-1 flex-col p-4">
        <p className="flex items-center gap-1 text-sm text-muted"><MapPin size={14} aria-hidden className="shrink-0" /> <span className="truncate">{c.location}</span></p>
        <h3 className="mt-1 text-lg font-bold leading-snug text-navy-900">
          <Link href={`/residences/${c.slug}`} className={stretch ? "after:absolute after:inset-0 after:content-[''] focus-visible:after:rounded-2xl" : "hover:text-royal-700 hover:underline"}>{c.name}</Link>
        </h3>
        {c.rating && <RatingLine value={c.rating.value} count={c.rating.count} className="mt-1" />}
        {c.institutionLabel && <p className="mt-0.5 text-sm text-muted">Near {c.institutionLabel}</p>}
        {c.distanceKm != null && (
          <p className="mt-0.5 flex items-center gap-1 text-sm font-medium text-royal-700"><Navigation size={13} aria-hidden /> {formatKm(c.distanceKm)} straight-line{c.approximate ? " (approx.)" : ""}</p>
        )}

        <p className="mt-3 text-sm text-ink">{c.roomLabel}</p>
        <p className="mt-0.5">
          <span className="text-xs text-muted">From </span>
          <span className="text-xl font-extrabold text-navy-900">{zar.format(c.price)}</span>
          <span className="text-sm text-muted"> per month</span>
        </p>

        {c.sa && (
          <ul className="mt-3 flex flex-wrap gap-1.5" aria-label="Funding and commute">
            <li className={`rounded-full px-2.5 py-1 text-xs font-bold ${c.sa.nsfas === "accredited" ? "bg-emerald-100 text-emerald-900" : "bg-slate-100 text-slate-700"}`}>{c.sa.nsfas === "accredited" ? "NSFAS (declared)" : c.sa.nsfas === "claimed" ? "NSFAS (unconfirmed)" : "Non-NSFAS"}</li>
            {c.sa.nsfas !== "none" && c.sa.topUp != null && <li className="rounded-full bg-royal-50 px-2.5 py-1 text-xs font-bold text-royal-700">{c.sa.topUp > 0 ? `Top-up ${zar.format(c.sa.topUp)}` : "No top-up"}</li>}
            {c.sa.walkMin != null && <li className="rounded-full bg-royal-50 px-2.5 py-1 text-xs font-bold text-royal-700">{c.sa.walkMin} min walk</li>}
          </ul>
        )}
        {chips.length > 0 && (
          <ul className="mt-3 flex flex-wrap gap-1.5">
            {chips.map(([k, label]) => (
              <li key={k} className="inline-flex items-center gap-1 rounded-full bg-surface px-2.5 py-1 text-xs font-medium text-navy-800">
                <Check size={12} aria-hidden /> {label.replace(" included", "").replace(" features", "")}
              </li>
            ))}
          </ul>
        )}

        <p className="mt-auto pt-4 text-sm font-semibold text-royal-700">
          {c.availableFrom ? `Available from ${new Date(c.availableFrom + "T00:00:00").toLocaleDateString("en-ZA", { day: "numeric", month: "short", year: "numeric" })}` : "Availability: ask provider"}
        </p>
      </div>
    </article>
  );
}

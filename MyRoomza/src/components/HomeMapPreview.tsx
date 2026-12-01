import Link from "next/link";

/**
 * Lightweight map preview (no tiles, no JS). Plots the real stored coordinates of published listings
 * on a schematic of South Africa's bounding box. Clicking opens the full interactive map.
 */
export function HomeMapPreview({ points }: { points: { id: string; lat: number; lng: number }[] }) {
  const [minLat, maxLat, minLng, maxLng] = [-35, -22, 16, 33];
  return (
    <Link href="/map" aria-label={`Open map search. ${points.length} mapped residences.`}
      className="group relative block aspect-[4/3] overflow-hidden rounded-3xl border border-white/15 bg-gradient-to-br from-royal-700/50 to-navy-900 shadow-panel">
      <div aria-hidden className="absolute inset-0 opacity-30 [background-image:linear-gradient(#ffffff26_1px,transparent_1px),linear-gradient(90deg,#ffffff26_1px,transparent_1px)] [background-size:32px_32px]" />
      {points.map((p) => (
        <span key={p.id} aria-hidden className="absolute size-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-coral-600 shadow-lg transition-transform group-hover:scale-125"
          style={{ left: `${((p.lng - minLng) / (maxLng - minLng)) * 100}%`, top: `${((maxLat - p.lat) / (maxLat - minLat)) * 100}%` }} />
      ))}
      <span className="absolute bottom-3 left-3 rounded-full bg-navy-950/80 px-3 py-1 text-xs font-semibold text-white backdrop-blur">
        {points.length} mapped {points.length === 1 ? "residence" : "residences"} · schematic preview
      </span>
    </Link>
  );
}

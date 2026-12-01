import { Star } from "lucide-react";

/** Read-only star row. `value` may be fractional (4.7 fills 4 full stars and most of the fifth). */
export function Stars({ value, size = 16, className = "" }: { value: number; size?: number; className?: string }) {
  return (
    <span className={`inline-flex items-center gap-0.5 ${className}`} aria-hidden>
      {[1, 2, 3, 4, 5].map((i) => {
        const fill = Math.max(0, Math.min(1, value - (i - 1)));
        return (
          <span key={i} className="relative inline-block" style={{ width: size, height: size }}>
            <Star size={size} className="absolute inset-0 text-slate-300" />
            <span className="absolute inset-0 overflow-hidden" style={{ width: `${fill * 100}%` }}><Star size={size} className="fill-amber-400 text-amber-400" /></span>
          </span>
        );
      })}
    </span>
  );
}

/** No reviews means no score: we never show a starting 5.0 that nobody gave. */
export function RatingSummaryLine({ display, count }: { display: number; count: number; isNew?: boolean }) {
  if (count === 0) return <span className="inline-flex items-center gap-2 text-sm font-semibold text-muted">No reviews yet</span>;
  return (
    <span className="inline-flex items-center gap-2" aria-label={`Rated ${display.toFixed(1)} out of 5 from ${count} review${count === 1 ? "" : "s"}`}>
      <Stars value={display} />
      <span className="font-bold text-navy-900">{display.toFixed(1)}</span>
      <span className="text-muted">· {count} review{count === 1 ? "" : "s"}</span>
    </span>
  );
}


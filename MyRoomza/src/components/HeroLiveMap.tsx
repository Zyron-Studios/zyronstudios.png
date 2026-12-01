"use client";

import Link from "next/link";
import Image from "next/image";
import { useEffect, useMemo, useRef, useState } from "react";
import { Star } from "lucide-react";
import { SA_PATH, SA_OUTER_PATH, SA_VIEW, project } from "@/lib/saMap";
import { zar } from "./ResidenceCardView";

export interface HeroPin {
  id: string; slug: string; name: string; city: string; lat: number; lng: number;
  rating: { value: number; count: number }; price: number; demo: boolean; image: string | null;
  citySlug: string; host: { name: string };
}
export interface AreaDot { slug: string; name: string; lat: number; lng: number; count: number }

/** One seamless wave path: `k` periods per 1200 units, drawn across 2400 so a -50% shift loops perfectly. */
function wavePath(amp: number, k: number, phase: number, y: number) {
  const pts: string[] = [];
  for (let x = 0; x <= 2400; x += 20) pts.push(`${x} ${(y + Math.sin((x / 1200) * Math.PI * 2 * k + phase) * amp).toFixed(1)}`);
  return `M${pts.join(" L")} L2400 400 L0 400 Z`;
}
const WAVES = [
  { d: wavePath(16, 2, 0, 90), fill: "rgba(61,113,238,0.20)", dur: 34, bob: 7, top: "8%" },
  { d: wavePath(20, 3, 1.2, 110), fill: "rgba(37,87,214,0.26)", dur: 26, bob: 9, top: "24%" },
  { d: wavePath(14, 4, 2.4, 120), fill: "rgba(255,154,107,0.13)", dur: 21, bob: 6, top: "40%" },
  { d: wavePath(22, 2, 3.6, 130), fill: "rgba(143,176,255,0.12)", dur: 42, bob: 11, top: "52%" },
  { d: wavePath(18, 3, 4.8, 140), fill: "rgba(11,31,75,0.55)", dur: 30, bob: 8, top: "66%" },
];

/** The animated "live wallpaper": drifting wave layers in the site's blues with a warm coral glow. Pure CSS transforms. */
export function WaveBackdrop({ className = "" }: { className?: string }) {
  return (
    <div aria-hidden className={`mr-waves pointer-events-none absolute inset-0 overflow-hidden ${className}`}>
      <div className="mr-aurora absolute -left-1/4 top-0 h-full w-3/4" />
      {WAVES.map((w, i) => (
        <div key={i} className="mr-wave-bob absolute inset-x-0 h-[48%]" style={{ top: w.top, ["--bob" as string]: `${w.bob}px`, animationDuration: `${7 + i * 2}s` }}>
          <svg className="mr-wave-x absolute left-0 top-0 h-full w-[200%]" viewBox="0 0 2400 400" preserveAspectRatio="none" style={{ animationDuration: `${w.dur}s`, animationDirection: i % 2 ? "reverse" : "normal" }}>
            <path d={w.d} fill={w.fill} />
          </svg>
        </div>
      ))}
    </div>
  );
}

type Active = { key: number; idx: number; leaving: boolean };

/** Size tiers: the higher the rank, the bigger the pop-up. */
function tier(idx: number): "lg" | "md" | "sm" { return idx < 2 ? "lg" : idx < 5 ? "md" : "sm"; }

export function HeroLiveMap({ pins, areas }: { pins: HeroPin[]; areas: AreaDot[] }) {
  const [active, setActive] = useState<Active[]>([]);
  const rootRef = useRef<HTMLDivElement>(null);
  const activeRef = useRef<Active[]>([]);
  // Keys of pop-ups the pointer is currently over. A Set (not a boolean) so a card that disappears while hovered can never leave the map "stuck".
  const hover = useRef<Set<number>>(new Set());

  const pos = useMemo(() => pins.map((p) => project(p.lng, p.lat)), [pins]);

  useEffect(() => {
    if (!pins.length) return;
    const maxActive = window.innerWidth < 640 ? 2 : 4;
    const commit = () => setActive([...activeRef.current]);

    let alive = true, inView = true, keyN = 0;
    const timers = new Set<number>();
    const recent: number[] = [];
    const later = (fn: () => void, ms: number) => { const t = window.setTimeout(() => { timers.delete(t); fn(); }, ms); timers.add(t); };
    const io = new IntersectionObserver(([e]) => { inView = e.isIntersecting; }, { threshold: 0.15 });
    if (rootRef.current) io.observe(rootRef.current);

    const leave = (key: number) => {
      if (!alive) return;
      if (hover.current.has(key)) { later(() => leave(key), 1500); return; } // stay while someone is reading it
      activeRef.current = activeRef.current.map((a) => (a.key === key ? { ...a, leaving: true } : a)); commit();
      later(() => { hover.current.delete(key); activeRef.current = activeRef.current.filter((a) => a.key !== key); commit(); }, 450);
    };
    const show = (idx: number) => {
      const key = ++keyN;
      activeRef.current = [...activeRef.current, { key, idx, leaving: false }]; commit();
      recent.push(idx); if (recent.length > Math.min(8, pins.length - 1)) recent.shift();
      later(() => leave(key), 4200 + Math.random() * 2400);
    };
    const spawn = () => {
      if (!alive || document.hidden || !inView) return;
      const cur = activeRef.current.filter((a) => !a.leaving);
      if (cur.length >= maxActive) return;
      const cands: { i: number; w: number }[] = [];
      pins.forEach((_, i) => {
        if (cur.some((a) => a.idx === i) || recent.includes(i)) return;
        // keep pop-ups apart so they never cover each other
        if (cur.some((a) => Math.hypot(pos[a.idx].x - pos[i].x, pos[a.idx].y - pos[i].y) < 110)) return;
        cands.push({ i, w: 1 / (1 + i * 0.12) }); // better ranked listings appear a little more often, but every location gets its turn
      });
      if (!cands.length) return;
      let r = Math.random() * cands.reduce((s, c) => s + c.w, 0);
      for (const c of cands) { r -= c.w; if (r <= 0) { show(c.i); return; } }
      show(cands[cands.length - 1].i);
    };

    later(() => show(0), 400);
    later(spawn, 1100);
    later(spawn, 1900);
    const loop = window.setInterval(spawn, 1100);
    return () => { alive = false; window.clearInterval(loop); timers.forEach((t) => window.clearTimeout(t)); io.disconnect(); };
  }, [pins, pos]);

  return (
    <div ref={rootRef} className="relative mx-auto w-full max-w-[44rem]" style={{ aspectRatio: `${SA_VIEW.w} / ${SA_VIEW.h}` }}>
      <svg viewBox={`0 0 ${SA_VIEW.w} ${SA_VIEW.h}`} className="absolute inset-0 h-full w-full" role="img"
        aria-label={`Schematic map of South Africa showing the top rated student residences. ${pins.length} highlighted.`}>
        <defs>
          <linearGradient id="mr-land" x1="0.1" y1="0" x2="0.9" y2="1">
            <stop offset="0" stopColor="#3d71ee" /><stop offset="0.55" stopColor="#1c47b8" /><stop offset="1" stopColor="#0b1f4b" />
          </linearGradient>
          <pattern id="mr-dots" width="14" height="14" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1.1" fill="#fff" opacity="0.16" /></pattern>
          <clipPath id="mr-clip"><path d={SA_PATH} clipRule="evenodd" /></clipPath>
          <filter id="mr-glow" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="9" /></filter>
        </defs>
        <path d={SA_OUTER_PATH} fill="none" stroke="#ff9a6b" strokeOpacity="0.55" strokeWidth="10" filter="url(#mr-glow)" />
        <path d={SA_PATH} fill="url(#mr-land)" fillRule="evenodd" stroke="#a9c3ff" strokeOpacity="0.8" strokeWidth="2" strokeLinejoin="round" />
        <rect width={SA_VIEW.w} height={SA_VIEW.h} fill="url(#mr-dots)" clipPath="url(#mr-clip)" />
        {areas.map((a) => { const p = project(a.lng, a.lat); return <circle key={a.slug} cx={p.x} cy={p.y} r={4} fill="#fff" opacity="0.55" />; })}
      </svg>

      {/* Area dots are real links: tapping one opens the full map on that city. */}
      {areas.map((a) => {
        const p = project(a.lng, a.lat);
        return (
          <Link key={a.slug} href={`/map?city=${a.slug}`} aria-label={`Show the ${a.count} residence${a.count === 1 ? "" : "s"} in ${a.name} on the map`}
            className="absolute z-[1] block size-6 -translate-x-1/2 -translate-y-1/2 rounded-full focus-visible:outline-offset-0"
            style={{ left: `${(p.x / SA_VIEW.w) * 100}%`, top: `${(p.y / SA_VIEW.h) * 100}%` }}>
            <span aria-hidden className="mr-ping absolute inset-1 rounded-full bg-coral-600/70" />
          </Link>
        );
      })}

      {active.map((a) => {
        const pin = pins[a.idx], p = pos[a.idx];
        if (!pin) return null;
        const xPct = (p.x / SA_VIEW.w) * 100, yPct = (p.y / SA_VIEW.h) * 100;
        const t = tier(a.idx);
        const below = yPct < 30; // near the top of the map the card opens downwards so it never leaves the frame
        const shift = xPct > 68 ? "-85%" : xPct < 28 ? "-15%" : "-50%";
        const photo = pin.image ?? `/images/cities/${pin.citySlug}.svg`;
        const photoH = t === "lg" ? "h-24 sm:h-28" : t === "md" ? "h-16 sm:h-20" : "h-11 sm:h-14";
        const initials = pin.host.name.split(/\s+/).filter(Boolean).map((w) => w[0]).slice(0, 2).join("").toUpperCase() || "H";
        return (
          <div key={a.key} className="absolute z-10" style={{ left: `${xPct}%`, top: `${yPct}%` }}
            onMouseEnter={() => { hover.current.add(a.key); }} onMouseLeave={() => { hover.current.delete(a.key); }}
            onFocus={() => { hover.current.add(a.key); }} onBlur={() => { hover.current.delete(a.key); }}>
            <span aria-hidden className="mr-ring absolute -left-2.5 -top-2.5 size-5 rounded-full border-2 border-coral-600" />
            <span aria-hidden className="absolute -left-1 -top-1 size-2 rounded-full bg-white" />
            <div className={`mr-pop ${a.leaving ? "mr-pop-out" : ""} absolute ${below ? "top-3 origin-top" : "bottom-3 origin-bottom"}`} style={{ transform: `translateX(${shift})`, left: 0 }}>
              <div className={`mr-pop-inner overflow-hidden rounded-2xl border border-white/25 bg-white text-navy-900 shadow-panel ${t === "lg" ? "w-48 sm:w-60" : t === "md" ? "w-40 sm:w-48" : "w-36 sm:w-44"}`}>
                <div className={`relative ${photoH} overflow-hidden bg-royal-50`}>
                  <Image src={photo} alt={pin.name} width={240} height={112} unoptimized={photo.endsWith(".svg") || photo.startsWith("/api/")} className="mr-kb size-full object-cover" />
                  <span aria-hidden className="absolute inset-0 bg-gradient-to-t from-navy-950/70 via-transparent to-transparent" />
                  <span className="absolute bottom-1.5 left-2 text-[11px] font-extrabold text-white sm:text-xs">{pin.price > 0 ? `from ${zar.format(pin.price)}` : pin.city}</span>
                </div>
                <div className="p-2 sm:p-2.5">
                  <Link href={`/residences/${pin.slug}`} className={`block truncate font-bold leading-tight hover:underline ${t === "lg" ? "text-sm" : "text-xs"}`}>{pin.name}</Link>
                  <p className="mt-0.5 flex items-center gap-1 text-[11px] text-muted">
                    {pin.rating.count > 0 ? (
                      <>
                        <Star size={11} aria-hidden className="fill-amber-400 text-amber-400" />
                        <span className="font-bold text-navy-900">{pin.rating.value.toFixed(1)}</span>
                        <span className="truncate">· {pin.rating.count} review{pin.rating.count === 1 ? "" : "s"}{pin.demo ? " · demo" : ""}</span>
                      </>
                    ) : <span className="truncate">No reviews yet{pin.demo ? " · demo" : ""}</span>}
                  </p>
                  <div className="mt-1.5 flex items-center gap-2 border-t border-line pt-1.5">
                    <span aria-hidden className="flex size-6 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-royal-600 to-coral-600 text-[10px] font-extrabold text-white sm:size-7">{initials}</span>
                    <span className="min-w-0 leading-tight">
                      <span className="block truncate text-[11px] font-semibold text-navy-900">{pin.host.name}</span>
                      <span className="flex items-center gap-1 text-[10px] text-muted">Host · {pin.city}</span>
                    </span>
                  </div>
                </div>
              </div>
              <span aria-hidden className={`block size-2.5 bg-white ${below ? "absolute -top-1" : "-mt-px"}`} style={{ marginLeft: `${-parseFloat(shift)}%`, transform: "translateX(-50%) rotate(45deg)" }} />
            </div>
          </div>
        );
      })}
    </div>
  );
}

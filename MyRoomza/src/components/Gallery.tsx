"use client";

import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import { Camera, ChevronLeft, ChevronRight, ImageOff, Maximize2, X } from "lucide-react";

interface Img { id?: string; url: string; alt: string }

export function Gallery({ images, name }: { images: Img[]; name: string }) {
  const [index, setIndex] = useState(0);
  const [open, setOpen] = useState(false);
  const [failed, setFailed] = useState<Set<string>>(new Set());
  const touch = useRef<number | null>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const opener = useRef<HTMLElement | null>(null);
  const n = images.length;

  const go = useCallback((d: number) => setIndex((i) => (i + d + n) % n), [n]);

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
      if (e.key === "ArrowRight") go(1);
      if (e.key === "ArrowLeft") go(-1);
      if (e.key === "Tab") { e.preventDefault(); closeRef.current?.focus(); } // minimal focus trap: close button is the only stop besides prev/next
    };
    document.addEventListener("keydown", key);
    return () => { document.body.style.overflow = prev; document.removeEventListener("keydown", key); opener.current?.focus(); };
  }, [open, go]);

  if (n === 0) {
    return (
      <div className="flex aspect-[16/7] min-h-56 w-full flex-col items-center justify-center gap-2 rounded-3xl bg-gradient-to-br from-navy-900 to-royal-700 text-white">
        <Camera size={40} aria-hidden strokeWidth={1.5} /><p className="font-semibold">No photos supplied</p>
        <p className="text-sm text-slate-200">The provider has not added photos to this listing yet.</p>
      </div>
    );
  }

  const swipe = {
    onTouchStart: (e: React.TouchEvent) => { touch.current = e.touches[0].clientX; },
    onTouchEnd: (e: React.TouchEvent) => {
      if (touch.current == null) return;
      const dx = e.changedTouches[0].clientX - touch.current; touch.current = null;
      if (Math.abs(dx) > 40) go(dx < 0 ? 1 : -1);
    },
  };
  const pic = (img: Img, { contain = false, priority = false, sizes }: { contain?: boolean; priority?: boolean; sizes: string }) =>
    failed.has(img.url) ? (
      <div className="flex h-full w-full flex-col items-center justify-center gap-1 bg-royal-50 text-muted"><ImageOff size={28} aria-hidden /><span className="text-sm">Image unavailable</span></div>
    ) : (
      <Image src={img.url} alt={img.alt} fill priority={priority} sizes={sizes} onError={() => setFailed((s) => new Set(s).add(img.url))} className={contain ? "object-contain" : "object-cover"} />
    );

  return (
    <div>
      <div className="grid gap-2 lg:grid-cols-[2fr_1fr]">
        <div className="relative aspect-[4/3] overflow-hidden rounded-3xl bg-royal-50 sm:aspect-[16/10]" {...swipe} style={{ touchAction: "pan-y" }}>
          {pic(images[index], { priority: index === 0, sizes: "(min-width:1024px) 66vw, 100vw" })}
          <button type="button" onClick={(e) => { opener.current = e.currentTarget; setOpen(true); }} aria-label={`Open full-screen gallery (${n} photo${n === 1 ? "" : "s"})`}
            className="absolute inset-0 cursor-zoom-in" />
          <span className="pointer-events-none absolute bottom-3 left-3 inline-flex items-center gap-1.5 rounded-full bg-navy-950/80 px-3 py-1.5 text-sm font-semibold text-white"><Camera size={14} aria-hidden /> {index + 1} / {n}</span>
          <span className="pointer-events-none absolute bottom-3 right-3 inline-flex items-center gap-1.5 rounded-full bg-white/90 px-3 py-1.5 text-sm font-semibold text-navy-900"><Maximize2 size={14} aria-hidden /> View all</span>
          {n > 1 && (
            <>
              <button type="button" onClick={() => go(-1)} aria-label="Previous photo" className="absolute left-3 top-1/2 z-10 flex size-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 shadow-card hover:bg-white"><ChevronLeft aria-hidden /></button>
              <button type="button" onClick={() => go(1)} aria-label="Next photo" className="absolute right-3 top-1/2 z-10 flex size-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 shadow-card hover:bg-white"><ChevronRight aria-hidden /></button>
            </>
          )}
        </div>
        {n > 1 && (
          <ul className="grid grid-cols-4 gap-2 lg:grid-cols-2 lg:grid-rows-2" aria-label="Photo thumbnails">
            {images.slice(0, 4).map((img, i) => (
              <li key={img.id ?? img.url} className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-royal-50 lg:aspect-auto">
                <button type="button" onClick={() => setIndex(i)} aria-label={`Show photo ${i + 1}`} aria-current={i === index} className={`absolute inset-0 z-10 rounded-2xl ${i === index ? "ring-2 ring-inset ring-royal-600" : ""}`} />
                {pic(img, { sizes: "(min-width:1024px) 22vw, 25vw" })}
                {i === 3 && n > 4 && <span className="pointer-events-none absolute inset-0 flex items-center justify-center bg-navy-950/60 text-lg font-bold text-white">+{n - 4}</span>}
              </li>
            ))}
          </ul>
        )}
      </div>

      {open && (
        <div role="dialog" aria-modal="true" aria-label={`${name} photo gallery`} className="fixed inset-0 z-[90] flex flex-col bg-navy-950/95 text-white" {...swipe}>
          <div className="flex items-center justify-between px-4 py-3">
            <p className="text-sm font-semibold" aria-live="polite">{index + 1} / {n}</p>
            <button ref={closeRef} type="button" onClick={() => setOpen(false)} aria-label="Close gallery" className="flex size-11 items-center justify-center rounded-full bg-white/10 hover:bg-white/20"><X aria-hidden /></button>
          </div>
          <div className="relative min-h-0 flex-1" style={{ touchAction: "pan-y" }}>
            {pic(images[index], { contain: true, sizes: "100vw" })}
            {n > 1 && (
              <>
                <button type="button" onClick={() => go(-1)} aria-label="Previous photo" className="absolute left-3 top-1/2 flex size-12 -translate-y-1/2 items-center justify-center rounded-full bg-white/15 hover:bg-white/25"><ChevronLeft aria-hidden /></button>
                <button type="button" onClick={() => go(1)} aria-label="Next photo" className="absolute right-3 top-1/2 flex size-12 -translate-y-1/2 items-center justify-center rounded-full bg-white/15 hover:bg-white/25"><ChevronRight aria-hidden /></button>
              </>
            )}
          </div>
          <p className="px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] text-center text-sm text-slate-200">{images[index].alt}</p>
        </div>
      )}
    </div>
  );
}

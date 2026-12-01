"use client";

import { useEffect, useRef, useState } from "react";
import { Pause, Play } from "lucide-react";

/**
 * Muted looping background video. It always plays (it is silent and decorative) and the visitor can pause it with the button.
 * If the browser blocks autoplay, the still poster stays visible and the button becomes "Play".
 */
export function HeroVideo({ src, poster, className = "" }: { src: string; poster: string; className?: string }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(true);
  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    v.muted = true;
    v.play().then(() => setPlaying(true)).catch(() => setPlaying(false));
  }, []);
  const toggle = () => {
    const v = ref.current;
    if (!v) return;
    if (v.paused) v.play().then(() => setPlaying(true)).catch(() => setPlaying(false));
    else { v.pause(); setPlaying(false); }
  };
  return (
    <>
      <video ref={ref} className={className} src={src} poster={poster} autoPlay muted loop playsInline preload="auto" width={1920} height={894} aria-hidden tabIndex={-1} disablePictureInPicture />
      <button type="button" onClick={toggle} aria-label={playing ? "Pause background video" : "Play background video"}
        className="absolute bottom-24 right-4 z-30 flex size-10 items-center justify-center rounded-full bg-navy-950/60 text-white backdrop-blur transition hover:bg-navy-950/80 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white sm:right-6 lg:bottom-28">
        {playing ? <Pause size={16} aria-hidden /> : <Play size={16} aria-hidden />}
      </button>
    </>
  );
}

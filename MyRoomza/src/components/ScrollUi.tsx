"use client";

import { useEffect, useState } from "react";
import { ArrowUp } from "lucide-react";

/** Thin reading-progress bar at the top of the page and a back-to-top button once you've scrolled. */
export function ScrollUi() {
  const [p, setP] = useState(0);
  const [show, setShow] = useState(false);
  useEffect(() => {
    let raf = 0;
    const on = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const h = document.documentElement.scrollHeight - window.innerHeight;
        setP(h > 0 ? Math.min(1, window.scrollY / h) : 0);
        setShow(window.scrollY > 900);
      });
    };
    on();
    window.addEventListener("scroll", on, { passive: true });
    window.addEventListener("resize", on);
    return () => { window.removeEventListener("scroll", on); window.removeEventListener("resize", on); cancelAnimationFrame(raf); };
  }, []);
  return (
    <>
      <div aria-hidden className="pointer-events-none fixed inset-x-0 top-0 z-[70] h-[3px]"><div className="h-full origin-left bg-gradient-to-r from-royal-600 to-coral-600" style={{ transform: `scaleX(${p})` }} /></div>
      <button type="button" onClick={() => window.scrollTo({ top: 0, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" })}
        aria-label="Back to top" tabIndex={show ? 0 : -1}
        className={`fixed bottom-24 left-4 z-40 flex size-11 items-center justify-center rounded-full bg-navy-900 text-white shadow-lift transition-all duration-300 hover:bg-royal-700 lg:bottom-6 lg:left-6 ${show ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-3 opacity-0"}`}>
        <ArrowUp size={20} aria-hidden />
      </button>
    </>
  );
}

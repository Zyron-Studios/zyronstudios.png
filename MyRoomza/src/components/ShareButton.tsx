"use client";

import { Check, Link2, Mail, MessageCircle, Share2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";

/** Share menu: copy link, WhatsApp, email, and the device's own share sheet when available. */
export function ShareButton({ title }: { title: string }) {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const away = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", away); document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("mousedown", away); document.removeEventListener("keydown", esc); };
  }, [open]);

  const url = () => window.location.href;
  const copy = async () => {
    try { await navigator.clipboard.writeText(url()); setCopied(true); window.setTimeout(() => setCopied(false), 2500); }
    catch { window.prompt("Copy this link", url()); }
  };
  const item = "flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm font-medium text-navy-900 hover:bg-royal-50";
  return (
    <div ref={ref} className="relative">
      <button type="button" onClick={() => setOpen((v) => !v)} aria-expanded={open} aria-haspopup="menu" className="btn btn-outline !min-h-11">
        <Share2 size={18} aria-hidden /> Share
      </button>
      <span className="sr-only" role="status">{copied ? "Link copied to clipboard" : ""}</span>
      {open && (
        <div role="menu" className="absolute right-0 z-50 mt-2 w-56 rounded-2xl border border-line bg-white p-2 shadow-lift">
          <button role="menuitem" type="button" className={item} onClick={copy}>{copied ? <Check size={16} aria-hidden className="text-emerald-700" /> : <Link2 size={16} aria-hidden />} {copied ? "Link copied" : "Copy link"}</button>
          <a role="menuitem" className={item} target="_blank" rel="noopener noreferrer" href={`https://wa.me/?text=${encodeURIComponent(`${title} on MyRoomza: ${typeof window === "undefined" ? "" : url()}`)}`}><MessageCircle size={16} aria-hidden /> WhatsApp</a>
          <a role="menuitem" className={item} href={`mailto:?subject=${encodeURIComponent(title)}&body=${encodeURIComponent(typeof window === "undefined" ? "" : url())}`}><Mail size={16} aria-hidden /> Email</a>
          {typeof navigator !== "undefined" && typeof navigator.share === "function" && <button role="menuitem" type="button" className={item} onClick={async () => { try { await navigator.share({ title, url: url() }); setOpen(false); } catch { /* cancelled */ } }}><Share2 size={16} aria-hidden /> More options…</button>}
        </div>
      )}
    </div>
  );
}

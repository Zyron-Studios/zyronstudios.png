"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { OPEN_COOKIE_PREFS } from "./CookiePreferencesLink";
import { setStored, useStored } from "@/lib/useStored";

const KEY = "myroomza:cookie-consent:v1";
type Consent = { analytics: boolean; marketing: boolean; savedAt: string };

const parse = (raw: string | null | undefined): Consent | null => { try { return raw ? JSON.parse(raw) : null; } catch { return null; } };

/**
 * No analytics or marketing scripts are installed yet, so nothing optional loads.
 * When added, gate them on the saved consent (analytics / marketing flags).
 */
export function CookieConsent() {
  const raw = useStored(KEY); // undefined until hydrated, null when no choice made
  const [prefsOpen, setPrefsOpen] = useState(false);
  const [showPrefs, setShowPrefs] = useState(false);
  const [analytics, setAnalytics] = useState(false);
  const [marketing, setMarketing] = useState(false);
  const dialogRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const open = () => {
      const c = parse(localStorage.getItem(KEY));
      setAnalytics(c?.analytics ?? false); setMarketing(c?.marketing ?? false);
      setShowPrefs(true); setPrefsOpen(true);
    };
    window.addEventListener(OPEN_COOKIE_PREFS, open);
    return () => window.removeEventListener(OPEN_COOKIE_PREFS, open);
  }, []);

  const visible = prefsOpen || raw === null;
  useEffect(() => { if (prefsOpen) dialogRef.current?.focus(); }, [prefsOpen]);

  const save = (a: boolean, m: boolean) => {
    setStored(KEY, JSON.stringify({ analytics: a, marketing: m, savedAt: new Date().toISOString() } satisfies Consent));
    setPrefsOpen(false); setShowPrefs(false);
  };

  if (!visible) return null;

  return (
    <div ref={dialogRef} tabIndex={-1} role="dialog" aria-modal="false" aria-labelledby="cookie-title"
      className="fixed inset-x-3 bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-[60] mx-auto max-w-2xl rounded-2xl border border-line bg-white p-5 shadow-panel lg:bottom-4">
      <h2 id="cookie-title" className="text-base font-bold text-navy-900">Your cookie choices</h2>
      <p className="mt-1 text-sm text-muted">
        We use necessary cookies to run the site. Optional analytics and marketing cookies stay off unless you allow them.{" "}
        <Link href="/legal/cookies" className="font-semibold text-royal-700 underline">Cookie Policy</Link>
      </p>

      {showPrefs && (
        <fieldset className="mt-4 space-y-3 text-sm">
          <legend className="sr-only">Cookie categories</legend>
          <label className="flex items-start gap-3"><input type="checkbox" checked disabled className="mt-1 size-4" />
            <span><b>Necessary</b> (always on). Sign-in, security and saving your preferences.</span></label>
          <label className="flex items-start gap-3"><input type="checkbox" checked={analytics} onChange={(e) => setAnalytics(e.target.checked)} className="mt-1 size-4" />
            <span><b>Analytics</b>. Help us understand how the site is used. Not currently in use.</span></label>
          <label className="flex items-start gap-3"><input type="checkbox" checked={marketing} onChange={(e) => setMarketing(e.target.checked)} className="mt-1 size-4" />
            <span><b>Marketing</b>. Personalised advertising. Not currently in use.</span></label>
        </fieldset>
      )}

      <div className="mt-4 grid gap-2 sm:grid-cols-3">
        <button className="btn btn-outline" onClick={() => save(false, false)}>Reject optional</button>
        {showPrefs
          ? <button className="btn btn-outline" onClick={() => save(analytics, marketing)}>Save choices</button>
          : <button className="btn btn-outline" onClick={() => setShowPrefs(true)}>Manage preferences</button>}
        <button className="btn btn-primary" onClick={() => save(true, true)}>Accept all</button>
      </div>
    </div>
  );
}

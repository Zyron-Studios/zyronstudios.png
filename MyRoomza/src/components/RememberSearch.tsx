"use client";

import Link from "next/link";
import { useEffect, useSyncExternalStore } from "react";
import { ArrowLeft } from "lucide-react";

const KEY = "myroomza:last-search";

/** Stores the current results URL so a listing page can offer "Back to results" with filters intact. */
export function RememberSearch() {
  useEffect(() => { sessionStorage.setItem(KEY, window.location.pathname + window.location.search); }, []);
  return null;
}

export function BackToResults() {
  const stored = useSyncExternalStore(() => () => {}, () => sessionStorage.getItem(KEY), () => null);
  const href = stored?.startsWith("/") ? stored : null;
  if (!href) return null;
  return <Link href={href} className="inline-flex items-center gap-1.5 text-sm font-semibold text-royal-700 hover:underline"><ArrowLeft size={16} aria-hidden /> Back to results</Link>;
}

"use client";

import { useSyncExternalStore } from "react";

const EVENT = "myroomza:storage";

function subscribe(cb: () => void) {
  window.addEventListener("storage", cb);
  window.addEventListener(EVENT, cb);
  return () => { window.removeEventListener("storage", cb); window.removeEventListener(EVENT, cb); };
}

/** Reads a localStorage key. Returns undefined during SSR/hydration, null when unset. */
export function useStored(key: string): string | null | undefined {
  return useSyncExternalStore(subscribe, () => localStorage.getItem(key), () => undefined);
}

export function setStored(key: string, value: string) {
  localStorage.setItem(key, value);
  window.dispatchEvent(new Event(EVENT));
}

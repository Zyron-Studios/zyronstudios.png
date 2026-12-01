"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { usePathname } from "next/navigation";

export interface ClientUser { id: string; name: string; email: string; role: "student" | "provider" | "admin"; avatarUrl?: string | null; profilePercent?: number; unread?: number }
interface Ctx {
  user: ClientUser | null; loaded: boolean; favourites: Set<string>;
  toggleFavourite: (id: string) => Promise<void>;
  notice: string;
}
const GUEST_KEY = "myroomza:guest-saves";
const readGuest = (): string[] => { try { const v = JSON.parse(localStorage.getItem(GUEST_KEY) ?? "[]"); return Array.isArray(v) ? v.filter((x) => typeof x === "string").slice(0, 200) : []; } catch { return []; } };
const writeGuest = (ids: string[]) => { try { localStorage.setItem(GUEST_KEY, JSON.stringify(ids)); } catch { /* storage unavailable */ } };

const SessionCtx = createContext<Ctx>({ user: null, loaded: false, favourites: new Set(), toggleFavourite: async () => {}, notice: "" });
export const useSession = () => useContext(SessionCtx);

/** Loads the signed-in user (if any) after hydration so public pages can stay cacheable. */
export function SessionProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [state, setState] = useState<{ user: ClientUser | null; favs: string[]; loaded: boolean }>({ user: null, favs: [], loaded: false });

  const [notice, setNotice] = useState("");
  const say = useCallback((m: string) => { setNotice(m); window.setTimeout(() => setNotice(""), 3500); }, []);

  useEffect(() => {
    let live = true;
    fetch("/api/me", { cache: "no-store" })
      .then((r) => r.json())
      .then(async (d) => {
        if (!live) return;
        let favs: string[] = d.favourites ?? [];
        const guest = readGuest();
        if (d.user) { // hearts tapped while signed out are moved into the account on sign-in
          for (const id of guest) {
            if (favs.includes(id)) continue;
            const r = await fetch("/api/favourites", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id }) }).catch(() => null);
            if (r?.ok) favs = [...favs, id];
          }
          if (guest.length) writeGuest([]);
        } else favs = guest;
        if (live) setState({ user: d.user, favs, loaded: true });
      })
      .catch(() => live && setState((s) => ({ ...s, loaded: true })));
    return () => { live = false; };
  }, [pathname]);

  const toggleFavourite = useCallback(async (id: string) => {
    if (!state.user) { // guests can still like: kept on this device, moved to the account after sign-in
      const had = state.favs.includes(id);
      const next = had ? state.favs.filter((x) => x !== id) : [...state.favs, id];
      writeGuest(next);
      setState((s) => ({ ...s, favs: next }));
      say(had ? "Removed from saved." : "Saved on this device. Sign in to keep it on your account.");
      return;
    }
    const had = state.favs.includes(id);
    setState((s) => ({ ...s, favs: had ? s.favs.filter((x) => x !== id) : [...s.favs, id] })); // optimistic
    const res = await fetch("/api/favourites", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id }) });
    if (!res.ok) { setState((s) => ({ ...s, favs: had ? [...s.favs, id] : s.favs.filter((x) => x !== id) })); say("Couldn't save that. Please try again."); }
    else say(had ? "Removed from saved." : "Saved to your account.");
  }, [state.user, state.favs, say]);

  const value = useMemo(() => ({ user: state.user, loaded: state.loaded, favourites: new Set(state.favs), toggleFavourite, notice }), [state, toggleFavourite, notice]);
  return (
    <SessionCtx.Provider value={value}>
      {children}
      <p role="status" aria-live="polite" className={`pointer-events-none fixed inset-x-4 bottom-24 z-[80] mx-auto w-fit max-w-sm rounded-full bg-navy-900 px-4 py-2.5 text-center text-sm font-semibold text-white shadow-lift transition-opacity duration-300 ${notice ? "opacity-100" : "opacity-0"}`}>{notice}</p>
    </SessionCtx.Provider>
  );
}

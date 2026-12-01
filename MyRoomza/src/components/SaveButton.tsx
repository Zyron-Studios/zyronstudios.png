"use client";

import { Heart } from "lucide-react";
import { useSession } from "./SessionProvider";

/** Saved residences sync to the signed-in account. Anonymous users are sent to sign in. */
export function SaveButton({ id, name, large = false }: { id: string; name: string; large?: boolean }) {
  const { favourites, toggleFavourite } = useSession();
  const saved = favourites.has(id);
  return (
    <button type="button" onClick={() => toggleFavourite(id)} aria-pressed={saved}
      aria-label={saved ? `Remove ${name} from saved` : `Save ${name}`}
      className={`relative z-10 flex items-center justify-center gap-2 rounded-full bg-white/95 text-navy-900 shadow-card transition hover:scale-105 hover:text-coral-600 ${large ? "h-11 border border-line px-4 text-sm font-semibold" : "size-10"}`}>
      <Heart size={20} aria-hidden className={saved ? "fill-coral-600 text-coral-600" : ""} />
      {large && (saved ? "Saved" : "Save")}
    </button>
  );
}

import "server-only";
import { get, run } from "./db";

/** Server-side completeness rules used before a listing can be submitted for review. */
export function listingProblems(id: string): string[] {
  const r = get<Record<string, unknown>>("SELECT * FROM residences WHERE id = ?", id);
  if (!r) return ["Listing not found."];
  const p: string[] = [];
  if (!r.name || r.name === "Untitled residence") p.push("Add the residence name (step 1).");
  if (String(r.description ?? "").length < 40) p.push("Add a description (step 1).");
  if (!r.city_slug || !r.suburb) p.push("Add the location (step 2).");
  if (!get("SELECT 1 FROM room_types WHERE residence_id = ?", id)) p.push("Add at least one room option with a price (step 3).");
  if (!r.contact_phone && !r.contact_whatsapp && !r.contact_email) p.push("Add a contact method (step 6).");
  return p;
}

/** Marks published listings past their listing period as expired. */
export function expireStale() {
  run("UPDATE residences SET status = 'expired' WHERE status = 'published' AND expires_at IS NOT NULL AND expires_at < strftime('%Y-%m-%dT%H:%M:%fZ','now')");
}

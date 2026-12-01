"use server";

import fs from "node:fs";
import path from "node:path";
import { redirect } from "next/navigation";
import { all, get, run, now, UPLOAD_DIR } from "@/server/db";
import { audit, requireAdmin } from "@/server/auth";
import { inSouthAfrica } from "@/lib/geo";
import { numIn, slugify, str } from "@/server/validate";
import { sendEmail } from "@/server/email";

/* Every action re-checks the admin role on the server. Hiding links in the UI is not relied on for security. */
const LISTING_DAYS = 180;

function listing(id: string) {
  const r = get<{ id: string; name: string; status: string; provider_user_id: string | null }>("SELECT id, name, status, provider_user_id FROM residences WHERE id = ?", id);
  if (!r) redirect("/admin/listings");
  return r;
}
async function notifyProvider(userId: string | null, subject: string, body: string) {
  const u = userId ? get<{ email: string }>("SELECT email FROM users WHERE id = ?", userId) : undefined;
  if (u) await sendEmail(u.email, subject, body);
}

export async function moderateListingAction(fd: FormData): Promise<void> {
  const admin = await requireAdmin();
  const id = str(fd, "listingId", 60), decision = str(fd, "decision", 20), note = str(fd, "note", 1000);
  const r = listing(id);
  const stamp = now();
  if (decision === "approve") {
    run("UPDATE residences SET status = 'published', review_note = NULL, published_at = ?, expires_at = ?, updated_at = ? WHERE id = ?", stamp, new Date(Date.now() + LISTING_DAYS * 864e5).toISOString(), stamp, id);
    await notifyProvider(r.provider_user_id, `Your listing "${r.name}" is live`, `Your listing "${r.name}" has been approved and is now visible on MyRoomza.`);
  } else if (decision === "reject" || decision === "changes") {
    if (note.length < 5) redirect(`/admin/listings/${id}?error=note`);
    run("UPDATE residences SET status = ?, review_note = ?, updated_at = ? WHERE id = ?", decision === "reject" ? "rejected" : "draft", note, stamp, id);
    await notifyProvider(r.provider_user_id, `Update on your listing "${r.name}"`, `${decision === "reject" ? "Your listing was not approved" : "Changes are needed before your listing can go live"}.\n\nReviewer note: ${note}\n\nSign in to your provider dashboard to edit and resubmit.`);
  } else if (decision === "pause") run("UPDATE residences SET status = 'paused', review_note = ?, updated_at = ? WHERE id = ?", note || r.status, stamp, id);
  else if (decision === "unpublish") run("UPDATE residences SET status = 'draft', review_note = ?, updated_at = ? WHERE id = ?", note || "Unpublished by an administrator.", stamp, id);
  else return;
  audit(admin, `listing.${decision}`, "residence", id, note || undefined);
  redirect("/admin/listings?done=1");
}

export async function toggleFeaturedAction(fd: FormData): Promise<void> {
  const admin = await requireAdmin();
  const id = str(fd, "listingId", 60);
  const r = listing(id);
  run("UPDATE residences SET featured = 1 - featured WHERE id = ?", id);
  audit(admin, "listing.featured_toggled", "residence", id, r.name);
  redirect(`/admin/listings/${id}`);
}

export async function removeListingAction(fd: FormData): Promise<void> {
  const admin = await requireAdmin();
  const id = str(fd, "listingId", 60);
  const r = listing(id);
  if (str(fd, "confirm", 10) !== "DELETE") redirect(`/admin/listings/${id}?error=confirm`);
  for (const img of all<{ file: string }>("SELECT file FROM residence_images WHERE residence_id = ?", id)) fs.rmSync(path.join(UPLOAD_DIR, img.file), { force: true });
  run("DELETE FROM residences WHERE id = ?", id);
  audit(admin, "listing.removed", "residence", id, r.name);
  redirect("/admin/listings?done=1");
}

export async function setUserDisabledAction(fd: FormData): Promise<void> {
  const admin = await requireAdmin();
  const id = str(fd, "userId", 60), disable = str(fd, "disable", 3) === "1";
  if (id === admin.id) redirect("/admin/users?error=self");
  const u = get<{ email: string }>("SELECT email FROM users WHERE id = ?", id);
  if (!u) redirect("/admin/users");
  run("UPDATE users SET disabled_at = ?, updated_at = ? WHERE id = ?", disable ? now() : null, now(), id);
  if (disable) run("DELETE FROM sessions WHERE user_id = ?", id);
  audit(admin, disable ? "user.suspended" : "user.reinstated", "user", id, u!.email);
  redirect("/admin/users");
}

/** Processes a deletion (POPIA) request: removes the account, sessions, favourites and the provider's listings. */
export async function deleteUserAction(fd: FormData): Promise<void> {
  const admin = await requireAdmin();
  const id = str(fd, "userId", 60);
  if (id === admin.id) redirect("/admin/users?error=self");
  const u = get<{ email: string; role: string }>("SELECT email, role FROM users WHERE id = ?", id);
  if (!u || u.role === "admin") redirect("/admin/users?error=admin");
  for (const img of all<{ file: string }>("SELECT i.file FROM residence_images i JOIN residences r ON r.id = i.residence_id WHERE r.provider_user_id = ?", id)) fs.rmSync(path.join(UPLOAD_DIR, img.file), { force: true });
  run("DELETE FROM residences WHERE provider_user_id = ?", id);
  run("DELETE FROM users WHERE id = ?", id);
  audit(admin, "user.deleted", "user", id, u!.email);
  redirect("/admin/users");
}

export async function updateReportAction(fd: FormData): Promise<void> {
  const admin = await requireAdmin();
  const id = str(fd, "reportId", 60), status = str(fd, "status", 20), note = str(fd, "note", 1000);
  if (!["open", "investigating", "resolved", "dismissed"].includes(status)) redirect("/admin/reports");
  run("UPDATE reports SET status = ?, resolution_note = ?, updated_at = ? WHERE id = ?", status, note || null, now(), id);
  audit(admin, `report.${status}`, "report", id, note || undefined);
  redirect("/admin/reports");
}

/* ---- reference data management ---- */
export async function addCityAction(fd: FormData): Promise<void> {
  const admin = await requireAdmin();
  const name = str(fd, "name", 80), province = str(fd, "province", 40);
  if (name.length < 2 || !get("SELECT 1 FROM provinces WHERE slug = ?", province)) redirect("/admin/locations?error=city");
  const slug = slugify(name);
  if (get("SELECT 1 FROM cities WHERE slug = ?", slug)) redirect("/admin/locations?error=exists");
  run("INSERT INTO cities (slug, name, province_slug, featured) VALUES (?, ?, ?, 0)", slug, name, province);
  audit(admin, "city.added", "city", slug, name);
  redirect("/admin/locations?done=city");
}
export async function toggleCityAction(fd: FormData): Promise<void> {
  const admin = await requireAdmin();
  const slug = str(fd, "slug", 80), field = str(fd, "field", 10);
  if (field !== "featured" && field !== "active") redirect("/admin/locations");
  run(`UPDATE cities SET ${field === "featured" ? "featured" : "active"} = 1 - ${field === "featured" ? "featured" : "active"} WHERE slug = ?`, slug);
  audit(admin, `city.${field}_toggled`, "city", slug);
  redirect("/admin/locations");
}
export async function addInstitutionAction(fd: FormData): Promise<void> {
  const admin = await requireAdmin();
  const name = str(fd, "name", 120), province = str(fd, "province", 40), type = str(fd, "type", 40), website = str(fd, "website", 200);
  if (name.length < 3 || !get("SELECT 1 FROM provinces WHERE slug = ?", province)) redirect("/admin/locations?error=inst");
  const slug = slugify(name);
  if (get("SELECT 1 FROM institutions WHERE slug = ?", slug)) redirect("/admin/locations?error=exists");
  run("INSERT INTO institutions (slug, name, short_name, type, province_slug, website, active) VALUES (?, ?, ?, ?, ?, ?, 1)", slug, name, str(fd, "shortName", 20) || null, type || "other", province, /^https?:\/\//.test(website) ? website : null);
  audit(admin, "institution.added", "institution", slug, name);
  redirect("/admin/locations?done=inst");
}
export async function addCampusAction(fd: FormData): Promise<void> {
  const admin = await requireAdmin();
  const inst = str(fd, "institution", 120), name = str(fd, "name", 120), city = str(fd, "city", 80);
  const lat = numIn(str(fd, "lat", 20), -90, 90), lng = numIn(str(fd, "lng", 20), -180, 180);
  if (!get("SELECT 1 FROM institutions WHERE slug = ?", inst) || !get("SELECT 1 FROM cities WHERE slug = ?", city) || name.length < 2 || lat == null || lng == null || !inSouthAfrica(lat, lng)) redirect("/admin/locations?error=campus");
  run("INSERT OR IGNORE INTO campuses (institution_slug, name, city_slug, lat, lng, coordinates_verified) VALUES (?, ?, ?, ?, ?, ?)", inst, name, city, lat!, lng!, fd.get("verified") ? 1 : 0);
  audit(admin, "campus.added", "institution", inst, name);
  redirect("/admin/locations?done=campus");
}
export async function toggleInstitutionAction(fd: FormData): Promise<void> {
  const admin = await requireAdmin();
  const slug = str(fd, "slug", 120);
  run("UPDATE institutions SET active = 1 - active WHERE slug = ?", slug);
  audit(admin, "institution.active_toggled", "institution", slug);
  redirect("/admin/locations");
}

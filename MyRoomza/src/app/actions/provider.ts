"use server";

import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { redirect } from "next/navigation";
import { all, get, run, tx, uid, now, UPLOAD_DIR } from "@/server/db";
import { audit, requireProvider, type SessionUser } from "@/server/auth";
import { intIn, isEmail, isHttpUrl, normalisePhone, numIn, optStr, str, type ActionState } from "@/server/validate";
import { inSouthAfrica } from "@/lib/geo";
import { listingProblems } from "@/server/listings";
import { AMENITY_KEYS, PROVIDER_TYPES, ROOM_TYPES } from "@/lib/types";

const LISTING_DAYS = 180;

interface Owned { id: string; status: string; provider_user_id: string | null; name: string; slug: string }
/** Loads a listing and enforces ownership server-side. Admins may act on any listing. */
function owned(u: SessionUser, id: string): Owned {
  const r = get<Owned>("SELECT id, status, provider_user_id, name, slug FROM residences WHERE id = ?", id);
  if (!r || (u.role !== "admin" && r.provider_user_id !== u.id)) redirect("/forbidden");
  return r;
}

/* ---------------- onboarding ---------------- */
export async function onboardingAction(_: ActionState, fd: FormData): Promise<ActionState> {
  const u = await requireProvider();
  const businessName = str(fd, "businessName", 120), person = str(fd, "contactPerson", 100), phone = normalisePhone(str(fd, "phone", 30));
  const ptype = PROVIDER_TYPES.find(([k]) => k === str(fd, "providerType", 40));
  const fe: Record<string, string> = {};
  if (businessName.length < 2) fe.businessName = "Enter your business or trading name.";
  if (person.length < 2) fe.contactPerson = "Enter a contact person.";
  if (!phone) fe.phone = "Enter a valid phone number.";
  if (!ptype) fe.providerType = "Choose a provider type.";
  if (!fd.get("terms")) fe.terms = "You must accept the provider terms and listing rules.";
  if (Object.keys(fe).length) return { fieldErrors: fe };
  run(`INSERT INTO provider_profiles (user_id, business_name, contact_person, phone, provider_type, terms_accepted_at, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(user_id) DO UPDATE SET business_name = excluded.business_name, contact_person = excluded.contact_person, phone = excluded.phone, provider_type = excluded.provider_type`,
    u.id, businessName, person, phone!, ptype![0], now(), now());
  redirect("/provider");
}

/* ---------------- listing lifecycle ---------------- */
export async function createDraftAction(): Promise<void> {
  const u = await requireProvider();
  const profile = get<{ provider_type: string }>("SELECT provider_type FROM provider_profiles WHERE user_id = ?", u.id);
  if (!profile) redirect("/provider/onboarding");
  const id = uid(), stamp = now();
  run("INSERT INTO residences (id, slug, provider_user_id, name, provider_type, status, created_at, updated_at) VALUES (?, ?, ?, 'Untitled residence', ?, 'draft', ?, ?)",
    id, `residence-${crypto.randomBytes(5).toString("hex")}`, u.id, profile.provider_type, stamp, stamp);
  audit(u, "listing.draft_created", "residence", id);
  redirect(`/provider/listings/${id}/edit?step=1`);
}

/** Any edit to a live or paused listing sends it back to review so approved content can't be silently changed. */
function afterEdit(id: string, status: string) {
  if (status === "published" || status === "paused") {
    run("UPDATE residences SET status = 'pending', review_note = 'Edited after approval; resubmitted for review.', updated_at = ? WHERE id = ?", now(), id);
  } else run("UPDATE residences SET updated_at = ? WHERE id = ?", now(), id);
}

export async function saveStepAction(_: ActionState, fd: FormData): Promise<ActionState> {
  const u = await requireProvider();
  const id = str(fd, "listingId", 60), step = Number(str(fd, "step", 2));
  const r = owned(u, id);
  const fe: Record<string, string> = {};

  if (step === 1) {
    const name = str(fd, "name", 100), description = str(fd, "description", 4000), summary = str(fd, "summary", 200);
    const ptype = PROVIDER_TYPES.find(([k]) => k === str(fd, "providerType", 40));
    if (name.length < 3) fe.name = "Enter the residence name (at least 3 characters).";
    if (description.length < 40) fe.description = "Describe the residence in at least 40 characters.";
    if (Object.keys(fe).length) return { fieldErrors: fe };
    run("UPDATE residences SET name = ?, description = ?, summary = ?, accommodation_type = ?, provider_type = ? WHERE id = ?", name, description, summary || description.slice(0, 160), optStr(fd, "accommodationType", 60), ptype?.[0] ?? null, id);
  } else if (step === 2) {
    const prov = str(fd, "province", 40), city = str(fd, "city", 60), suburb = str(fd, "suburb", 80);
    if (!get("SELECT 1 FROM provinces WHERE slug = ?", prov)) fe.province = "Choose a province.";
    if (!get("SELECT 1 FROM cities WHERE slug = ? AND province_slug = ?", city, prov)) fe.city = "Choose a city in that province.";
    if (suburb.length < 2) fe.suburb = "Enter the suburb.";
    const latS = str(fd, "lat", 20), lngS = str(fd, "lng", 20);
    let lat: number | null = null, lng: number | null = null;
    if (latS || lngS) {
      lat = numIn(latS, -90, 90); lng = numIn(lngS, -180, 180);
      if (lat == null || lng == null) fe.lat = "Enter valid latitude and longitude, or leave both blank.";
      else if (!inSouthAfrica(lat, lng)) fe.lat = "These coordinates are outside South Africa.";
    }
    if (Object.keys(fe).length) return { fieldErrors: fe };
    const precision = str(fd, "precision", 12) === "exact" ? "exact" : "approximate";
    const insts = fd.getAll("institutions").map(String).filter((s) => get("SELECT 1 FROM institutions WHERE slug = ?", s)).slice(0, 8);
    tx(() => {
      run("UPDATE residences SET province_slug = ?, city_slug = ?, suburb = ?, general_area = ?, lat = ?, lng = ?, location_precision = ? WHERE id = ?", prov, city, suburb, optStr(fd, "generalArea", 120) ?? `${suburb} area`, lat, lng, precision, id);
      run("DELETE FROM residence_institutions WHERE residence_id = ?", id);
      insts.forEach((s) => run("INSERT INTO residence_institutions (residence_id, institution_slug) VALUES (?, ?)", id, s));
    });
  } else if (step === 3) {
    const rooms: { type: string; label: string; price: number; occ: number | null }[] = [];
    for (let i = 0; i < 5; i++) {
      const type = str(fd, `roomType${i}`, 20), priceS = str(fd, `price${i}`, 10), label = str(fd, `label${i}`, 80);
      if (!type && !priceS && !label) continue;
      const t = ROOM_TYPES.find(([k]) => k === type), price = intIn(priceS, 100, 100000);
      if (!t) fe[`roomType${i}`] = "Choose a room type.";
      if (price == null) fe[`price${i}`] = "Enter a monthly price in rand (R100 to R100,000).";
      if (t && price != null) rooms.push({ type: t[0], label: label || t[1], price, occ: intIn(str(fd, `occ${i}`, 3), 1, 12) });
    }
    if (!rooms.length && !Object.keys(fe).length) fe.roomType0 = "Add at least one room option.";
    const depS = str(fd, "deposit", 10), deposit = depS ? intIn(depS, 0, 200000) : null;
    if (depS && deposit == null) fe.deposit = "Enter the deposit as a whole number of rand.";
    const avail = str(fd, "availableFrom", 10);
    if (avail && (!/^\d{4}-\d{2}-\d{2}$/.test(avail) || Number.isNaN(Date.parse(avail)))) fe.availableFrom = "Enter a valid date.";
    if (Object.keys(fe).length) return { fieldErrors: fe };
    const util = str(fd, "utilities", 5);
    tx(() => {
      run("DELETE FROM room_types WHERE residence_id = ?", id);
      rooms.forEach((x) => run("INSERT INTO room_types (residence_id, type, label, price_zar, billing_period, occupancy) VALUES (?, ?, ?, ?, 'month', ?)", id, x.type, x.label, x.price, x.occ));
      run("UPDATE residences SET deposit_zar = ?, other_costs = ?, inclusions = ?, utilities_included = ?, available_from = ? WHERE id = ?", deposit, optStr(fd, "otherCosts", 500), optStr(fd, "inclusions", 500), util === "yes" ? 1 : util === "no" ? 0 : null, avail || null, id);
    });
  } else if (step === 4) {
    const am: Record<string, boolean> = {};
    for (const [k] of AMENITY_KEYS) { const v = str(fd, k, 5); if (v === "yes") am[k] = true; else if (v === "no") am[k] = false; }
    const bath = str(fd, "bathroom", 10);
    run("UPDATE residences SET amenities = ?, bathroom = ? WHERE id = ?", JSON.stringify(am), bath === "private" || bath === "shared" ? bath : null, id);
  } else if (step === 6) {
    const phone = str(fd, "phone", 30), wa = str(fd, "whatsapp", 30), email = str(fd, "email", 254).toLowerCase(), web = str(fd, "website", 200);
    const p = phone ? normalisePhone(phone) : null, w = wa ? normalisePhone(wa) : null;
    if (phone && !p) fe.phone = "Enter a valid phone number.";
    if (wa && !w) fe.whatsapp = "Enter a valid WhatsApp number (with country code if possible).";
    if (email && !isEmail(email)) fe.email = "Enter a valid email address.";
    if (web && !isHttpUrl(web)) fe.website = "Enter a full web address starting with https://";
    if (!p && !w && !email && !fe.phone && !fe.whatsapp && !fe.email) fe.phone = "Add at least one way for students to reach you (phone, WhatsApp or email).";
    if (Object.keys(fe).length) return { fieldErrors: fe };
    run("UPDATE residences SET contact_phone = ?, contact_whatsapp = ?, contact_email = ?, contact_website = ?, rules = ?, requirements = ? WHERE id = ?", p, w, email || null, web || null, optStr(fd, "rules", 2000), optStr(fd, "requirements", 2000), id);
  } else return { error: "Unknown step." };

  afterEdit(id, r.status);
  audit(u, "listing.step_saved", "residence", id, `step ${step}`);
  redirect(`/provider/listings/${id}/edit?step=${Math.min(step + 1, 7)}&saved=1`);
}

export async function submitListingAction(_: ActionState, fd: FormData): Promise<ActionState> {
  const u = await requireProvider();
  const id = str(fd, "listingId", 60);
  const r = owned(u, id);
  if (r.status === "pending") return { error: "This listing is already waiting for review." };
  const problems = listingProblems(id);
  if (problems.length) return { error: `Before submitting: ${problems.join(" ")}` };
  if (!fd.get("accurate")) return { fieldErrors: { accurate: "Please confirm the information is accurate." } };
  if (!fd.get("terms")) return { fieldErrors: { terms: "You must accept the provider agreement and listing rules." } };
  run("UPDATE residences SET status = 'pending', review_note = NULL, updated_at = ? WHERE id = ?", now(), id);
  audit(u, "listing.submitted", "residence", id);
  redirect("/provider?submitted=1");
}

export async function setListingStatusAction(fd: FormData): Promise<void> {
  const u = await requireProvider();
  const id = str(fd, "listingId", 60), to = str(fd, "to", 12);
  const r = owned(u, id);
  if (to === "paused" && r.status === "published") run("UPDATE residences SET status = 'paused', updated_at = ? WHERE id = ?", now(), id);
  else if (to === "published" && r.status === "paused") run("UPDATE residences SET status = 'published', updated_at = ? WHERE id = ?", now(), id);
  else if (to === "renew" && r.status === "expired") run("UPDATE residences SET status = 'published', expires_at = ?, updated_at = ? WHERE id = ?", new Date(Date.now() + LISTING_DAYS * 864e5).toISOString(), now(), id);
  else return;
  audit(u, `listing.${to}`, "residence", id);
  redirect("/provider");
}

export async function deleteListingAction(fd: FormData): Promise<void> {
  const u = await requireProvider();
  const id = str(fd, "listingId", 60);
  const r = owned(u, id);
  if (!["draft", "rejected"].includes(r.status)) redirect("/provider");
  for (const img of all<{ file: string }>("SELECT file FROM residence_images WHERE residence_id = ?", id)) fs.rmSync(path.join(UPLOAD_DIR, img.file), { force: true });
  run("DELETE FROM residences WHERE id = ?", id);
  audit(u, "listing.deleted", "residence", id);
  redirect("/provider");
}

/** Quick availability update that does not trigger re-review. */
export async function updateAvailabilityAction(fd: FormData): Promise<void> {
  const u = await requireProvider();
  const id = str(fd, "listingId", 60), d = str(fd, "availableFrom", 10);
  owned(u, id);
  if (d && (!/^\d{4}-\d{2}-\d{2}$/.test(d) || Number.isNaN(Date.parse(d)))) redirect("/provider?error=date");
  run("UPDATE residences SET available_from = ?, updated_at = ? WHERE id = ?", d || null, now(), id);
  redirect("/provider?availability=updated");
}

/* ---------------- photos ---------------- */
export async function deleteImageAction(fd: FormData): Promise<void> {
  const u = await requireProvider();
  const listingId = str(fd, "listingId", 60), imageId = str(fd, "imageId", 60);
  const r = owned(u, listingId);
  const img = get<{ file: string }>("SELECT file FROM residence_images WHERE id = ? AND residence_id = ?", imageId, listingId);
  if (img) {
    fs.rmSync(path.join(UPLOAD_DIR, img.file), { force: true });
    run("DELETE FROM residence_images WHERE id = ?", imageId);
    afterEdit(listingId, r.status);
  }
  redirect(`/provider/listings/${listingId}/edit?step=5`);
}

export async function moveImageAction(fd: FormData): Promise<void> {
  const u = await requireProvider();
  const listingId = str(fd, "listingId", 60), imageId = str(fd, "imageId", 60), dir = str(fd, "dir", 4) === "up" ? -1 : 1;
  const r = owned(u, listingId);
  const imgs = all<{ id: string }>("SELECT id FROM residence_images WHERE residence_id = ? ORDER BY position, created_at", listingId).map((x) => x.id);
  const i = imgs.indexOf(imageId), j = i + dir;
  if (i >= 0 && j >= 0 && j < imgs.length) {
    [imgs[i], imgs[j]] = [imgs[j], imgs[i]];
    tx(() => imgs.forEach((x, pos) => run("UPDATE residence_images SET position = ? WHERE id = ?", pos, x)));
    afterEdit(listingId, r.status);
  }
  redirect(`/provider/listings/${listingId}/edit?step=5`);
}

export async function updateAltAction(fd: FormData): Promise<void> {
  const u = await requireProvider();
  const listingId = str(fd, "listingId", 60), imageId = str(fd, "imageId", 60), alt = str(fd, "alt", 160);
  const r = owned(u, listingId);
  if (alt.length >= 3) { run("UPDATE residence_images SET alt = ? WHERE id = ? AND residence_id = ?", alt, imageId, listingId); afterEdit(listingId, r.status); }
  redirect(`/provider/listings/${listingId}/edit?step=5`);
}

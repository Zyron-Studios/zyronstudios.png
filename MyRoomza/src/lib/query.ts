import "server-only";
import { AMENITY_KEYS, PROVIDER_TYPES, ROOM_TYPES, type AmenityKey } from "@/lib/types";
import { FUNDING_FILTERS, GENDER_POLICY, SA_ROOM_KINDS, type FundingFilter } from "@/lib/sa";
import { cityName, getCity, getInstitution, getProvince, type ResidenceQuery } from "@/lib/repo";

export type SP = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v)?.trim() || undefined;
const num = (v: string | undefined, max = 1_000_000) => { const n = Number(v); return v && Number.isFinite(n) && n >= 0 && n <= max ? n : undefined; };
const SORTS = ["recommended", "price-asc", "price-desc", "recent", "closest", "relevance"] as const;

export interface ParsedQuery {
  query: ResidenceQuery;
  /** Current raw values for form controls. */
  values: Record<string, string>;
  chips: { key: string; label: string }[];
  error: string | null;
  page: number;
}

/** Validates every filter against real data (known provinces/cities/institutions, allowed enums). Unknown values are dropped. */
export function parseQuery(sp: SP): ParsedQuery {
  const q: ResidenceQuery = {};
  const values: Record<string, string> = {};
  const chips: { key: string; label: string }[] = [];
  const add = (key: string, value: string, label: string) => { values[key] = value; chips.push({ key, label }); };

  const text = one(sp.q)?.slice(0, 80);
  if (text) { q.q = text; add("q", text, `"${text}"`); }
  const province = one(sp.province);
  if (province && getProvince(province)) { q.province = province; add("province", province, getProvince(province)!.name); }
  const city = one(sp.city);
  if (city && getCity(city)) { q.city = city; add("city", city, cityName(city)); }
  const inst = one(sp.institution);
  if (inst && getInstitution(inst)) { q.institution = inst; add("institution", inst, getInstitution(inst)!.shortName ?? getInstitution(inst)!.name); }
  const dist = num(one(sp.maxDistanceKm), 200);
  if (dist != null && q.institution) { q.maxDistanceKm = dist; add("maxDistanceKm", String(dist), `Within ${dist} km (straight-line)`); }
  const min = num(one(sp.minPrice)), max = num(one(sp.maxPrice));
  if (min != null) { q.minPrice = min; add("minPrice", String(min), `Min R${min.toLocaleString("en-ZA")}`); }
  if (max != null) { q.maxPrice = max; add("maxPrice", String(max), `Max R${max.toLocaleString("en-ZA")}`); }
  const rt = one(sp.roomType);
  const rtMatch = ROOM_TYPES.find(([k]) => k === rt);
  if (rtMatch) { q.roomType = rtMatch[0]; add("roomType", rtMatch[0], rtMatch[1]); }
  const bath = one(sp.bathroom);
  if (bath === "private" || bath === "shared") { q.bathroom = bath; add("bathroom", bath, `${bath === "private" ? "Private" : "Shared"} bathroom`); }
  const pt = PROVIDER_TYPES.find(([k]) => k === one(sp.providerType));
  if (pt) { q.providerType = pt[0]; add("providerType", pt[0], pt[1]); }
  const by = one(sp.availableBy);
  if (by && /^\d{4}-\d{2}-\d{2}$/.test(by) && !Number.isNaN(Date.parse(by))) { q.availableBy = by; add("availableBy", by, `Available by ${by}`); }
  if (one(sp.utilities) === "1") { q.utilities = true; add("utilities", "1", "Utilities included"); }
  const ams: AmenityKey[] = [];
  for (const [k, label] of AMENITY_KEYS) if (one(sp[k]) === "1") { ams.push(k); add(k, "1", label); }
  if (ams.length) q.amenities = ams;

  // South African filters (funding track, campus, top-up, Wi-Fi, backup power, walking time, SA room type, gender policy).
  const fund = FUNDING_FILTERS.find(([k]) => k === one(sp.funding));
  if (fund) { q.funding = fund[0] as FundingFilter; add("funding", fund[0], fund[1]); }
  const campus = one(sp.campus)?.slice(0, 120);
  if (campus && q.institution && getInstitution(q.institution)?.campuses.some((c) => c.name === campus)) { q.campus = campus; add("campus", campus, campus); }
  const topUp = num(one(sp.maxTopUp), 20000);
  if (topUp != null) { q.maxTopUp = topUp; add("maxTopUp", String(topUp), `Top-up up to R${topUp.toLocaleString("en-ZA")}`); }
  if (one(sp.wifiIncluded) === "1") { q.wifiIncluded = true; add("wifiIncluded", "1", "Wi-Fi included"); }
  if (one(sp.backupPower) === "1") { q.backupPower = true; add("backupPower", "1", "Backup power"); }
  const walk = num(one(sp.maxWalkMinutes), 240);
  if (walk != null && walk > 0) { q.maxWalkMinutes = walk; add("maxWalkMinutes", String(walk), `Within ${walk} min walk`); }
  const sar = SA_ROOM_KINDS.find((k) => k === one(sp.saRoom));
  if (sar) { q.saRoom = sar; add("saRoom", sar, sar); }
  const gp = GENDER_POLICY.find((k) => k === one(sp.gender));
  if (gp) { q.gender = gp; add("gender", gp, gp); }

  const sort = SORTS.find((s) => s === one(sp.sort));
  if (sort && !((sort === "closest" && !q.institution) || (sort === "relevance" && !q.q))) q.sort = sort;
  if (sort) values.sort = q.sort ?? "recommended";

  const error = min != null && max != null && min > max ? "Minimum rent cannot be higher than maximum rent." : null;
  const page = Math.max(1, Math.min(500, Math.floor(Number(one(sp.page)) || 1)));
  return { query: q, values, chips, error, page };
}

export function withParam(path: string, values: Record<string, string>, drop?: string, extra: Record<string, string> = {}) {
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries({ ...values, ...extra })) if (k !== drop && v) p.set(k, v);
  const s = p.toString();
  return s ? `${path}?${s}` : path;
}

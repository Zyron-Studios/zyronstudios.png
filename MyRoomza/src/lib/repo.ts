import "server-only";
import { all, get } from "@/server/db";
import { haversineKm } from "@/lib/geo";
import type { AmenityKey, City, Institution, InstitutionType, Province, ProvinceSlug, Residence, RoomOption, RoomType, Tri } from "@/lib/types";
import { AMENITY_KEYS } from "@/lib/types";
import { hasBackup, hasWifi, matchesFunding, type FundingFilter, type SaInfo } from "@/lib/sa";
import { residenceRating, type RatingSummary } from "@/server/social";

/**
 * Data access layer. UI code goes through these functions only. Queries are parameterised.
 * Public visibility rule: status = 'published' AND not past expires_at.
 */

type R = Record<string, unknown>;
const PUBLIC_SQL = "r.status = 'published' AND (r.expires_at IS NULL OR r.expires_at > strftime('%Y-%m-%dT%H:%M:%fZ','now'))";

/* ---------- reference data ---------- */
export function getProvinces(): Province[] {
  return all<Province>("SELECT slug, name FROM provinces ORDER BY name");
}
export function getCities(opts: { province?: string; featuredOnly?: boolean } = {}): City[] {
  return all<R>("SELECT slug, name, province_slug, featured FROM cities WHERE active = 1 ORDER BY name")
    .map((c) => ({ slug: c.slug as string, name: c.name as string, province: c.province_slug as ProvinceSlug, featured: !!c.featured }))
    .filter((c) => (!opts.province || c.province === opts.province) && (!opts.featuredOnly || c.featured));
}
export const getCity = (slug: string) => getCities().find((c) => c.slug === slug);
export const getProvince = (slug: string) => getProvinces().find((p) => p.slug === slug);

const DEMO_EXT = ["ext-2", "ext-3", "ext-4", "ext-8", "ext-9"];
const DEMO_INT = ["int-1", "int-2", "int-4", "int-5", "int-6", "int-7", "int-8", "int-9"];

export function getInstitutions(opts: { province?: string; includeInactive?: boolean } = {}): Institution[] {
  const rows = all<R>("SELECT * FROM institutions ORDER BY name").filter((i) => opts.includeInactive || i.active);
  const campuses = all<R>("SELECT * FROM campuses WHERE active = 1 ORDER BY name");
  return rows
    .filter((i) => !opts.province || i.province_slug === opts.province)
    .map((i) => ({
      slug: i.slug as string, name: i.name as string, shortName: (i.short_name as string) ?? undefined,
      type: i.type as InstitutionType, province: i.province_slug as ProvinceSlug,
      website: (i.website as string) ?? undefined, active: !!i.active,
      campuses: campuses.filter((c) => c.institution_slug === i.slug).map((c) => ({
        name: c.name as string, city: c.city_slug as string, lat: c.lat as number, lng: c.lng as number,
        coordinatesVerified: !!c.coordinates_verified,
      })),
    }));
}
export const getInstitution = (slug: string) => getInstitutions({ includeInactive: true }).find((i) => i.slug === slug);

export const cityName = (slug: string | null) => (slug ? getCity(slug)?.name ?? slug : "");
export const provinceName = (slug: string | null) => (slug ? getProvince(slug)?.name ?? slug : "");

/* ---------- residences ---------- */
const jsonArr = (v: unknown): string[] => { try { const a = JSON.parse(String(v ?? "[]")); return Array.isArray(a) ? a.map(String) : []; } catch { return []; } };
export function toSaInfo(x: R): SaInfo {
  return {
    campus: (x.campus as string) ?? null, nsfasAccredited: !!x.nsfas_accredited, nsfasNumber: (x.nsfas_number as string) ?? null,
    nsfasGrade: (x.nsfas_grade as SaInfo["nsfasGrade"]) ?? null, fundingTypes: jsonArr(x.funding_types), nsfasTopUp: (x.nsfas_topup as number) ?? null,
    depositNote: (x.deposit_note as string) ?? null, wifi: (x.wifi as string) ?? null, electricity: (x.electricity as string) ?? null,
    water: (x.water as string) ?? null, backupPower: (x.backup_power as string) ?? null, security: jsonArr(x.security),
    transitMode: (x.transit_mode as string) ?? null, walkingMinutes: (x.walking_minutes as number) ?? null, distanceKm: (x.distance_km as number) ?? null,
    shuttleStopM: (x.shuttle_stop_m as number) ?? null, genderPolicy: (x.gender_policy as string) ?? null, roomKinds: jsonArr(x.room_kinds), isDemo: !!x.is_demo,
  };
}

function hydrate(rows: R[]): Residence[] {
  if (!rows.length) return [];
  const ids = rows.map((r) => r.id as string);
  const ph = ids.map(() => "?").join(",");
  const rooms = all<R>(`SELECT * FROM room_types WHERE residence_id IN (${ph}) ORDER BY price_zar`, ...ids);
  const imgs = all<R>(`SELECT * FROM residence_images WHERE residence_id IN (${ph}) ORDER BY position, created_at`, ...ids);
  const links = all<R>(`SELECT * FROM residence_institutions WHERE residence_id IN (${ph})`, ...ids);
  const saRows = all<R>(`SELECT * FROM residence_sa WHERE residence_id IN (${ph})`, ...ids);
  return rows.map((r) => {
    const stored = JSON.parse((r.amenities as string) || "{}") as Partial<Record<AmenityKey, boolean>>;
    const amenities = Object.fromEntries(AMENITY_KEYS.map(([k]) => [k, (typeof stored[k] === "boolean" ? stored[k] : null) as Tri])) as Record<AmenityKey, Tri>;
    return {
      id: r.id as string, slug: r.slug as string, name: r.name as string,
      summary: r.summary as string, description: r.description as string,
      accommodationType: (r.accommodation_type as string) ?? null, providerType: (r.provider_type as string) ?? null,
      status: r.status as Residence["status"], isDemo: !!r.is_demo, featured: !!r.featured,
      providerUserId: (r.provider_user_id as string) ?? null,
      provinceSlug: (r.province_slug as string) ?? null, citySlug: (r.city_slug as string) ?? null,
      suburb: (r.suburb as string) ?? null, generalArea: (r.general_area as string) ?? null,
      lat: (r.lat as number) ?? null, lng: (r.lng as number) ?? null,
      locationPrecision: r.location_precision as Residence["locationPrecision"],
      nearbyInstitutionSlugs: links.filter((l) => l.residence_id === r.id).map((l) => l.institution_slug as string),
      rooms: rooms.filter((x) => x.residence_id === r.id).map((x): RoomOption => ({
        id: x.id as number, type: x.type as RoomType, label: x.label as string, priceFrom: x.price_zar as number,
        billingPeriod: "month", occupancy: (x.occupancy as number) ?? null,
      })),
      amenities, bathroom: (r.bathroom as Residence["bathroom"]) ?? null,
      utilitiesIncluded: r.utilities_included == null ? null : !!r.utilities_included,
      depositZar: (r.deposit_zar as number) ?? null, otherCosts: (r.other_costs as string) ?? null, inclusions: (r.inclusions as string) ?? null,
      availableFrom: (r.available_from as string) ?? null,
      rules: (r.rules as string) ?? null, requirements: (r.requirements as string) ?? null,
      contact: {
        phone: (r.contact_phone as string) ?? null, whatsapp: (r.contact_whatsapp as string) ?? null,
        email: (r.contact_email as string) ?? null, website: (r.contact_website as string) ?? null,
      },
      images: (() => {
        const own = imgs.filter((i) => i.residence_id === r.id).map((i) => ({ id: i.id as string, url: `/api/uploads/${i.file as string}`, alt: i.alt as string }));
        // Demo listings have no photographs of their own. The cover is an original illustration of the city (the "cool pictures"),
        // followed by illustrative stock interiors. All are labelled as samples and are not photos of this property.
        if (own.length || !r.is_demo) return own;
        const city = r.city_slug ? String(r.city_slug) : null;
        const h = [...String(r.id)].reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 7);
        const stockAlt = "Sample photo for illustration only (not this property)";
        const stock = [DEMO_EXT[h % DEMO_EXT.length], DEMO_INT[h % DEMO_INT.length], DEMO_INT[(h + 3) % DEMO_INT.length]]
          .map((f, i) => ({ id: `demo-${r.id}-${i}`, url: `/images/site/homes/${f}.webp`, alt: stockAlt }));
        const art = city ? [{ id: `art-${city}-skyline`, url: `/images/cities/${city}.svg`, alt: `Illustration of ${city.replace(/-/g, " ")} (not a photo of this property)` }] : [];
        return [...art, { id: `art-${r.id}-room`, url: `/images/demo/room.svg`, alt: "Illustration of a student room (not a photo of this property)" }, ...stock];
      })(),
      sa: (() => { const x = saRows.find((q) => q.residence_id === r.id); return x ? toSaInfo(x) : null; })(),
      reviewNote: (r.review_note as string) ?? null,
      createdAt: r.created_at as string, updatedAt: r.updated_at as string,
      publishedAt: (r.published_at as string) ?? null, expiresAt: (r.expires_at as string) ?? null,
      verified: false as const,
    };
  });
}

export const lowestPrice = (r: Residence) => (r.rooms.length ? Math.min(...r.rooms.map((x) => x.priceFrom)) : 0);

export function getResidenceBySlug(slug: string): Residence | undefined {
  return hydrate(all<R>("SELECT * FROM residences WHERE slug = ?", slug))[0];
}
export function getResidenceById(id: string): Residence | undefined {
  return hydrate(all<R>("SELECT * FROM residences WHERE id = ?", id))[0];
}
export function getResidencesByProvider(userId: string): Residence[] {
  return hydrate(all<R>("SELECT * FROM residences WHERE provider_user_id = ? ORDER BY updated_at DESC", userId));
}
export function getResidencesByIds(ids: string[]): Residence[] {
  if (!ids.length) return [];
  return hydrate(all<R>(`SELECT r.* FROM residences r WHERE ${PUBLIC_SQL} AND r.id IN (${ids.map(() => "?").join(",")})`, ...ids));
}
export function isPubliclyVisible(r: Residence) {
  return r.status === "published" && (!r.expiresAt || r.expiresAt > new Date().toISOString());
}
export function getAllResidences(opts: { status?: string } = {}): Residence[] {
  return hydrate(opts.status
    ? all<R>("SELECT * FROM residences WHERE status = ? ORDER BY updated_at DESC", opts.status)
    : all<R>("SELECT * FROM residences ORDER BY updated_at DESC"));
}

/** Nearest campus of an institution to a residence, straight-line. Only when both have coordinates. */
export function distanceToInstitution(r: Residence, institutionSlug: string): { km: number; campus: string; verified: boolean } | null {
  if (r.lat == null || r.lng == null) return null;
  const inst = getInstitution(institutionSlug);
  if (!inst?.campuses.length) return null;
  let best: { km: number; campus: string; verified: boolean } | null = null;
  for (const c of inst.campuses) {
    const km = haversineKm({ lat: r.lat, lng: r.lng }, c);
    if (!best || km < best.km) best = { km, campus: c.name, verified: c.coordinatesVerified };
  }
  return best;
}

export interface ResidenceQuery {
  q?: string; province?: string; city?: string; institution?: string; maxDistanceKm?: number;
  minPrice?: number; maxPrice?: number; roomType?: string; bathroom?: string; providerType?: string;
  availableBy?: string; utilities?: boolean; amenities?: AmenityKey[];
  /** South African filters. Only listings where the provider stated the detail are matched. */
  funding?: FundingFilter; campus?: string; maxTopUp?: number; wifiIncluded?: boolean; backupPower?: boolean;
  maxWalkMinutes?: number; saRoom?: string; gender?: string;
  sort?: "recommended" | "price-asc" | "price-desc" | "recent" | "closest" | "relevance";
}

export interface ResidenceResult { r: Residence; distanceKm: number | null; }

export function searchResidences(query: ResidenceQuery = {}): ResidenceResult[] {
  const term = query.q?.trim().toLowerCase();
  const rows = hydrate(all<R>(`SELECT r.* FROM residences r WHERE ${PUBLIC_SQL}`));
  const out: (ResidenceResult & { score: number })[] = [];
  for (const r of rows) {
    if (query.province && r.provinceSlug !== query.province) continue;
    if (query.city && r.citySlug !== query.city) continue;
    if (query.institution && !r.nearbyInstitutionSlugs.includes(query.institution)) continue;
    const price = lowestPrice(r);
    if (query.minPrice != null && price < query.minPrice) continue;
    if (query.maxPrice != null && price > query.maxPrice) continue;
    if (query.roomType && !r.rooms.some((x) => x.type === query.roomType)) continue;
    if (query.bathroom && r.bathroom !== query.bathroom) continue;
    if (query.providerType && r.providerType !== query.providerType) continue;
    if (query.utilities && r.utilitiesIncluded !== true) continue;
    if (query.availableBy && (!r.availableFrom || r.availableFrom > query.availableBy)) continue;
    if (query.amenities?.some((a) => r.amenities[a] !== true)) continue;
    if (query.funding && !matchesFunding(r.sa, query.funding)) continue;
    if (query.campus && r.sa?.campus !== query.campus) continue;
    if (query.maxTopUp != null && (!r.sa?.nsfasAccredited || (r.sa.nsfasTopUp ?? 0) > query.maxTopUp)) continue;
    if (query.wifiIncluded && !hasWifi(r.sa)) continue;
    if (query.backupPower && !hasBackup(r.sa)) continue;
    if (query.maxWalkMinutes != null && (r.sa?.walkingMinutes == null || r.sa.walkingMinutes > query.maxWalkMinutes)) continue;
    if (query.saRoom && !r.sa?.roomKinds.includes(query.saRoom)) continue;
    if (query.gender && r.sa?.genderPolicy !== query.gender) continue;
    let distanceKm: number | null = null;
    if (query.institution) {
      distanceKm = distanceToInstitution(r, query.institution)?.km ?? null;
      if (query.maxDistanceKm != null && (distanceKm == null || distanceKm > query.maxDistanceKm)) continue;
    }
    let score = 0;
    if (term) {
      const inst = r.nearbyInstitutionSlugs.map((s) => getInstitution(s)?.name ?? "").join(" ");
      const fields: [string, number][] = [[r.name, 3], [r.suburb ?? "", 2], [cityName(r.citySlug), 2], [provinceName(r.provinceSlug), 1], [inst, 1]];
      for (const [text, w] of fields) if (text.toLowerCase().includes(term)) score += w;
      if (!score) continue;
    }
    out.push({ r, distanceKm, score });
  }

  // "Recommended": listings with more supplied detail (photos, coordinates, availability, contact) rank first,
  // then most recently updated. No popularity or review metrics are used or fabricated.
  const completeness = (r: Residence) =>
    (r.images.length ? 2 : 0) + (r.lat != null ? 1 : 0) + (r.availableFrom ? 1 : 0) + (r.contact.phone || r.contact.email || r.contact.whatsapp ? 1 : 0) + (r.featured ? 2 : 0);
  const byRecent = (a: ResidenceResult, b: ResidenceResult) => b.r.updatedAt.localeCompare(a.r.updatedAt);
  switch (query.sort) {
    case "price-asc": out.sort((a, b) => lowestPrice(a.r) - lowestPrice(b.r)); break;
    case "price-desc": out.sort((a, b) => lowestPrice(b.r) - lowestPrice(a.r)); break;
    case "recent": out.sort((a, b) => b.r.createdAt.localeCompare(a.r.createdAt)); break;
    case "closest": out.sort((a, b) => (a.distanceKm ?? 1e9) - (b.distanceKm ?? 1e9)); break;
    case "relevance": out.sort((a, b) => b.score - a.score || byRecent(a, b)); break;
    default: out.sort((a, b) => completeness(b.r) - completeness(a.r) || byRecent(a, b));
  }
  return out;
}

export const getFeaturedResidences = (limit = 4) => {
  const all_ = searchResidences();
  return [...all_.filter((x) => x.r.featured), ...all_.filter((x) => !x.r.featured)].slice(0, limit).map((x) => x.r);
};

export interface TopRated { r: Residence; rating: RatingSummary; score: number }
/** Highest rated listings with a map position. Smoothed so one 5-star review does not beat many 4.8s; unrated listings come last. */
export function getTopRated(limit = 10): TopRated[] {
  return searchResidences()
    .filter((x) => x.r.lat != null && x.r.lng != null)
    .map(({ r }) => {
      const rating = residenceRating(r.id);
      const score = rating.count ? (rating.display * rating.count + 4 * 2) / (rating.count + 2) : 0;
      return { r, rating, score };
    })
    .sort((a, b) => b.score - a.score || b.rating.count - a.rating.count)
    .slice(0, limit);
}

export function similarResidences(r: Residence, limit = 3): Residence[] {
  const pool = searchResidences({ city: r.citySlug ?? undefined }).map((x) => x.r).filter((x) => x.id !== r.id);
  const shared = pool.filter((x) => x.nearbyInstitutionSlugs.some((s) => r.nearbyInstitutionSlugs.includes(s)));
  return [...shared, ...pool.filter((x) => !shared.includes(x))].slice(0, limit);
}

/** Real counts of publicly visible listings (includes demo listings while demo data exists). */
export function countsBy(col: "city_slug" | "province_slug"): Record<string, number> {
  const rows = all<{ k: string; n: number }>(`SELECT r.${col} AS k, COUNT(*) AS n FROM residences r WHERE ${PUBLIC_SQL} GROUP BY r.${col}`);
  return Object.fromEntries(rows.map((x) => [x.k, x.n]));
}
export function countForInstitution(slug: string): number {
  return get<{ n: number }>(`SELECT COUNT(*) AS n FROM residence_institutions ri JOIN residences r ON r.id = ri.residence_id WHERE ri.institution_slug = ? AND ${PUBLIC_SQL}`, slug)?.n ?? 0;
}
export const hasDemoListings = () => (get<{ n: number }>("SELECT COUNT(*) AS n FROM residences r WHERE r.is_demo = 1 AND " + PUBLIC_SQL)?.n ?? 0) > 0;

export interface SiteStats { residences: number; sample: boolean; cities: number; institutions: number; provinces: number }

/** Real counts from the database, so the numbers shown on the home page are never invented. */
export function getSiteStats(): SiteStats {
  const count = (demo: 0 | 1) => get<{ n: number }>(`SELECT COUNT(*) AS n FROM residences r WHERE ${PUBLIC_SQL} AND r.is_demo = ${demo}`)?.n ?? 0;
  const real = count(0), demo = count(1);
  return {
    residences: real || demo, sample: real === 0 && demo > 0,
    cities: get<{ n: number }>("SELECT COUNT(*) AS n FROM cities WHERE active = 1")?.n ?? 0,
    institutions: get<{ n: number }>("SELECT COUNT(*) AS n FROM institutions WHERE active = 1")?.n ?? 0,
    provinces: get<{ n: number }>("SELECT COUNT(*) AS n FROM provinces")?.n ?? 9,
  };
}

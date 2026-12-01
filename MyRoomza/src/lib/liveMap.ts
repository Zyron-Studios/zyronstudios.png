import "server-only";
import { get } from "@/server/db";
import { shortName } from "@/server/social";
import { cityName, getProvinces, getTopRated, lowestPrice, provinceName, searchResidences } from "@/lib/repo";
import type { AreaDot, HeroPin } from "@/components/HeroLiveMap";
import type { AreaGroup } from "@/components/AreaPicker";

/** Everything the home-page live map and the area picker need, derived from real stored data. */
export function getLiveMapData() {
  const pins: HeroPin[] = getTopRated(24).map(({ r, rating }) => ({
    id: r.id, slug: r.slug, name: r.name, city: cityName(r.citySlug), lat: r.lat!, lng: r.lng!,
    rating: { value: rating.display, count: rating.count }, price: lowestPrice(r), demo: r.isDemo, image: r.images[0]?.url ?? null,
    citySlug: r.citySlug ?? "johannesburg",
    host: { name: r.providerUserId ? shortName(get<{ name: string }>("SELECT name FROM users WHERE id = ?", r.providerUserId)?.name ?? "Host") : "Sample Host" },
  }));

  const byCity = new Map<string, { lat: number; lng: number; n: number; province: string }>();
  for (const { r } of searchResidences()) {
    if (!r.citySlug) continue;
    const e = byCity.get(r.citySlug) ?? { lat: 0, lng: 0, n: 0, province: r.provinceSlug ?? "" };
    if (r.lat != null && r.lng != null) { e.lat += r.lat; e.lng += r.lng; }
    e.n += 1; byCity.set(r.citySlug, e);
  }
  const areas: AreaDot[] = [];
  for (const [slug, e] of byCity) {
    const withCoords = searchResidences({ city: slug }).filter((x) => x.r.lat != null && x.r.lng != null);
    if (!withCoords.length) continue;
    areas.push({ slug, name: cityName(slug), count: e.n, lat: e.lat / withCoords.length, lng: e.lng / withCoords.length });
  }

  const groups: AreaGroup[] = getProvinces().map((p) => {
    const cities = [...byCity.entries()].filter(([, e]) => e.province === p.slug).map(([slug, e]) => ({ slug, name: cityName(slug), count: e.n })).sort((a, b) => a.name.localeCompare(b.name));
    return { province: { slug: p.slug, name: provinceName(p.slug), count: cities.reduce((s, c) => s + c.count, 0) }, cities };
  }).filter((g) => g.province.count > 0);
  return { pins, areas, groups };
}

import type { Residence } from "@/lib/types";
import { cityName, getInstitution, lowestPrice, provinceName } from "@/lib/repo";
import { ResidenceCardView, type CardData } from "./ResidenceCardView";
import { nsfasState } from "@/lib/sa";
import { residenceRating } from "@/server/social";

export function toCardData(r: Residence, distanceKm: number | null = null): CardData {
  const inst = r.nearbyInstitutionSlugs[0] ? getInstitution(r.nearbyInstitutionSlugs[0]) : undefined;
  const rating = residenceRating(r.id);
  const cheapest = [...r.rooms].sort((a, b) => a.priceFrom - b.priceFrom)[0];
  return {
    id: r.id, slug: r.slug, name: r.name, isDemo: r.isDemo, featured: r.featured,
    location: [r.suburb, cityName(r.citySlug), provinceName(r.provinceSlug)].filter(Boolean).join(", "),
    institutionLabel: inst ? inst.shortName ?? inst.name : null,
    roomLabel: cheapest?.label ?? "Room details to be confirmed", price: lowestPrice(r),
    amenities: r.amenities, availableFrom: r.availableFrom,
    image: r.images[0] ?? null, imageCount: r.images.length, distanceKm,
    approximate: r.locationPrecision === "approximate",
    rating: { value: rating.display, count: rating.count },
    sa: r.sa ? { nsfas: nsfasState(r.sa), topUp: r.sa.nsfasTopUp, walkMin: r.sa.walkingMinutes } : null,
  };
}

export function ResidenceCard({ r, distanceKm = null, priority = false }: { r: Residence; distanceKm?: number | null; priority?: boolean }) {
  return <ResidenceCardView c={toCardData(r, distanceKm)} priority={priority} />;
}

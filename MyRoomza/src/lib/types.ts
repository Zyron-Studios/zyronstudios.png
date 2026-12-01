import type { SaInfo } from "@/lib/sa";
export type ProvinceSlug =
  | "eastern-cape" | "free-state" | "gauteng" | "kwazulu-natal" | "limpopo"
  | "mpumalanga" | "northern-cape" | "north-west" | "western-cape";

export interface Province { slug: ProvinceSlug; name: string }

export interface City {
  slug: string; name: string; province: ProvinceSlug;
  featured?: boolean;
}

export type InstitutionType =
  | "university" | "university-of-technology" | "comprehensive-university"
  | "tvet-college" | "private-institution" | "other";

export interface Campus {
  name: string;
  city: string; // City slug
  lat: number;
  lng: number;
  /** false = coordinates are approximate and must be validated against official sources. */
  coordinatesVerified: boolean;
}

export interface Institution {
  slug: string; name: string; shortName?: string; type: InstitutionType;
  province: ProvinceSlug; website?: string; active: boolean; campuses: Campus[];
}

export const LISTING_STATUSES = ["draft", "pending", "published", "rejected", "paused", "expired"] as const;
export type ListingStatus = (typeof LISTING_STATUSES)[number];
export type LocationPrecision = "exact" | "approximate";
/** true/false = supplied by provider; null = not supplied (never treated as false). */
export type Tri = boolean | null;

export const ROOM_TYPES = [
  ["single", "Single room"], ["sharing-2", "Shared room (2 students)"], ["sharing-3plus", "Shared room (3+ students)"],
  ["bachelor", "Bachelor flat"], ["studio", "Studio"],
] as const;
export type RoomType = (typeof ROOM_TYPES)[number][0];

export const AMENITY_KEYS = [
  ["wifi", "Wi-Fi"], ["furnished", "Furnished"], ["meals", "Meals included"], ["laundry", "Laundry"],
  ["parking", "Parking"], ["studyArea", "Study area"], ["commonRoom", "Common room"], ["kitchen", "Kitchen access"],
  ["security", "Security features"], ["accessible", "Accessibility features"],
] as const;
export type AmenityKey = (typeof AMENITY_KEYS)[number][0];

export const PROVIDER_TYPES = [
  ["private-landlord", "Private landlord"], ["residence-operator", "Student residence operator"],
  ["property-manager", "Property manager / agent"], ["institution", "Institution-affiliated"], ["other", "Other"],
] as const;

export interface RoomOption {
  id?: number; type: RoomType; label: string; priceFrom: number;
  billingPeriod: "month"; occupancy: number | null;
}

export interface Residence {
  id: string; slug: string; name: string; summary: string; description: string;
  accommodationType: string | null; providerType: string | null;
  status: ListingStatus; isDemo: boolean; featured: boolean;
  providerUserId: string | null;
  provinceSlug: string | null; citySlug: string | null; suburb: string | null; generalArea: string | null;
  lat: number | null; lng: number | null; locationPrecision: LocationPrecision;
  nearbyInstitutionSlugs: string[];
  rooms: RoomOption[];
  amenities: Record<AmenityKey, Tri>;
  bathroom: "private" | "shared" | null;
  utilitiesIncluded: Tri;
  depositZar: number | null; otherCosts: string | null; inclusions: string | null;
  availableFrom: string | null;
  rules: string | null; requirements: string | null;
  contact: { phone: string | null; whatsapp: string | null; email: string | null; website: string | null };
  images: { id: string; url: string; alt: string }[];
  reviewNote: string | null;
  createdAt: string; updatedAt: string; publishedAt: string | null; expiresAt: string | null;
  /** South African domain details (NSFAS, utilities, commute). Optional: absent until the provider fills them in. */
  sa?: SaInfo | null;
  /** MyRoomza has no verification process yet, so this is always false. */
  verified: false;
}

export const STATUS_INFO: Record<ListingStatus, string> = {
  draft: "Not yet submitted. Only you can see it.",
  pending: "Submitted and waiting for MyRoomza review.",
  published: "Live and visible to students.",
  rejected: "Not approved. See the reviewer's note, fix the issues and resubmit.",
  paused: "Hidden from search. You can resume it at any time.",
  expired: "Past its listing period. Renew it to appear in search again.",
};

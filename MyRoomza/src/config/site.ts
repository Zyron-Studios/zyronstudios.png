/**
 * Central site configuration. Business/legal details come from environment variables
 * and are intentionally blank until supplied. Never hard-code invented contact details.
 */
const env = (v: string | undefined) => (v && v.trim() ? v.trim() : null);

export const site = {
  name: "MyRoomza",
  tagline: "Find your place. Focus on your future.",
  description:
    "MyRoomza helps South African students discover, compare and contact student accommodation near universities and colleges.",
  url: env(process.env.NEXT_PUBLIC_SITE_URL) ?? "http://localhost:3000",
  contact: {
    email: env(process.env.NEXT_PUBLIC_CONTACT_EMAIL),
    phone: env(process.env.NEXT_PUBLIC_CONTACT_PHONE),
    address: env(process.env.NEXT_PUBLIC_BUSINESS_ADDRESS),
    legalEntity: env(process.env.NEXT_PUBLIC_LEGAL_ENTITY_NAME),
    informationOfficer: env(process.env.NEXT_PUBLIC_INFORMATION_OFFICER),
  },
  social: {
    Facebook: env(process.env.NEXT_PUBLIC_SOCIAL_FACEBOOK),
    Instagram: env(process.env.NEXT_PUBLIC_SOCIAL_INSTAGRAM),
    X: env(process.env.NEXT_PUBLIC_SOCIAL_X),
    TikTok: env(process.env.NEXT_PUBLIC_SOCIAL_TIKTOK),
  },
} as const;

export const mainNav = [
  { href: "/", label: "Home" },
  { href: "/accommodation", label: "Find Accommodation" },
  { href: "/map", label: "Explore Map" },
  { href: "/how-it-works", label: "How It Works" },
] as const;

/** Hero artwork. Swap for licensed photography (e.g. "/images/hero.jpg") when available. */
export const HERO_IMAGE = "/images/hero.svg";

export const legalLinks = [
  { href: "/legal/terms", label: "Terms & Conditions" },
  { href: "/legal/privacy", label: "Privacy Policy" },
  { href: "/legal/cookies", label: "Cookie Policy" },
  { href: "/legal/popia", label: "POPIA Notice" },
  { href: "/legal/disclaimer", label: "Disclaimer" },
  { href: "/legal/listing-rules", label: "Listing Rules" },
  { href: "/legal/provider-agreement", label: "Provider Agreement" },
  { href: "/legal/acceptable-use", label: "Acceptable Use" },
  { href: "/legal/complaints", label: "Complaints" },
  { href: "/safety", label: "Safety & Fraud Guidance" },
] as const;

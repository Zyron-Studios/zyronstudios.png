/** South African student-housing domain constants and helpers (shared by server and client). */
export const FUNDING_TYPES = ["NSFAS", "Private Bursary", "Self/Parent-Funded"] as const;
export type FundingType = (typeof FUNDING_TYPES)[number];
export const NSFAS_GRADES = ["A", "B", "C"] as const;

export const WIFI = ["Uncapped Fiber Included", "Capped Monthly Data", "Wi-Fi Ready (Own ISP)", "No Wi-Fi"] as const;
export const ELECTRICITY = ["Included", "Prepaid Meter", "Capped Allowance"] as const;
export const WATER = ["Included", "Borehole/JoJo Backup"] as const;
export const BACKUP_POWER = ["Full Solar/Generator (Wi-Fi + Plugs)", "Inverter (Lights & Wi-Fi Only)", "None"] as const;
export const SECURITY = ["24/7 Biometric/Access Control", "Armed Response", "CCTV", "Electric Fencing"] as const;
export const TRANSIT = ["Walking Distance", "University Shuttle Route", "Private Res Shuttle", "Public Transit"] as const;
export const GENDER_POLICY = ["Mixed (Co-ed)", "Female Only", "Male Only", "Gender-Separated Floors"] as const;
export const SA_ROOM_KINDS = ["Single En-suite", "Single Shared Bath", "2-Sleeper Sharing", "3-Sleeper Sharing", "Bachelor Studio"] as const;

export const INSTITUTION_KIND: Record<string, string> = {
  university: "Traditional university", "comprehensive-university": "Comprehensive university",
  "university-of-technology": "University of Technology", "tvet-college": "TVET college",
  "private-institution": "Private institution", other: "Institution",
};

export interface SaInfo {
  campus: string | null;
  nsfasAccredited: boolean; nsfasNumber: string | null; nsfasGrade: "A" | "B" | "C" | null;
  fundingTypes: string[]; nsfasTopUp: number | null; depositNote: string | null;
  wifi: string | null; electricity: string | null; water: string | null; backupPower: string | null; security: string[];
  transitMode: string | null; walkingMinutes: number | null; distanceKm: number | null; shuttleStopM: number | null;
  genderPolicy: string | null; roomKinds: string[]; isDemo: boolean;
}

export type FundingFilter = "nsfas" | "topup" | "private";
export const FUNDING_FILTERS: [FundingFilter, string][] = [["nsfas", "NSFAS accredited only"], ["topup", "NSFAS + top-up"], ["private", "Private / cash / bursary"]];

/** An accredited listing needs an accreditation number to be shown as accredited. A claim without a number is "claimed". */
export const nsfasState = (s: SaInfo | null | undefined): "accredited" | "claimed" | "none" =>
  !s || !s.nsfasAccredited ? "none" : s.nsfasNumber ? "accredited" : "claimed";

export function matchesFunding(s: SaInfo | null | undefined, f: FundingFilter): boolean {
  if (!s) return false;
  if (f === "nsfas") return s.nsfasAccredited && (s.nsfasTopUp ?? 0) === 0;
  if (f === "topup") return s.nsfasAccredited && (s.nsfasTopUp ?? 0) > 0;
  return s.fundingTypes.some((t) => t === "Private Bursary" || t === "Self/Parent-Funded");
}
export const hasWifi = (s: SaInfo | null | undefined) => !!s && (s.wifi === "Uncapped Fiber Included" || s.wifi === "Capped Monthly Data");
export const hasBackup = (s: SaInfo | null | undefined) => !!s && !!s.backupPower && s.backupPower !== "None";

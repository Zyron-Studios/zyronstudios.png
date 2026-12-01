import "server-only";
import { all, get } from "@/server/db";

export interface BedRow { id: string; residence_id: string; unit: string; label: string; room_kind: string | null; price_zar: number | null; status: "vacant" | "reserved" | "occupied"; is_demo: number }
export interface AppRow {
  id: string; residence_id: string; student_user_id: string | null; full_name: string; email: string | null; student_number: string | null;
  institution: string | null; campus: string | null; course: string | null; year_of_study: string | null;
  funding_source: "NSFAS" | "Bursary" | "Cash/Parent"; nsfas_status: string | null; sponsor: string | null; affordability_note: string | null;
  gender: string | null; study_style: string | null; preferred_room: string | null; move_in: string | null;
  doc_id: string; doc_registration: string; doc_funding: string;
  status: "new" | "docs_requested" | "waitlisted" | "approved" | "declined"; decline_reason: string | null; bed_id: string | null; is_demo: number; created_at: string;
}
export interface TenantRow {
  id: string; residence_id: string; bed_id: string | null; application_id: string | null; full_name: string; student_number: string | null; funding_source: string;
  payment_status: string; lease_signed: number; deposit_paid: number; lease_start: string | null; lease_end: string | null; next_of_kin: string | null; notes: string | null;
  status: "active" | "ended"; is_demo: number;
}

export const APP_STATUS: Record<AppRow["status"], string> = { new: "New", docs_requested: "Docs requested", waitlisted: "Waitlisted", approved: "Approved", declined: "Declined" };
export const PAYMENT_STATUSES = ["NSFAS Portal Assigned", "Payment Pending", "Rent Up to Date", "Arrears"] as const;
export const DOC_STATES = ["verified", "pending", "missing"] as const;
export const NSFAS_STATUSES = ["Confirmed Funded", "Provisionally Funded", "Appeal Pending"] as const;

const ph = (n: number) => Array.from({ length: n }, () => "?").join(",");

export const bedsFor = (ids: string[]) => (ids.length ? all<BedRow>(`SELECT * FROM beds WHERE residence_id IN (${ph(ids.length)}) ORDER BY unit, label`, ...ids) : []);
export const tenantsFor = (ids: string[], status: "active" | "ended" = "active") =>
  ids.length ? all<TenantRow>(`SELECT * FROM tenants WHERE residence_id IN (${ph(ids.length)}) AND status = ? ORDER BY full_name`, ...ids, status) : [];
export const applicationsFor = (ids: string[]) =>
  ids.length ? all<AppRow>(`SELECT * FROM applications WHERE residence_id IN (${ph(ids.length)}) ORDER BY CASE status WHEN 'new' THEN 0 WHEN 'docs_requested' THEN 1 WHEN 'waitlisted' THEN 2 ELSE 3 END, created_at DESC`, ...ids) : [];

export interface Kpis { beds: number; occupied: number; reserved: number; vacant: number; occupancy: number; pending: number; nsfas: number; privateT: number }
export function kpis(resIds: string[]): Kpis {
  const beds = bedsFor(resIds);
  const occupied = beds.filter((b) => b.status === "occupied").length, reserved = beds.filter((b) => b.status === "reserved").length;
  const ten = tenantsFor(resIds);
  return {
    beds: beds.length, occupied, reserved, vacant: beds.length - occupied - reserved,
    occupancy: beds.length ? Math.round((occupied / beds.length) * 100) : 0,
    pending: resIds.length ? get<{ n: number }>(`SELECT COUNT(*) AS n FROM applications WHERE residence_id IN (${ph(resIds.length)}) AND status IN ('new','docs_requested','waitlisted')`, ...resIds)?.n ?? 0 : 0,
    nsfas: ten.filter((t) => t.funding_source === "NSFAS").length, privateT: ten.filter((t) => t.funding_source !== "NSFAS").length,
  };
}

/** Share of conversations where the provider has replied at least once. Null when there are no conversations yet. */
export function responseRate(userId: string): number | null {
  const r = get<{ total: number; replied: number }>(`SELECT COUNT(*) AS total,
    SUM(CASE WHEN EXISTS (SELECT 1 FROM messages m WHERE m.conversation_id = c.id AND m.sender_user_id = c.provider_user_id) THEN 1 ELSE 0 END) AS replied
    FROM conversations c WHERE c.provider_user_id = ?`, userId);
  return r && r.total ? Math.round(((r.replied ?? 0) / r.total) * 100) : null;
}

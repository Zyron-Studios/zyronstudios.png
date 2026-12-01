import "server-only";

/** Tiny dependency-free validators. All server actions validate here regardless of client-side checks. */
export type FieldErrors = Record<string, string>;
export interface ActionState { ok?: boolean; error?: string; fieldErrors?: FieldErrors; message?: string }

export const str = (fd: FormData, k: string, max = 500) => String(fd.get(k) ?? "").trim().slice(0, max);
export const optStr = (fd: FormData, k: string, max = 500) => str(fd, k, max) || null;
export const isEmail = (v: string) => v.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v);

/** South African-friendly phone check: 9-15 digits, optional +, spaces/dashes allowed. */
export function normalisePhone(v: string): string | null {
  const t = v.replace(/[\s\-()]/g, "");
  if (!/^\+?\d{9,15}$/.test(t)) return null;
  return t.startsWith("0") ? "+27" + t.slice(1) : t;
}
export const isHttpUrl = (v: string) => { try { const u = new URL(v); return u.protocol === "https:" || u.protocol === "http:"; } catch { return false; } };

export function intIn(v: string, min: number, max: number): number | null {
  if (!/^\d+$/.test(v)) return null;
  const n = Number(v);
  return n >= min && n <= max ? n : null;
}
export function numIn(v: string, min: number, max: number): number | null {
  if (v === "" || !Number.isFinite(Number(v))) return null;
  const n = Number(v);
  return n >= min && n <= max ? n : null;
}

/** Only allow same-site relative redirect targets (prevents open redirects). */
export const safeNext = (v: string | null | undefined, fallback = "/account") =>
  v && v.startsWith("/") && !v.startsWith("//") && !v.includes("\\") ? v : fallback;

export const slugify = (s: string) =>
  s.toLowerCase().normalize("NFKD").replace(/[^\w\s-]/g, "").trim().replace(/[\s_]+/g, "-").replace(/-+/g, "-").slice(0, 60) || "residence";

export const waLink = (phone: string) => `https://wa.me/${phone.replace(/\D/g, "")}`;

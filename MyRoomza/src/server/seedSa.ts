import type { DatabaseSync } from "node:sqlite";
import { BACKUP_POWER, ELECTRICITY, GENDER_POLICY, SA_ROOM_KINDS, SECURITY, TRANSIT, WATER, WIFI } from "@/lib/sa";

/**
 * FICTIONAL South African detail for DEMO listings only, so the NSFAS, utilities and commute filters have something to show
 * before real providers fill their listings in. Accreditation numbers are obviously fake ("SAMPLE-…") and every demo listing is
 * labelled "Demo listing" in the UI. Runs once; skipped when no demo listings exist.
 */
const hash = (s: string) => [...s].reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 7);

export function seedSaDemo(db: DatabaseSync) {
  db.exec("CREATE TABLE IF NOT EXISTS meta (key TEXT PRIMARY KEY, value TEXT)");
  if (db.prepare("SELECT 1 FROM meta WHERE key = 'demo_sa_v1'").get()) return;
  const rows = db.prepare("SELECT id, city_slug FROM residences WHERE is_demo = 1").all() as { id: string; city_slug: string | null }[];
  if (!rows.length) return;
  const ins = db.prepare(`INSERT OR IGNORE INTO residence_sa
    (residence_id, campus, nsfas_accredited, nsfas_number, nsfas_grade, funding_types, nsfas_topup, deposit_note, wifi, electricity, water, backup_power, security,
     transit_mode, walking_minutes, distance_km, shuttle_stop_m, gender_policy, room_kinds, is_demo, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)`);
  const campusFor = db.prepare(`SELECT c.name FROM residence_institutions ri JOIN campuses c ON c.institution_slug = ri.institution_slug
    WHERE ri.residence_id = ? ORDER BY (c.city_slug = ?) DESC, c.name LIMIT 1`);
  const stamp = new Date().toISOString();
  rows.forEach(({ id, city_slug }, n) => {
    const h = hash(id), pick = <T,>(a: readonly T[], k = 0) => a[(h + k * 7) % a.length];
    const accredited = h % 3 !== 0;
    const grade = accredited ? (["A", "B", "C"] as const)[h % 3] : null;
    const topUp = accredited ? [0, 0, 350, 900][h % 4] : null;
    const funding = accredited ? ["NSFAS", ...(h % 2 ? ["Self/Parent-Funded"] : [])] : h % 2 ? ["Private Bursary", "Self/Parent-Funded"] : ["Self/Parent-Funded"];
    const walk = [6, 9, 14, 25, 35, 45][h % 6];
    const transit = walk <= 15 ? TRANSIT[0] : walk <= 30 ? TRANSIT[1] : pick([TRANSIT[2], TRANSIT[3]]);
    const secN = 1 + (h % 4);
    const campus = (campusFor.get(id, city_slug ?? "") as { name: string } | undefined)?.name ?? null;
    ins.run(id, campus, accredited ? 1 : 0, accredited ? `SAMPLE-${String(1000 + n)}` : null, grade, JSON.stringify(funding), topUp,
      accredited ? "Sample: R0 deposit on NSFAS-assigned leases" : "Sample: one month's rent as deposit",
      pick(WIFI, 1), pick(ELECTRICITY, 2), pick(WATER, 3), pick(BACKUP_POWER, 4), JSON.stringify(SECURITY.slice(0, secN)),
      transit, walk, Math.round(walk * 0.075 * 10) / 10 + 0.1, transit === "Walking Distance" ? null : 150 + (h % 6) * 100,
      pick(GENDER_POLICY, 5), JSON.stringify([pick(SA_ROOM_KINDS, 6), pick(SA_ROOM_KINDS, 8)].filter((v, i, a) => a.indexOf(v) === i)), stamp);
  });
  db.prepare("INSERT OR IGNORE INTO meta (key, value) VALUES ('demo_sa_v1', ?)").run(stamp);
}

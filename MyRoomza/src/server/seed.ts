import type { DatabaseSync } from "node:sqlite";
import { provinces, cities } from "@/data/locations";
import { institutions } from "@/data/institutions";
import { demoSeeds } from "@/data/demo-residences";

const now = () => new Date().toISOString();

/** Reference data. INSERT OR IGNORE so admin edits are never overwritten and re-runs are safe. */
export function seedReference(db: DatabaseSync) {
  const p = db.prepare("INSERT OR IGNORE INTO provinces (slug, name) VALUES (?, ?)");
  provinces.forEach((x) => p.run(x.slug, x.name));
  const c = db.prepare("INSERT OR IGNORE INTO cities (slug, name, province_slug, featured) VALUES (?, ?, ?, ?)");
  cities.forEach((x) => c.run(x.slug, x.name, x.province, x.featured ? 1 : 0));
  const i = db.prepare("INSERT OR IGNORE INTO institutions (slug, name, short_name, type, province_slug, website, active) VALUES (?, ?, ?, ?, ?, ?, 1)");
  const k = db.prepare("INSERT OR IGNORE INTO campuses (institution_slug, name, city_slug, lat, lng, coordinates_verified) VALUES (?, ?, ?, ?, ?, ?)");
  institutions.forEach((x) => {
    i.run(x.slug, x.name, x.shortName ?? null, x.type, x.province, x.website ?? null);
    x.campuses.forEach((cp) => k.run(x.slug, cp.name, cp.city, cp.lat, cp.lng, cp.coordinatesVerified ? 1 : 0));
  });
}

/** Demo residences are inserted only once (when none exist yet and none were previously cleared). */
export function seedDemo(db: DatabaseSync) {
  db.exec("CREATE TABLE IF NOT EXISTS meta (key TEXT PRIMARY KEY, value TEXT)");
  const done = db.prepare("SELECT 1 FROM meta WHERE key = 'demo_seeded'").get();
  if (done) return;
  const ins = db.prepare(`INSERT OR IGNORE INTO residences
    (id, slug, name, summary, description, accommodation_type, status, is_demo, featured, province_slug, city_slug, suburb, general_area,
     lat, lng, location_precision, amenities, bathroom, utilities_included, available_from, created_at, updated_at, published_at)
    VALUES (?, ?, ?, ?, ?, 'Student residence', 'published', 1, ?, ?, ?, ?, ?, ?, ?, 'approximate', ?, ?, ?, ?, ?, ?, ?)`);
  const room = db.prepare("INSERT INTO room_types (residence_id, type, label, price_zar, billing_period, occupancy) VALUES (?, ?, ?, ?, 'month', ?)");
  const link = db.prepare("INSERT OR IGNORE INTO residence_institutions (residence_id, institution_slug) VALUES (?, ?)");
  const stamp = now();
  demoSeeds.forEach((s, n) => {
    const id = `demo-${n + 1}`;
    const exists = db.prepare("SELECT 1 FROM residences WHERE id = ?").get(id);
    ins.run(id, s.slug, s.name, `Sample listing in ${s.suburb}. Demo content only, not a real residence.`,
      "This is a fictional demo listing used to show how a MyRoomza residence page will look. It does not describe a real property, is not available to rent and has no provider contact details.",
      s.featured ? 1 : 0, s.province, s.city, s.suburb, `${s.suburb} area (approximate)`, s.lat, s.lng,
      JSON.stringify(s.amenities), s.bathroom ?? null, s.utilities == null ? null : s.utilities ? 1 : 0, s.availableFrom, stamp, stamp, stamp);
    if (!exists) { room.run(id, s.roomType, s.roomLabel, s.price, s.occupancy); s.institutions.forEach((x) => link.run(id, x)); }
  });
  db.prepare("INSERT OR IGNORE INTO meta (key, value) VALUES ('demo_seeded', ?)").run(stamp);
}

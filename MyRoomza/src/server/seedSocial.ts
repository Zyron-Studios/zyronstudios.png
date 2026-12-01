import type { DatabaseSync } from "node:sqlite";
import { demoExtraSeeds } from "@/data/demo-extras";

/**
 * FICTIONAL sample community data (reviews and comments) so the new features are visible
 * before real users exist. Everything is flagged is_demo and labelled "Sample" in the UI. Runs once, only
 * when demo residences exist, and is removed with the demo residences (reviews cascade on residence delete).
 */
const iso = (daysAgo: number) => new Date(Date.now() - daysAgo * 864e5).toISOString();

const HOST = "demo-host";
const STUDENTS = [{ id: "demo-student-1", name: "Sample Student A" }, { id: "demo-student-2", name: "Sample Student B" }];

type Seed = { res: string; author: string; rating: number; body: string; days: number };
const reviews: Seed[] = [
  { res: "demo-1", author: "Lerato M.", rating: 5, days: 12, body: "Sample review: Quiet at night, Wi-Fi held up during exams and the host answered questions quickly. Walking distance to campus." },
  { res: "demo-1", author: "Sipho N.", rating: 5, days: 40, body: "Sample review: Clean shared kitchen, fair price and the lease was explained clearly before I signed." },
  { res: "demo-1", author: "Aisha K.", rating: 4, days: 66, body: "Sample review: Great location. Hot water was slow in the mornings but it was fixed within a week." },
  { res: "demo-4", author: "Thando D.", rating: 5, days: 9, body: "Sample review: Private bathroom, secure access and a very responsive manager. Worth the higher rent near UCT." },
  { res: "demo-4", author: "Megan P.", rating: 4, days: 51, body: "Sample review: Lovely building and helpful staff. Parking is limited so I used the bus." },
  { res: "demo-6", author: "Johan V.", rating: 5, days: 20, body: "Sample review: Meals were good, the common area is great for group study and the host keeps the house tidy." },
  { res: "demo-6", author: "Naledi S.", rating: 4, days: 77, body: "Sample review: Friendly house and fair rules. Laundry queue gets long on weekends." },
  { res: "demo-2", author: "Kabelo R.", rating: 4, days: 30, body: "Sample review: Compact studio, strong security and close to the Gautrain. Street noise on Fridays." },
  { res: "demo-2", author: "Zinhle B.", rating: 3, days: 90, body: "Sample review: Good location but the lift was out of order twice during my stay." },
  { res: "demo-3", author: "Pieter L.", rating: 4, days: 25, body: "Sample review: Cheap and friendly. Shared rooms are small but meals save a lot of money." },
  { res: "demo-5", author: "Yolanda C.", rating: 3, days: 44, body: "Sample review: Okay for the price. Common room is nice, bathrooms need more frequent cleaning." },
  { res: "demo-9", author: "Ayanda Z.", rating: 5, days: 15, body: "Sample review: Five minutes from the beachfront and campus. Study area is calm and Wi-Fi is reliable." },
  { res: "demo-9", author: "Chris W.", rating: 4, days: 60, body: "Sample review: Good value and helpful housemates." },
  { res: "demo-x-1", author: "Lwazi T.", rating: 5, days: 18, body: "Sample review: Cottage-style house close to campus. Quiet, tidy and the kitchen is well stocked." },
  { res: "demo-x-4", author: "Retha J.", rating: 4, days: 33, body: "Sample review: Safe, friendly and near the library. Would stay again." },
  { res: "demo-x-9", author: "Fatima H.", rating: 5, days: 8, body: "Sample review: Great bachelor flat with proper security and fast internet." },
];
// Left without reviews on purpose: demo-7, demo-8, demo-10..13 and most extras show "New · 0 reviews".

export function seedSocialDemo(db: DatabaseSync) {
  db.exec("CREATE TABLE IF NOT EXISTS meta (key TEXT PRIMARY KEY, value TEXT)");
  if (db.prepare("SELECT 1 FROM meta WHERE key = 'demo_social_v1'").get()) return;
  const markDone = () => db.prepare("INSERT OR IGNORE INTO meta (key, value) VALUES ('demo_social_v1', ?)").run(new Date().toISOString());
  const hasDemo = db.prepare("SELECT 1 FROM residences WHERE is_demo = 1 LIMIT 1").get() || !!db.prepare("SELECT 1 FROM meta WHERE key = 'demo_seeded'").get();
  const cleared = !db.prepare("SELECT 1 FROM residences WHERE is_demo = 1 LIMIT 1").get() && db.prepare("SELECT 1 FROM meta WHERE key = 'demo_seeded'").get();
  if (!hasDemo || cleared) { markDone(); return; } // demo data was cleared on purpose: never bring it back

  const stamp = new Date().toISOString();
  // Extra demo residences
  const ins = db.prepare(`INSERT OR IGNORE INTO residences
    (id, slug, name, summary, description, accommodation_type, status, is_demo, featured, province_slug, city_slug, suburb, general_area,
     lat, lng, location_precision, amenities, bathroom, utilities_included, available_from, created_at, updated_at, published_at)
    VALUES (?, ?, ?, ?, ?, 'Student residence', 'published', 1, 0, ?, ?, ?, ?, ?, ?, 'approximate', ?, ?, NULL, ?, ?, ?, ?)`);
  const room = db.prepare("INSERT INTO room_types (residence_id, type, label, price_zar, billing_period, occupancy) VALUES (?, ?, ?, ?, 'month', ?)");
  const link = db.prepare("INSERT OR IGNORE INTO residence_institutions (residence_id, institution_slug) VALUES (?, ?)");
  demoExtraSeeds.forEach((s, n) => {
    const id = `demo-x-${n + 1}`;
    if (db.prepare("SELECT 1 FROM residences WHERE id = ?").get(id)) return;
    ins.run(id, s.slug, s.name, `Sample listing in ${s.suburb}. Demo content only, not a real residence.`,
      "This is a fictional demo listing used to show how a MyRoomza residence page will look. It does not describe a real property, is not available to rent and has no provider contact details.",
      s.province, s.city, s.suburb, `${s.suburb} area (approximate)`, s.lat, s.lng, JSON.stringify(s.amenities), s.bathroom ?? null, s.availableFrom, stamp, stamp, stamp);
    room.run(id, s.roomType, s.roomLabel, s.price, s.occupancy);
    s.institutions.forEach((x) => link.run(id, x));
  });

  // Sample accounts. They cannot sign in (invalid hash format, disabled) and exist only to own sample content.
  const user = db.prepare("INSERT OR IGNORE INTO users (id, email, password_hash, name, role, email_verified_at, disabled_at, created_at, updated_at) VALUES (?, ?, '!sample-account-cannot-sign-in', ?, ?, ?, ?, ?, ?)");
  user.run(HOST, "sample-host@demo.myroomza.invalid", "Sample Host", "provider", stamp, stamp, stamp, stamp);
  STUDENTS.forEach((s) => user.run(s.id, `${s.id}@demo.myroomza.invalid`, s.name, "student", stamp, stamp, stamp, stamp));
  // Three sample listings belong to the sample host.
  const own = db.prepare("UPDATE residences SET provider_user_id = ? WHERE id = ? AND is_demo = 1 AND provider_user_id IS NULL");
  ["demo-1", "demo-4", "demo-6"].forEach((id) => own.run(HOST, id));

  const rv = db.prepare("INSERT OR IGNORE INTO reviews (id, residence_id, direction, author_user_id, author_name, subject_user_id, rating, body, is_demo, status, created_at) VALUES (?, ?, 'student_to_host', NULL, ?, ?, ?, ?, 1, 'published', ?)");
  reviews.forEach((r, i) => {
    if (!db.prepare("SELECT 1 FROM residences WHERE id = ?").get(r.res)) return;
    const owner = db.prepare("SELECT provider_user_id AS p FROM residences WHERE id = ?").get(r.res) as { p: string | null };
    rv.run(`demo-review-${i + 1}`, r.res, r.author, owner.p, r.rating, r.body, iso(r.days));
  });

  // Hosts reviewing students (the other direction), so student profiles show reviews too.
  const hr = db.prepare("INSERT OR IGNORE INTO reviews (id, residence_id, direction, author_user_id, author_name, subject_user_id, rating, body, is_demo, status, created_at) VALUES (?, ?, 'host_to_student', ?, ?, ?, ?, ?, 1, 'published', ?)");
  hr.run("demo-hreview-1", "demo-1", HOST, "Sample H.", STUDENTS[0].id, 5, "Sample review: Paid on time, kept the room tidy and communicated clearly. Welcome back any time.", iso(21));
  hr.run("demo-hreview-2", "demo-4", HOST, "Sample H.", STUDENTS[0].id, 5, "Sample review: Respectful housemate and easy to reach.", iso(48));
  hr.run("demo-hreview-3", "demo-6", HOST, "Sample H.", STUDENTS[1].id, 4, "Sample review: Good tenant. Late with one payment but told us in advance.", iso(35));

  // Sample comments, including a host reply with no image.
  const cm = db.prepare("INSERT OR IGNORE INTO review_comments (id, review_id, author_user_id, author_name, body, image_file, is_demo, created_at) VALUES (?, ?, ?, ?, ?, NULL, 1, ?)");
  cm.run("demo-comment-1", "demo-review-1", HOST, "Sample H.", "Sample reply: Thank you for the kind words. Exam-season Wi-Fi was upgraded last term.", iso(11));
  cm.run("demo-comment-2", "demo-review-1", null, "Mpho S.", "Sample comment: Agree, the Wi-Fi was great when I visited friends there.", iso(10));
  cm.run("demo-comment-3", "demo-review-3", HOST, "Sample H.", "Sample reply: Sorry about the geyser. It has since been replaced.", iso(64));
  markDone();
}

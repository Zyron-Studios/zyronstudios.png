// Usage: node scripts/create-admin.mjs <email> <password> [name]
// Creates (or promotes) an administrator account. Run on the server; never commit credentials.
import { DatabaseSync } from "node:sqlite";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";

const [email, password, name = "Administrator"] = process.argv.slice(2);
if (!email || !password || password.length < 10) {
  console.error("Usage: node scripts/create-admin.mjs <email> <password (10+ chars)> [name]");
  process.exit(1);
}
const dataDir = process.env.DATA_DIR ?? path.join(process.cwd(), "data");
fs.mkdirSync(dataDir, { recursive: true });
const db = new DatabaseSync(process.env.DATABASE_PATH ?? path.join(dataDir, "myroomza.db"));
const exists = db.prepare("SELECT 1 FROM sqlite_master WHERE name = 'users'").get();
if (!exists) { console.error("Database is not initialised yet. Start the app once (npm run dev) and try again."); process.exit(1); }

const salt = crypto.randomBytes(16);
const hash = crypto.scryptSync(password, salt, 64, { N: 16384, r: 8, p: 1 });
const stored = `scrypt$${salt.toString("hex")}$${hash.toString("hex")}`;
const now = new Date().toISOString();
const row = db.prepare("SELECT id FROM users WHERE email = ?").get(email.toLowerCase());
if (row) {
  db.prepare("UPDATE users SET role = 'admin', password_hash = ?, updated_at = ?, email_verified_at = COALESCE(email_verified_at, ?) WHERE id = ?").run(stored, now, now, row.id);
  console.log(`Updated ${email} to admin.`);
} else {
  db.prepare("INSERT INTO users (id, email, password_hash, name, role, email_verified_at, created_at, updated_at) VALUES (?, ?, ?, ?, 'admin', ?, ?, ?)")
    .run(crypto.randomUUID(), email.toLowerCase(), stored, name, now, now, now);
  console.log(`Created admin ${email}.`);
}

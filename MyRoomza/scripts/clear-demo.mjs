// Usage: node scripts/clear-demo.mjs
// Removes all demo residences and prevents them from being re-seeded. Run before production launch.
import { DatabaseSync } from "node:sqlite";
import path from "node:path";

const dataDir = process.env.DATA_DIR ?? path.join(process.cwd(), "data");
const db = new DatabaseSync(process.env.DATABASE_PATH ?? path.join(dataDir, "myroomza.db"));
db.exec("PRAGMA foreign_keys = ON");
db.exec("CREATE TABLE IF NOT EXISTS meta (key TEXT PRIMARY KEY, value TEXT)");
const info = db.prepare("DELETE FROM residences WHERE is_demo = 1").run();
db.prepare("INSERT OR REPLACE INTO meta (key, value) VALUES ('demo_seeded', ?)").run(new Date().toISOString());
console.log(`Removed ${info.changes} demo residence(s). Demo data will not be re-seeded.`);

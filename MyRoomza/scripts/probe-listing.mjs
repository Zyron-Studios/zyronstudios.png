// Dev helper: checks whether a non-public listing leaks to anonymous visitors.
// Usage: node scripts/probe-listing.mjs <dataDir> <baseUrl>
import { DatabaseSync } from "node:sqlite";
import path from "node:path";

const [dataDir = ".e2e-data", base = "http://localhost:3300"] = process.argv.slice(2);
const db = new DatabaseSync(path.join(dataDir, "myroomza.db"));
const r = db.prepare("SELECT slug, name, status FROM residences WHERE is_demo = 0 AND status <> 'published' LIMIT 1").get();
if (!r) { console.log("no non-public listing to probe"); process.exit(0); }
for (const slug of [r.slug, "does-not-exist-xyz"]) {
  const res = await fetch(`${base}/residences/${slug}`);
  const html = await res.text();
  console.log(JSON.stringify({ slug, status: r.status, http: res.status, leaksName: slug === r.slug && html.includes(r.name), notFoundUI: html.includes("find that page"), noindex: /noindex/.test(html) }));
}

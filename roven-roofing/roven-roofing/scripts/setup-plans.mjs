#!/usr/bin/env node
/**
 * Creates the Whop product + the three plans the site sells, then writes their IDs to src/config/plans.json.
 *   WHOP_API_KEY=<key with product:create + plan:create> WHOP_ACCOUNT_ID=biz_xxx node scripts/setup-plans.mjs
 * Use WHOP_API_ORIGIN=https://sandbox-api.whop.com for sandbox testing (and set "environment" accordingly).
 */
import { readFile, writeFile } from "node:fs/promises";

const origin = process.env.WHOP_API_ORIGIN || "https://api.whop.com";
const key = process.env.WHOP_API_KEY;
const account = process.env.WHOP_ACCOUNT_ID;
if (!key || !account) {
  console.error("Set WHOP_API_KEY and WHOP_ACCOUNT_ID (biz_...)");
  process.exit(1);
}

const call = async (path, body) => {
  const res = await fetch(`${origin}/api/v1${path}`, { method: "POST", headers: { authorization: `Bearer ${key}`, "content-type": "application/json" }, body: JSON.stringify(body) });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`${path} ${res.status}: ${JSON.stringify(data)}`);
  return data;
};

const file = new URL("../src/config/plans.json", import.meta.url);
const current = JSON.parse(await readFile(file, "utf8"));

const product = await call("/products", { account_id: account, title: "ROVEN Roofing Services", description: "Roof inspections, project deposits and maintenance visits.", visibility: "visible" });
console.log("product", product.id);

const defs = [
  ["inspection", "Roof Inspection", 149],
  ["deposit", "Project Deposit", 500],
  ["maintenance", "Maintenance Visit", 299],
];
for (const [k, title, price] of defs) {
  const v = await call("/variants", { product_id: product.id, title, plan_type: "one_time", initial_price: price, currency: "usd", visibility: "visible" });
  current[k] = v.id;
  console.log(k, v.id);
}
current.productId = product.id;
current.environment = origin.includes("sandbox") ? "sandbox" : "production";
await writeFile(file, JSON.stringify(current, null, 2) + "\n");
console.log("\nWrote src/config/plans.json. Also set WHOP_PRODUCT_ID =", product.id, "as an app secret (used by Leads + final invoices).");

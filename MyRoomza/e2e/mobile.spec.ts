import { test, expect } from "@playwright/test";

test("mobile: header, menu, fixed bottom nav, no overlap with content", async ({ page }) => {
  await page.goto("/", { waitUntil: "networkidle" });
  await page.getByRole("button", { name: "Reject optional" }).click().catch(() => {});
  const nav = page.getByRole("navigation", { name: "Mobile bottom navigation" });
  await expect(nav).toBeVisible();
  for (const l of ["Home", "Explore", "Map", "Saved", "Account"]) await expect(nav.getByRole("link", { name: l })).toBeVisible();
  const vp = page.viewportSize()!;
  const box = (await nav.boundingBox())!;
  expect(Math.round(box.y + box.height)).toBe(vp.height); // fixed to the bottom
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await page.waitForTimeout(300);
  const nav2 = (await nav.boundingBox())!;
  expect(Math.round(nav2.y + nav2.height)).toBe(vp.height); // still fixed after scrolling
  // last footer line must be reachable above the bottom nav
  const last = (await page.getByText("Cookie preferences").last().boundingBox())!;
  expect(last.y + last.height).toBeLessThanOrEqual(nav2.y + 1);

  await page.evaluate(() => window.scrollTo(0, 0));
  await page.getByRole("button", { name: "Open menu" }).click();
  await expect(page.getByRole("navigation", { name: "Mobile menu" })).toBeVisible();
  await expect(page.getByRole("navigation", { name: "Mobile menu" }).locator("xpath=..").getByRole("link", { name: "List Your Residence" })).toBeVisible();
  await page.getByRole("button", { name: "Close menu" }).click();
  await expect(page.getByRole("navigation", { name: "Mobile menu" })).toHaveCount(0);
  await page.getByRole("link", { name: "Map", exact: true }).click();
  await expect(page).toHaveURL(/\/map/);
});

test("mobile: search panel, quick filters contained, province cards stack", async ({ page }) => {
  await page.goto("/", { waitUntil: "networkidle" });
  await page.getByRole("button", { name: "Reject optional" }).click().catch(() => {});
  const h1 = (await page.getByRole("heading", { level: 1 }).boundingBox())!;
  expect(h1.x).toBeGreaterThanOrEqual(0);
  expect(h1.x + h1.width).toBeLessThanOrEqual(page.viewportSize()!.width);
  const panel = (await page.getByRole("search").boundingBox())!;
  const chips = (await page.getByRole("list", { name: "Quick filters" }).boundingBox())!;
  expect(chips.x + chips.width).toBeLessThanOrEqual(panel.x + panel.width + 1); // scrolls inside its container
  const tap = await page.getByRole("button", { name: "Search", exact: true }).boundingBox();
  expect(tap!.height).toBeGreaterThanOrEqual(44);
  // touch autocomplete
  await page.getByLabel("Where").tap();
  await page.getByLabel("Where").fill("Stell");
  await page.getByRole("option", { name: /Stellenbosch/ }).first().tap();
  await page.getByRole("button", { name: "Search", exact: true }).tap();
  await expect(page).toHaveURL(/accommodation\?city=stellenbosch/);
});

test("mobile: filter drawer, list/map toggle, gallery-free detail page", async ({ page }) => {
  await page.goto("/accommodation", { waitUntil: "networkidle" });
  await page.getByRole("button", { name: "Reject optional" }).click().catch(() => {});
  await page.getByRole("button", { name: /^Filters/ }).tap();
  const dlg = page.getByRole("dialog", { name: "Filters" });
  await expect(dlg).toBeVisible();
  await dlg.getByLabel("Wi-Fi", { exact: true }).check();
  await dlg.getByRole("button", { name: "Show results" }).tap();
  await expect(page).toHaveURL(/wifi=1/);

  await page.goto("/map", { waitUntil: "networkidle" });
  await expect(page.getByRole("group", { name: "Switch between list and map" })).toBeVisible();
  await page.getByRole("button", { name: "Map", exact: true }).first().tap();
  await expect(page.locator(".leaflet-container")).toBeVisible();
  await expect(page.locator(".mr-pin, .mr-cluster").first()).toBeVisible({ timeout: 15_000 });
  await page.getByRole("button", { name: /^List/ }).tap();
  await expect(page.getByTestId("map-card").first()).toBeVisible();

  await page.goto("/residences/demo-hatfield-house", { waitUntil: "networkidle" });
  await expect(page.getByRole("link", { name: "Contact residence" }).last()).toBeVisible(); // sticky action bar
  const o = await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);
  expect(o).toBe(true);
});

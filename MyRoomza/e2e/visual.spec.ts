import { test, expect, type Page } from "@playwright/test";
import fs from "node:fs";

const shots = "e2e-screenshots";
fs.mkdirSync(shots, { recursive: true });

async function noOverflow(page: Page) {
  const o = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, iw: window.innerWidth }));
  expect(o.sw, `horizontal overflow: scrollWidth ${o.sw} > innerWidth ${o.iw}`).toBeLessThanOrEqual(o.iw);
}

const pages = ["/", "/accommodation", "/map", "/provinces", "/provinces/gauteng", "/cities/durban", "/universities", "/universities/university-of-pretoria", "/residences/demo-hatfield-house", "/how-it-works", "/faq", "/legal/terms", "/safety", "/sign-in", "/register", "/list-your-residence"];

test.describe("layout and visuals", () => {
  for (const path of pages) {
    test(`no overflow and screenshot: ${path}`, async ({ page }, info) => {
      await page.goto(path, { waitUntil: "networkidle" });
      await expect(page.locator("h1").first()).toBeVisible();
      await expect(page.getByText("Something went wrong")).toHaveCount(0);
      await noOverflow(page);
      await page.screenshot({ path: `${shots}/${info.project.name}-${path.replace(/\W+/g, "_") || "home"}.png`, fullPage: path === "/" });
    });
  }

  test("home: hero, floating nav, quick filters attached, province grid", async ({ page }, info) => {
    await page.goto("/", { waitUntil: "networkidle" });
    const mobile = info.project.name === "mobile";
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Find a place to call home");
    await expect(page.getByRole("link", { name: /^advice/i })).toHaveCount(0);
    const panel = await page.getByRole("search", { name: /search student accommodation/i }).boundingBox();
    const chips = await page.getByRole("list", { name: "Quick filters" }).boundingBox();
    expect(panel && chips).toBeTruthy();
    expect(chips!.y).toBeGreaterThanOrEqual(panel!.y);
    expect(chips!.y + chips!.height).toBeLessThanOrEqual(panel!.y + panel!.height + 1);
    expect(chips!.x).toBeGreaterThanOrEqual(panel!.x);
    expect(chips!.x + chips!.width).toBeLessThanOrEqual(panel!.x + panel!.width + 1);
    const prov = page.locator('a[href^="/provinces/"]').filter({ hasText: "Explore accommodation" });
    await expect(prov).toHaveCount(9);
    const boxes = await prov.evaluateAll((els) => els.map((e) => Math.round(e.getBoundingClientRect().height)));
    expect(new Set(boxes).size, "province cards should have equal heights").toBe(1);
    if (!mobile) {
      await expect(page.getByRole("navigation", { name: "Primary" })).toBeVisible();
      await page.evaluate(() => window.scrollTo(0, 900));
      await page.waitForTimeout(400);
      await expect(page.locator("header").first()).toBeVisible();
      await page.screenshot({ path: `${shots}/${info.project.name}-home-scrolled.png` });
    }
    await noOverflow(page);
  });
});

import { test, expect } from "@playwright/test";

// Scroll through the homepage so scroll-triggered reveals run, then confirm no section is left invisible.
test("home: every section becomes visible after scrolling", async ({ page }, info) => {
  await page.goto("/", { waitUntil: "networkidle" });
  const h = await page.evaluate(() => document.body.scrollHeight);
  for (let y = 0; y < h; y += 500) { await page.evaluate((v) => window.scrollTo(0, v), y); await page.waitForTimeout(120); }
  await page.waitForTimeout(900);
  const hidden = await page.evaluate(() => Array.from(document.querySelectorAll("main section")).filter((s) => {
    const el = s as HTMLElement; return el.offsetHeight > 80 && Array.from(el.querySelectorAll<HTMLElement>(".opacity-0")).some((c) => c.offsetHeight > 40);
  }).map((s) => s.querySelector("h2")?.textContent ?? "(untitled)"));
  expect(hidden, "sections still hidden after scrolling").toEqual([]);
  await page.screenshot({ path: `e2e-screenshots/${info.project.name}-home-after-scroll.png`, fullPage: true });
});

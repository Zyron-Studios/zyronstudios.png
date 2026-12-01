import { test, expect } from "@playwright/test";

test("institution directory: 26 universities, 50 TVET colleges, colleges without campuses render cleanly", async ({ page }) => {
  await page.goto("/universities?kind=university");
  await expect(page.getByRole("status").filter({ hasText: /institutions?$/ })).toHaveText("26 institutions");
  await page.goto("/universities?kind=tvet");
  await expect(page.getByRole("status").filter({ hasText: /institutions?$/ })).toHaveText("50 institutions");
  await page.goto("/universities?q=orbit");
  await page.getByRole("link", { name: /Orbit TVET College/ }).click();
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Orbit TVET College");
  await expect(page.getByText("No campus locations have been added")).toBeVisible();
  await expect(page.getByRole("link", { name: "Browse North West" })).toBeVisible();
  await page.goto("/universities/university-of-south-africa");
  await expect(page.getByText("Muckleneuk Ridge (main)")).toBeVisible();
});

test("health check reports ok and security headers are set", async ({ request }) => {
  const r = await request.get("/api/health");
  expect(r.status()).toBe(200);
  expect(await r.json()).toEqual({ ok: true });
  const h = (await request.get("/")).headers();
  expect(h["x-content-type-options"]).toBe("nosniff");
  expect(h["strict-transport-security"]).toContain("max-age=");
  expect(h["x-powered-by"]).toBeUndefined();
});

import { test, expect, type Page } from "@playwright/test";
import { execFileSync } from "node:child_process";
import { DatabaseSync } from "node:sqlite";
import path from "node:path";

const DATA = path.resolve(".e2e-data");
const stamp = Date.now();
const student = { name: "Test Student", email: `student${stamp}@example.test`, pw: "Student-pass-123" };
const provider = { name: "Test Provider", email: `provider${stamp}@example.test`, pw: "Provider-pass-123" };
const admin = { email: `admin${stamp}@example.test`, pw: "Admin-pass-12345" };
const PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAoAAAAKCAYAAACNMs+9AAAAFUlEQVR42mP8z8BQz0AEYBxVSF+FABJADveWkH6oAAAAAElFTkSuQmCC", "base64");
let listingSlug = "";

/** The banner only appears after hydration, so wait for it briefly instead of checking once. */
const dismissCookies = async (p: Page) => {
  const b = p.getByRole("button", { name: "Reject optional" });
  try { await b.waitFor({ state: "visible", timeout: 5000 }); await b.click(); } catch { /* already dismissed */ }
};

test.describe.configure({ mode: "serial" });

test("student journey: search, filter, detail, Map B, save, account", async ({ page }) => {
  await page.goto("/");
  await dismissCookies(page);
  // keyboard-accessible autocomplete
  const where = page.getByLabel("Where");
  await where.click(); await where.fill("Pretoria");
  await expect(page.getByRole("listbox")).toBeVisible();
  await where.press("ArrowDown"); await where.press("Enter");
  await page.getByRole("button", { name: "Search", exact: true }).click();
  await expect(page).toHaveURL(/city=pretoria/);
  await expect(page.getByRole("link", { name: "Demo Hatfield House" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Demo Braam Lofts" })).toHaveCount(0); // other city filtered out

  // filter + active chip + clear
  await page.getByLabel("Wi-Fi", { exact: true }).check();
  await page.getByRole("button", { name: "Show results" }).click();
  await expect(page).toHaveURL(/wifi=1/);
  await expect(page.getByRole("link", { name: /Remove filter/ }).first()).toBeVisible();

  // sorting
  await page.goto("/accommodation?sort=price-asc");
  const prices = await page.locator("article").evaluateAll((els) => els.map((e) => Number((e.textContent?.match(/R\s?([\d\s\u00a0]+)\s*per month/)?.[1] ?? "0").replace(/\D/g, ""))));
  expect(prices.length).toBeGreaterThan(3);
  expect([...prices].sort((a, b) => a - b)).toEqual(prices);

  // invalid range
  await page.goto("/accommodation?minPrice=9000&maxPrice=100");
  await expect(page.locator("[role=alert]:not(#__next-route-announcer__)").first()).toContainText("Minimum rent cannot be higher");

  // detail page with its own map (Map B)
  await page.goto("/accommodation?city=pretoria");
  await page.getByRole("link", { name: "Demo Hatfield House" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Demo Hatfield House");
  await expect(page.getByText("Demo listing: not a real residence")).toBeVisible();
  await expect(page.getByRole("application", { name: /location of Demo Hatfield House/ })).toBeVisible();
  await expect(page.locator(".leaflet-container .leaflet-interactive, .leaflet-container .leaflet-tile").first()).toBeVisible();
  await expect(page.getByRole("link", { name: "Back to results" })).toBeVisible();
  await expect(page.getByText("This is a demo listing. It has no provider")).toBeVisible();
  await expect(page.getByText("Not verified by MyRoomza.", { exact: true })).toBeVisible();

  // guests can like a listing; it is kept on the device and moved to the account after sign-up
  await page.getByRole("button", { name: /^Save Demo Hatfield House/ }).first().click();
  await expect(page.getByText("Saved on this device")).toBeVisible();
  await page.goto("/register?next=%2Fresidences%2Fdemo-hatfield-house");
  await page.getByLabel("Full name").fill(student.name);
  await page.getByLabel("Email").fill(student.email);
  await page.getByLabel("Password").fill(student.pw);
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page).toHaveURL(/residences\/demo-hatfield-house/);
  await expect(page.getByRole("button", { name: /^Remove Demo Hatfield House from saved/ }).first()).toBeVisible();
  await page.goto("/saved");
  await expect(page.getByRole("link", { name: "Demo Hatfield House" })).toBeVisible();
  await page.goto("/account");
  await expect(page.getByRole("heading", { name: "My account" })).toBeVisible();
  // sign out
  await page.getByRole("button", { name: /Test/ }).click();
  await page.getByRole("menuitem", { name: "Sign out" }).click();
  await expect(page.getByRole("link", { name: "Sign in" }).first()).toBeVisible();
});

test("auth: wrong password, rate-limit-safe error, password reset", async ({ page }) => {
  await page.goto("/sign-in");
  await dismissCookies(page);
  await page.getByLabel("Email").fill(student.email);
  await page.getByLabel("Password").fill("wrong-password-1");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.locator("[role=alert]:not(#__next-route-announcer__)").first()).toHaveText("Email or password is incorrect.");
  await page.goto("/forgot-password");
  await page.getByLabel("Email").fill(student.email);
  await page.getByRole("button", { name: "Send reset link" }).click();
  await expect(page.getByRole("status").filter({ hasText: "If an account exists" })).toBeVisible();
  const db = new DatabaseSync(path.join(DATA, "myroomza.db"));
  const mail = db.prepare("SELECT body FROM email_outbox WHERE to_email = ? AND subject LIKE 'Reset%' ORDER BY id DESC").get(student.email) as { body: string };
  const link = mail.body.match(/http\S+reset-password\?token=\S+/)![0];
  await page.goto(new URL(link).pathname + new URL(link).search);
  await page.getByLabel("New password").fill("New-student-pass-456");
  await page.getByRole("button", { name: "Set new password" }).click();
  await expect(page).toHaveURL(/sign-in\?reset=1/);
  await page.getByLabel("Email").fill(student.email);
  await page.getByLabel("Password").fill("New-student-pass-456");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/account/);
});

test("provider journey: onboard, create listing, photo, submit for review", async ({ page }) => {
  await page.goto("/list-your-residence");
  await dismissCookies(page);
  await page.getByRole("link", { name: "Create a provider account" }).click();
  await page.getByLabel("Full name").fill(provider.name);
  await page.getByLabel("Email").fill(provider.email);
  await page.getByLabel("Password").fill(provider.pw);
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page).toHaveURL(/provider\/onboarding/);

  // validation messages
  await page.getByRole("button", { name: "Save and continue" }).click();
  await expect(page.getByText("Enter your business or trading name.")).toBeVisible();
  await page.getByLabel(/Business or trading name/).fill("E2E Student Living");
  await page.getByLabel(/Phone/).fill("0821234567");
  await page.getByLabel(/Provider type/).selectOption("residence-operator");
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Save and continue" }).click();
  await expect(page).toHaveURL(/\/provider$/);

  await page.getByRole("button", { name: "Create your first listing" }).click();
  await expect(page).toHaveURL(/edit\?step=1/);
  await page.locator("#f-name").fill("E2E Test House");
  await page.locator("#f-description").fill("A friendly test residence close to campus with quiet study spaces and secure parking.");
  await page.getByRole("button", { name: "Save and continue" }).click();

  await expect(page).toHaveURL(/step=2/);
  await page.locator("#f-province").selectOption("gauteng");
  await page.locator("#f-city").selectOption("pretoria");
  await page.locator("#f-suburb").fill("Hatfield");
  await page.locator("#f-lat").fill("-25.7490");
  await page.locator("#f-lng").fill("28.2390");
  await page.getByLabel("University of Pretoria").check();
  await page.getByRole("button", { name: "Save and continue" }).click();

  await expect(page).toHaveURL(/step=3/);
  await page.getByRole("button", { name: "Save and continue" }).click(); // no rooms: must fail
  await expect(page.getByText("Add at least one room option.")).toBeVisible();
  await page.locator("#f-roomType0").selectOption("single");
  await page.locator("#f-price0").fill("4200");
  await page.getByRole("button", { name: "Save and continue" }).click();

  await expect(page).toHaveURL(/step=4/);
  await page.locator("#f-wifi").selectOption("yes");
  await page.locator("#f-laundry").selectOption("no");
  await page.getByRole("button", { name: "Save and continue" }).click();

  await expect(page).toHaveURL(/step=5/);
  await page.locator('input[type="file"]').setInputFiles([{ name: "room.png", mimeType: "image/png", buffer: PNG }]);
  await expect(page.getByText("Cover photo")).toBeVisible({ timeout: 20_000 });
  await page.getByRole("link", { name: "Continue" }).click();

  await expect(page).toHaveURL(/step=6/);
  await page.locator("#f-phone").fill("0821234567");
  await page.locator("#f-email").fill(provider.email);
  await page.getByRole("button", { name: "Save and continue" }).click();

  await expect(page).toHaveURL(/step=7/);
  await expect(page.getByRole("heading", { name: "E2E Test House" }).first()).toBeVisible(); // preview
  await page.getByRole("button", { name: "Submit for review" }).click();
  await expect(page.getByText("Please confirm the information is accurate.")).toBeVisible();
  await page.getByLabel(/I confirm the information/).check();
  await page.getByLabel(/I accept the Provider Agreement/).check();
  await page.getByRole("button", { name: "Submit for review" }).click();
  await expect(page).toHaveURL(/submitted=1/);
  await expect(page.getByText("Pending review").first()).toBeVisible();
  listingSlug = (await page.getByRole("link", { name: "Preview" }).first().getAttribute("href"))!.split("/").pop()!;

  // pending listing is not public
  const anon = await page.context().browser()!.newContext();
  const res = await (await anon.newPage()).goto(`/residences/${listingSlug}`.replace(/^/, "http://localhost:3200"));
  expect(res!.status()).toBe(404);
  await anon.close();
  // permissions: provider cannot open admin
  await page.goto("/admin");
  await expect(page).toHaveURL(/forbidden/);
});

test("admin journey: moderate, listing goes public, enquiry, report, audit", async ({ page, browser }) => {
  execFileSync("node", ["scripts/create-admin.mjs", admin.email, admin.pw], { env: { ...process.env, DATA_DIR: DATA } });

  // anonymous users are redirected to sign-in
  await page.goto("/admin/listings");
  await expect(page).toHaveURL(/sign-in\?next=%2Fadmin/);
  await dismissCookies(page);
  await page.getByLabel("Email").fill(admin.email);
  await page.getByLabel("Password").fill(admin.pw);
  await page.getByRole("button", { name: "Sign in" }).click();
  await page.waitForURL((u) => u.pathname.startsWith("/admin"));

  await page.goto("/admin/listings?status=pending");
  await page.getByRole("link", { name: /Review E2E Test House/ }).click();
  await page.waitForLoadState("networkidle");
  // rejecting needs a note
  await page.getByRole("button", { name: "Reject" }).click();
  await expect(page.locator("[role=alert]:not(#__next-route-announcer__)").first()).toContainText("note");
  await page.getByRole("button", { name: "Approve and publish" }).click();
  await expect(page).toHaveURL(/done=1/);

  // now public, with working contact and enquiry
  const ctx = await browser.newContext();
  const pub = await ctx.newPage();
  await pub.goto(`http://localhost:3200/residences/${listingSlug}`);
  await pub.getByRole("button", { name: "Reject optional" }).click().catch(() => {});
  await expect(pub.getByRole("heading", { level: 1 })).toHaveText("E2E Test House");
  await expect(pub.getByRole("link", { name: /Call/ })).toHaveAttribute("href", "tel:+27821234567");
  await expect(pub.getByRole("link", { name: "Email provider" })).toHaveAttribute("href", `mailto:${provider.email}`);
  await expect(pub.getByText("Facilities are listed only when the provider has stated them")).toBeVisible();
  await expect(pub.getByText("Provider states not available: Laundry")).toBeVisible();
  await pub.getByLabel("Your name").fill("Enquirer");
  await pub.getByLabel("Email").fill("enquirer@example.test");
  await pub.getByLabel("Message").fill("Is the room still available for January?");
  // A submit within 2.5s of opening the page is rejected by the anti-bot timing guard. Depending on how fast the
  // page loaded we may or may not hit it, so accept either outcome and retry once after the guard window.
  await pub.getByRole("button", { name: "Send enquiry" }).click();
  const sent = pub.getByText("Enquiry sent"), tooFast = pub.getByText(/very quick/);
  await expect(sent.or(tooFast)).toBeVisible();
  if (await tooFast.isVisible()) { await pub.waitForTimeout(2600); await pub.getByRole("button", { name: "Send enquiry" }).click(); }
  await expect(sent).toBeVisible();

  // report the listing
  await pub.getByRole("link", { name: "Report", exact: true }).click();
  await pub.getByLabel("Reason").selectOption("inaccurate");
  await pub.getByLabel("What's wrong?").fill("The price shown does not match what I was quoted.");
  await pub.getByRole("button", { name: "Submit report" }).click();
  await expect(pub.getByText("Thank you. Our team will review your report")).toBeVisible();
  await ctx.close();

  await page.goto("/admin/reports");
  await expect(page.getByTestId("report").first()).toContainText("Inaccurate or misleading information");
  await page.getByTestId("report").first().getByLabel("Status").selectOption("resolved");
  await page.getByTestId("report").first().getByRole("button", { name: "Update" }).click();
  await expect(page.getByTestId("report").first()).toContainText("resolved");

  await page.goto("/admin/audit");
  await expect(page.getByRole("rowheader", { name: "listing.approve" }).first()).toBeVisible();
  await expect(page.getByRole("rowheader", { name: "report.resolved" }).first()).toBeVisible();

  // provider sees the enquiry in their inbox
  const pctx = await browser.newContext();
  const pp = await pctx.newPage();
  await pp.goto("http://localhost:3200/sign-in?next=/provider/enquiries");
  await pp.getByLabel("Email").fill(provider.email);
  await pp.getByLabel("Password").fill(provider.pw);
  await pp.getByRole("button", { name: "Sign in" }).click();
  await expect(pp.getByText("Is the room still available for January?")).toBeVisible();
  // provider can pause a live listing, which removes it from search
  await pp.goto("/provider");
  await pp.getByRole("button", { name: "Pause" }).click();
  const r2 = await pp.request.get(`http://localhost:3200/residences/${listingSlug}`);
  expect(r2.status()).toBe(200); // owner still sees a preview
  const anon = await browser.newContext();
  expect((await anon.request.get(`http://localhost:3200/residences/${listingSlug}`)).status()).toBe(404);
  await anon.close(); await pctx.close();
});

test("map A: markers cluster, list and markers stay in sync", async ({ page }) => {
  await page.goto("/map");
  await dismissCookies(page);
  await expect(page.locator(".mr-pin, .mr-cluster").first()).toBeVisible({ timeout: 15_000 });
  const cards = page.getByTestId("map-card");
  expect(await cards.count()).toBeGreaterThan(5);
  await cards.first().click(); // selecting a card highlights its marker
  await expect(page.locator(".mr-pin-active")).toHaveCount(1, { timeout: 10_000 });
  await page.goto("/map?city=durban");
  await expect(page.getByTestId("map-card")).toHaveCount(2);
});

test("cookie preferences can be saved and changed", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Manage preferences" }).click();
  await page.getByLabel(/Analytics/).check();
  await page.getByRole("button", { name: "Save choices" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem("myroomza:cookie-consent:v1")!).analytics)).toBe(true);
  await page.reload();
  await expect(page.getByRole("dialog")).toHaveCount(0); // choice persisted
  await page.getByRole("button", { name: "Cookie preferences" }).click();
  await page.getByLabel(/Analytics/).uncheck();
  await page.getByRole("button", { name: "Save choices" }).click();
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem("myroomza:cookie-consent:v1")!).analytics)).toBe(false);
});

test("no nav link leads to an unfinished page", async ({ page }) => {
  const hrefs = new Set<string>();
  for (const start of ["/", "/accommodation"]) {
    await page.goto(start);
    for (const h of await page.locator("a[href^='/']").evaluateAll((a) => a.map((x) => (x as HTMLAnchorElement).getAttribute("href")!))) hrefs.add(h.split("#")[0]);
  }
  for (const h of hrefs) {
    if (!h || h.startsWith("/api")) continue;
    const r = await page.request.get(h);
    expect(r.status(), `${h} should not be 404/500`).toBeLessThan(400);
    expect(await r.text(), `${h} must not be a placeholder`).not.toMatch(/planned for Phase/);
  }
  expect(hrefs.has("/advice")).toBe(false);
});

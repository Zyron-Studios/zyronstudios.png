import { test, expect, type Page } from "@playwright/test";

const DEMO = "http://localhost:3201";
const SQUAT_EMAIL = "demo-google-student@example.com"; // the address the labelled demo "Google" account uses
const SQUAT_PW = "Squatter-pass-123";

const dismiss = async (p: Page) => {
  const b = p.getByRole("button", { name: "Reject optional" });
  try { await b.waitFor({ state: "visible", timeout: 5000 }); await b.click(); } catch { /* none */ }
};

test("production without keys: Google button explains it isn't switched on", async ({ page }) => {
  await page.goto("/api/auth/google");
  await expect(page).toHaveURL(/sign-in\?error=oauth-not-configured&provider=google/);
  await expect(page.getByText("Sign in with Google isn't switched on for this site yet.")).toBeVisible();
});

test("sign-in page never echoes text from the URL", async ({ page }) => {
  await page.goto("/sign-in?error=oauth-failed&reason=unverified&detail=Call%200800%20123%20to%20recover");
  await expect(page.getByText("The sign-in could not be verified.")).toBeVisible();
  await expect(page.getByText(/Call 0800/)).toHaveCount(0);
  await page.goto("/sign-in?error=oauth-failed&reason=Call%200800%20now");
  await expect(page.getByText(/Call 0800/)).toHaveCount(0);
  await expect(page.getByText("We couldn't complete that sign-in. Please try again.")).toBeVisible();
});

test("pre-account takeover: a squatter's password stops working once the real owner signs in with Google", async ({ browser }) => {
  // 1. Squatter registers the victim's address with their own password and never verifies it.
  const sq = await (await browser.newContext()).newPage();
  await sq.goto(`${DEMO}/register`);
  await dismiss(sq);
  await sq.getByLabel("Full name").fill("Squatter");
  await sq.getByLabel("Email").fill(SQUAT_EMAIL);
  await sq.getByLabel("Password").fill(SQUAT_PW);
  await sq.getByRole("checkbox").first().check();
  await sq.getByRole("button", { name: "Create account" }).click();
  await sq.waitForURL((u) => !u.pathname.startsWith("/register"));

  // 2. The real owner signs in with (demo) Google for the same address.
  const owner = await (await browser.newContext()).newPage();
  await owner.goto(`${DEMO}/api/auth/google`);
  await expect(owner).toHaveURL(/\/auth\/demo/);
  await dismiss(owner);
  await owner.getByRole("button", { name: /Continue as Demo Student/ }).click();
  await owner.waitForURL((u) => !u.pathname.startsWith("/auth"));

  // 3. The squatter's existing session is gone and their password no longer signs in.
  const me = await sq.request.get(`${DEMO}/api/me`);
  expect((await me.json()).user).toBeNull();
  await sq.goto(`${DEMO}/sign-in`);
  await sq.getByLabel("Email").fill(SQUAT_EMAIL);
  await sq.getByLabel("Password").fill(SQUAT_PW);
  await sq.getByRole("button", { name: "Sign in" }).click();
  await expect(sq.getByText("Email or password is incorrect.")).toBeVisible();
});

import { defineConfig, devices } from "@playwright/test";

const PORT = 3200;
/** Second server with the labelled demo sign-in switched on, to test account linking without real Google/Apple keys. */
export const OAUTH_DEMO_PORT = 3201;
export const E2E_DATA_DIR = ".e2e-data";

export default defineConfig({
  testDir: "./e2e",
  timeout: 60_000,
  expect: { timeout: 10_000 },
  fullyParallel: false,
  workers: 1,
  reporter: [["list"]],
  outputDir: "test-results",
  use: { baseURL: `http://localhost:${PORT}`, trace: "retain-on-failure" },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 900 } }, testIgnore: /mobile\.spec\.ts/ },
    { name: "mobile", use: { ...devices["Pixel 7"], browserName: "chromium" }, testMatch: /(visual|mobile|scrolled)\.spec\.ts/ },
  ],
  webServer: [
    {
      command: `npx next start -p ${PORT}`,
      url: `http://localhost:${PORT}`,
      reuseExistingServer: false,
      timeout: 120_000,
      env: { DATA_DIR: E2E_DATA_DIR, NODE_ENV: "production", NEXT_PUBLIC_SITE_URL: `http://localhost:${PORT}` },
    },
    {
      command: `npx next start -p ${OAUTH_DEMO_PORT}`,
      url: `http://localhost:${OAUTH_DEMO_PORT}`,
      reuseExistingServer: false,
      timeout: 120_000,
      env: { DATA_DIR: ".e2e-data-oauth", NODE_ENV: "production", OAUTH_DEMO: "1", NEXT_PUBLIC_SITE_URL: `http://localhost:${OAUTH_DEMO_PORT}` },
    },
  ],
});

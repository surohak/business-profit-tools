import { defineConfig, devices } from "@playwright/test";

// E2E against a local production build (build the app first). No ANTHROPIC_API_KEY and no
// DATABASE_URL locally, so the real fallback paths run; AI answers are replayed from
// tests/fixtures (recorded from the live site) where a test needs them.
// Set E2E_BASE_URL to run the same suite against a deployed site.
const PORT = 3124;

export default defineConfig({
  testDir: "tests/e2e",
  timeout: 30_000,
  fullyParallel: true,
  workers: 2,
  reporter: [["list"]],
  use: {
    baseURL: process.env.E2E_BASE_URL ?? `http://localhost:${PORT}`,
    channel: "chrome", // the installed Chrome, no browser download
    trace: "retain-on-failure",
    locale: "ru-RU",
  },
  projects: [
    { name: "desktop", use: { viewport: { width: 1440, height: 900 } } },
    {
      name: "phone",
      testIgnore: /api\.spec/,
      use: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 3, userAgent: devices["iPhone 13"].userAgent },
    },
  ],
  webServer: process.env.E2E_BASE_URL
    ? undefined
    : {
        command: `npx next start -p ${PORT}`,
        url: `http://localhost:${PORT}`,
        reuseExistingServer: false,
        env: { ANTHROPIC_API_KEY: "", DATABASE_URL: "" },
      },
});

import { defineConfig, devices } from "@playwright/test";

/**
 * Browser E2E (BUILD_ROADMAP §4). Runs against the production build with a
 * fresh development-fixture database. E2E-only secrets below are generated for
 * this run and are not used anywhere else.
 */
const PORT = process.env.E2E_PORT ?? "3200";
export const E2E_ADMIN_PASSWORD = "e2e-admin-password-not-a-secret";

export default defineConfig({
  testDir: "tests/e2e",
  timeout: 60_000,
  fullyParallel: false,
  workers: 1, // one PGlite database → serial
  retries: 0,
  reporter: [["list"]],
  use: { baseURL: `http://localhost:${PORT}`, trace: "retain-on-failure" },
  projects: [
    { name: "mobile", use: { ...devices["Pixel 7"] } },
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
  ],
  webServer: {
    command: "node scripts/e2e-server.mjs",
    url: `http://localhost:${PORT}/`,
    timeout: 180_000,
    reuseExistingServer: false,
    env: {
      APP_ENV: "development",
      E2E_PORT: PORT,
      DATABASE_URL: "pglite://.data/e2e",
      ADMIN_DEV_PASSWORD: E2E_ADMIN_PASSWORD,
      ADMIN_SESSION_SECRET: "e2e-session-secret-e2e-session-secret-0000",
      CRON_SECRET: "e2e-cron-secret-0000",
      NEXT_PUBLIC_SITE_URL: `http://localhost:${PORT}`,
      // CI's build job sets fake "probe" secrets so the client-bundle secret scan can
      // look for them. They are not real credentials, so the E2E server must not use
      // them: a fake Turnstile secret makes every form submission fail verification.
      // Empty = unset (env schema), which development treats as "skip / not configured".
      TURNSTILE_SECRET_KEY: "",
      RESEND_API_KEY: "",
      RAZORPAY_KEY_SECRET: "",
      RAZORPAY_WEBHOOK_SECRET: "",
    },
  },
});

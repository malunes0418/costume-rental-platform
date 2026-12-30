import { defineConfig, devices } from "@playwright/test";
import path from "path";

const repoRoot = path.resolve(__dirname, "../..");
const e2eDb = process.env.E2E_DB_NAME || "costume_rental_e2e";
const apiOrigin = process.env.E2E_API_URL || "http://localhost:4000";
const webOrigin = process.env.E2E_WEB_URL || "http://localhost:3000";
const payMongoOrigin = process.env.E2E_PAYMONGO_URL || "http://localhost:4010";
const isCI = !!process.env.CI;

export default defineConfig({
  testDir: "./e2e",
  globalSetup: "./e2e/global-setup.ts",
  fullyParallel: false,
  workers: 1,
  retries: isCI ? 1 : 0,
  timeout: 60_000,
  expect: { timeout: 10_000 },
  reporter: isCI ? [["github"], ["html", { open: "never" }]] : [["list"]],
  use: {
    baseURL: webOrigin,
    // Use a browser that is already on the machine instead of the one Playwright downloads.
    launchOptions: { executablePath: process.env.E2E_CHROMIUM_PATH || undefined },
    trace: "on-first-retry",
    screenshot: "only-on-failure",
    video: "retain-on-failure"
  },
  webServer: isCI
    ? undefined
    : [
        {
          command: "node apps/web/e2e/fixtures/fake-paymongo.mjs",
          cwd: repoRoot,
          url: `${payMongoOrigin}/_test/refunds`,
          reuseExistingServer: false,
          env: { ...process.env, FAKE_PAYMONGO_PORT: new URL(payMongoOrigin).port }
        },
        {
          command: "node apps/backend/seed_scripts/reset-e2e-db.mjs && npm --workspace backend run dev",
          cwd: repoRoot,
          url: `${apiOrigin}/health`,
          reuseExistingServer: false,
          timeout: 120_000,
          env: {
            ...process.env,
            DB_NAME: e2eDb,
            E2E_DB_NAME: e2eDb,
            E2E_ENSURE_DB_ONLY: "1",
            PORT: "4000",
            FRONTEND_BASE_URL: webOrigin,
            // Seeded people have made-up addresses, so no test may reach a real mail server.
            EMAIL_HOST: "127.0.0.1",
            EMAIL_PORT: "9",
            // Always the local stand-in, never a real key from .env.
            PAYMONGO_BASE_URL: payMongoOrigin,
            PAYMONGO_SECRET_KEY: "sk_test_local_stand_in",
            PAYMONGO_WEBHOOK_SECRET: "whsk_local_stand_in"
          }
        },
        {
          command: "npm --workspace web run dev",
          cwd: repoRoot,
          url: webOrigin,
          reuseExistingServer: false,
          timeout: 120_000,
          env: {
            ...process.env,
            NEXT_PUBLIC_API_URL: apiOrigin
          }
        }
      ],
  projects: [
    { name: "setup", testMatch: /auth\.setup\.ts/ },
    {
      name: "chromium",
      dependencies: ["setup"],
      testMatch: /specs\/.*\.spec\.ts/,
      use: {
        ...devices["Desktop Chrome"],
        storageState: "e2e/.auth/renter.json"
      }
    }
  ]
});

import { defineConfig, devices } from "@playwright/test";

const PORT = 3100;
const MOCK_URL = "http://127.0.0.1:54321";

// Tests run against a production build served locally, with Supabase replaced
// by e2e/mock-supabase.mjs (see scripts/e2e.sh, which starts the mock, builds
// and runs this config).
export default defineConfig({
  testDir: "./e2e/specs",
  globalSetup: "./e2e/global-setup.ts",
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  reporter: [["list"]],
  timeout: 60_000,
  expect: { timeout: 10_000 },
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: {
    command: `npx next start -p ${PORT}`,
    url: `http://localhost:${PORT}/contact`,
    reuseExistingServer: !process.env.CI,
    timeout: 60_000,
    env: {
      NEXT_PUBLIC_SUPABASE_URL: MOCK_URL,
      NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "sb_publishable_mock",
      SUPABASE_SECRET_KEY: "sb_secret_mock",
      NEXT_PUBLIC_APP_URL: `http://localhost:${PORT}`,
    },
  },
});

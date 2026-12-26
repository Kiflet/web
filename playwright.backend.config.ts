import { defineConfig, devices } from "@playwright/test";

// The pages on a real backend with its demo company (README.md, "Against the
// backend"), on the production build: `pnpm build` first.
const api = process.env.API_INTERNAL_URL ?? "http://localhost:8080";
const web = "http://127.0.0.1:3111";

export default defineConfig({
  testDir: "tests/backend",
  // Its own, so that it can run beside the other tests.
  outputDir: "test-results-backend",
  // One after another: they share the company's loads, and one address's limits.
  workers: 1,
  forbidOnly: Boolean(process.env.CI),
  reporter: process.env.CI ? [["github"], ["html", { open: "never" }]] : "line",
  use: {
    ...devices["Pixel 7"],
    viewport: { width: 360, height: 740 },
    baseURL: "http://127.0.0.1:3110",
    trace: "retain-on-failure",
  },
  webServer: [
    {
      command: "node scripts/start.mjs",
      url: `${web}/healthz`,
      env: { PORT: "3111", HOSTNAME: "127.0.0.1", API_INTERNAL_URL: api },
      reuseExistingServer: false,
    },
    {
      command: "node tests/backend/front.mjs",
      url: "http://127.0.0.1:3110/api/v1/driver/config",
      env: { PORT: "3110", WEB_URL: web, API_INTERNAL_URL: api },
      reuseExistingServer: false,
    },
  ],
});

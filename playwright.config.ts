import { defineConfig, devices } from "@playwright/test";

const start = (port: number, env: Record<string, string> = {}) => ({
  command: "node scripts/start.mjs",
  url: `http://127.0.0.1:${port}/healthz`,
  env: { PORT: String(port), HOSTNAME: "127.0.0.1", ...env },
  reuseExistingServer: false,
});

// Nothing answers there: these tests have no backend.
const away = { API_INTERNAL_URL: "http://127.0.0.1:1" };

// Against the production build: `pnpm build` first.
export default defineConfig({
  testDir: "tests",
  // These need a backend (playwright.backend.config.ts).
  testIgnore: "backend/**",
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  reporter: process.env.CI ? [["github"], ["html", { open: "never" }]] : "line",
  use: { baseURL: "http://127.0.0.1:3100", trace: "retain-on-failure" },
  projects: [
    {
      name: "computer",
      use: { ...devices["Desktop Chrome"], viewport: { width: 1366, height: 900 } },
    },
    {
      name: "phone",
      use: { ...devices["Pixel 7"], viewport: { width: 360, height: 740 } },
    },
  ],
  webServer: [
    start(3100, { DEV_PAGES: "1", ...away }),
    // As production runs it, with no sample pages, while the backend is away.
    start(3101, away),
    // With the platform's own map.
    start(3102, { DEV_PAGES: "1", MAP_TILES: "on", ...away }),
  ],
});

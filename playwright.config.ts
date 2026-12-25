import { defineConfig } from "@playwright/test";
const live = process.env.BASE_URL;
export default defineConfig({
  testDir: "tests/e2e", fullyParallel: true, workers: 5, timeout: 30_000, retries: 0, reporter: [["list"]],
  use: { baseURL: live ?? "http://localhost:3111", browserName: "chromium", screenshot: "only-on-failure" },
  projects: [
    { name: "phone", use: { viewport: { width: 375, height: 812 } } },
    { name: "desktop", use: { viewport: { width: 1280, height: 900 } } },
  ],
  webServer: live ? undefined : { command: "npx next start -p 3111", url: "http://localhost:3111/api/health", reuseExistingServer: false },
});

import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "./tests/e2e",
  use: { baseURL: "http://127.0.0.1:3100", viewport: { width: 375, height: 812 }, trace: "retain-on-failure" },
  webServer: { command: "pnpm dev --port 3100", url: "http://127.0.0.1:3100", reuseExistingServer: !process.env.CI },
});

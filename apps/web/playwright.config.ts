import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "./e2e",
  timeout: 60_000,
  use: { baseURL: "http://localhost:3300" },
  webServer: {
    command: "npm run dev -- --port 3300",
    url: "http://localhost:3300/api/auth/get-session",
    reuseExistingServer: true,
    timeout: 120_000,
  },
});

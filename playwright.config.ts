import { defineConfig } from "@playwright/test";
const baseURL = "http://127.0.0.1:3108";
export default defineConfig({
  testDir: "tests/e2e",
  use: {
    baseURL,
    locale: "ru-RU",
    screenshot: "only-on-failure",
    trace: "retain-on-failure",
    launchOptions: { executablePath: process.env.CHROMIUM_PATH },
  },
  webServer: {
    command: "pnpm dev --hostname 127.0.0.1 --port 3108",
    url: baseURL,
    reuseExistingServer: !process.env.CI,
  },
});

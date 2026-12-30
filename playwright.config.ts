import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "e2e",
  testMatch: "*.pw.ts",
  timeout: 35000,
  expect: { timeout: 4500 },
  use: {
    baseURL: "http://127.0.0.1:4173",
    viewport: { width: 390, height: 844 },
    screenshot: "only-on-failure",
  },
  webServer: {
    command: "npm run preview -- --host 127.0.0.1",
    url: "http://127.0.0.1:4173",
    reuseExistingServer: true,
  },
  projects: [
    {
      name: "Chromium",
      use: {
        browserName: "chromium",
        launchOptions: { executablePath: process.env.CHROME_BIN },
      },
    },
    {
      name: "WebKit",
      use: {
        browserName: "webkit",
        launchOptions: { executablePath: process.env.WEBKIT_BIN },
      },
    },
  ],
});

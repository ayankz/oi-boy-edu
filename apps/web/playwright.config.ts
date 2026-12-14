import { defineConfig } from "@playwright/test";

const baseURL = `http://127.0.0.1:${process.env.VISUAL_PORT || "3100"}`;

export default defineConfig({
  testDir: "./visual-tests",
  testMatch: "**/*.visual.ts",
  snapshotPathTemplate: process.env.VISUAL_CANDIDATES === "1"
    ? "{testDir}/candidates/{arg}-{projectName}-{platform}{ext}"
    : "{testDir}/{testFilePath}-snapshots/{arg}-{projectName}-{platform}{ext}",
  fullyParallel: false,
  workers: 1,
  updateSnapshots: "none",
  // CI checks interactions on Linux; approved visual baselines are still pending.
  ignoreSnapshots: process.env.VISUAL_FUNCTIONAL_ONLY === "1",
  reporter: [["list"], ["html", { open: "never" }]],
  use: {
    baseURL,
    browserName: "chromium",
    deviceScaleFactor: 1,
    screenshot: "only-on-failure",
  },
  expect: { toHaveScreenshot: { animations: "disabled" } },
  projects: [
    { name: "desktop", use: { viewport: { width: 1440, height: 1024 } } },
    { name: "tablet", use: { viewport: { width: 768, height: 1024 } } },
    { name: "mobile", use: { viewport: { width: 390, height: 844 } } },
  ],
  webServer: {
    command: "node visual-tests/server.mjs",
    url: `${baseURL}/login`,
    reuseExistingServer: false,
    timeout: 120_000,
    gracefulShutdown: { signal: "SIGTERM", timeout: 10_000 },
  },
});

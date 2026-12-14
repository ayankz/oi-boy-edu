import { expect, test } from "@playwright/test";
import { existsSync } from "node:fs";

for (const screen of [
  { name: "login", path: "/login", heading: /step back/i, authenticated: false },
  { name: "catalog", path: "/courses", heading: /all courses/i, authenticated: true },
  { name: "course-overview", path: "/courses/grammar-foundations", heading: /grammar foundations/i, authenticated: true },
]) test(`${screen.name} layout`, async ({ page, context }, testInfo) => {
  if (screen.authenticated) await context.addCookies([{ name: "visual-session", value: "fixture", url: "http://127.0.0.1:3100" }]);
  await page.goto(screen.path);
  await expect(page.getByRole("heading", { name: screen.heading }).first()).toBeVisible();
  await page.evaluate(async () => {
    for (const image of document.images) image.loading = "eager";
    await document.fonts.ready;
    await Promise.all(Array.from(document.images, image => image.decode()));
  });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);

  // Playwright otherwise writes missing snapshots even during a normal test run.
  // Candidate creation is an explicit review operation.
  if (!testInfo.project.ignoreSnapshots && (testInfo.config.updateSnapshots === "missing" || testInfo.config.updateSnapshots === "none")) {
    expect(existsSync(testInfo.snapshotPath(`${screen.name}.png`)), "Baseline missing; explicitly generate and review a candidate").toBe(true);
  }
  await expect(page).toHaveScreenshot(`${screen.name}.png`, { fullPage: true });
});

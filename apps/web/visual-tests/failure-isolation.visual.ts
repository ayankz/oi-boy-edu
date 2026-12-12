import { test, expect } from "@playwright/test";

test("malformed lesson direct routes show a controlled state without exercise UI", async ({ page, context, baseURL }, info) => {
  await context.addCookies([{ name: "visual-session", value: "fixture", url: baseURL! }]);
  const errors: string[] = [];
  page.on("pageerror", error => errors.push(error.message));
  for (const path of [
    "/courses/grammar-foundations/getting-started/unavailable",
    "/studio/grammar-foundations/getting-started/unavailable/practice",
    "/studio/grammar-foundations/getting-started/unavailable/quiz",
  ]) {
    await page.goto(path);
    await page.evaluate(() => document.fonts.ready);
    await expect(page.getByRole("status")).toHaveText("Lesson temporarily unavailable");
    await expect(page.locator("iframe")).toHaveCount(0);
    await expect(page.getByRole("button", { name: /check|submit|complete/i })).toHaveCount(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  }
  expect(errors).toEqual([]);
  await info.attach("unavailable-lesson", { body: await page.screenshot({ fullPage: true, animations: "disabled" }), contentType: "image/png" });
});

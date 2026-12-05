import { test, expect } from "@playwright/test";

test("guest guard, catalog, course, module, lesson and Studio navigation remain connected", async ({ page, context, baseURL }, info) => {
  test.setTimeout(60_000);
  const errors: string[] = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.goto("/");
  await expect(page).toHaveURL(/\/login$/);

  await context.addCookies([{ name: "visual-session", value: "fixture", url: baseURL! }]);
  await page.goto("/");
  await expect(page.getByRole("heading", { name: /Welcome/ })).toBeVisible();
  const account = page.locator('summary[aria-label^="Account menu"]');
  await account.click();
  await expect(page.getByRole("button", { name: "Logout", exact: true })).toBeVisible();
  await account.press("Escape");
  await expect(account.locator("..")).toHaveJSProperty("open", false);
  if (info.project.name === "mobile") {
    const navigation = page.locator('summary[aria-label="Main navigation"]');
    await navigation.click();
    await expect(page.getByRole("link", { name: "Courses", exact: true })).toBeVisible();
    await navigation.press("Escape");
  }
  await page.getByRole("link", { name: "Explore Courses", exact: true }).first().click();
  await expect(page).toHaveURL(/\/courses$/);
  const search = page.getByRole("searchbox", { name: "Search courses and lessons" });
  await search.fill("Everyday Phrases");
  await expect(page.getByRole("region", { name: "Course list" }).locator("article")).toHaveCount(1);
  await search.fill("");
  await page.getByRole("button", { name: "Not started", exact: true }).click();
  await expect(page.getByRole("region", { name: "Course list" }).locator("article")).toHaveCount(3);
  await page.getByRole("link", { name: "Start Course: Grammar Foundations", exact: true }).click();
  await expect(page).toHaveURL(/\/courses\/grammar-foundations$/, { timeout: 15_000 });
  await page.getByRole("link", { name: "Start Lesson", exact: true }).first().click();
  await expect(page).toHaveURL(/\/courses\/grammar-foundations\/getting-started\/introductions$/);
  await expect(page.getByRole("heading", { name: "Unit 01 — Introductions", exact: true })).toBeVisible();
  await page.getByRole("navigation", { name: "Breadcrumb" }).getByRole("link", { name: "Getting Started" }).click();
  await expect(page).toHaveURL(/\/courses\/grammar-foundations\/getting-started$/);
  await expect(page.getByRole("heading", { name: "Lessons", exact: true })).toBeVisible();
  await page.getByRole("link", { name: "Unit 01 — Introductions", exact: true }).click();
  await expect(page).toHaveURL(/\/courses\/grammar-foundations\/getting-started\/introductions$/);
  await page.getByRole("link", { name: "Practice", exact: true }).click();
  await expect(page).toHaveURL(/\/studio\/.*\/practice$/);
  await expect(page.getByRole("button", { name: "Check answer" })).toBeVisible();
  await page.getByRole("link", { name: "Back to Lesson", exact: true }).click();
  await expect(page).toHaveURL(/\/courses\/grammar-foundations\/getting-started\/introductions$/);
  await page.getByRole("navigation", { name: "Breadcrumb" }).getByRole("link", { name: "Getting Started" }).click();
  await expect(page).toHaveURL(/\/courses\/grammar-foundations\/getting-started$/);
  await page.getByRole("link", { name: "Unit 02 — Everyday Phrases", exact: true }).click();
  await expect(page).toHaveURL(/\/courses\/grammar-foundations\/getting-started\/everyday-phrases$/);
  await expect(page.getByRole("heading", { name: "Unit 02 — Everyday Phrases", exact: true })).toBeVisible();
  await page.getByRole("link", { name: "Quiz", exact: true }).click();
  await expect(page).toHaveURL(/\/studio\/.*\/quiz$/);
  await expect(page.getByRole("button", { name: "Submit quiz", exact: true })).toBeDisabled();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  expect(errors).toEqual([]);
});

import { test, expect } from "@playwright/test";
import type { Page } from "@playwright/test";

async function ready(page: Page) {
  await page.evaluate(async () => { await document.fonts.ready; window.scrollTo(0, 0); });
  for (const image of await page.locator("img:visible").all()) {
    await expect(image).toHaveJSProperty("complete", true);
    await expect(image).not.toHaveJSProperty("naturalWidth", 0);
  }
}
test.beforeEach(async ({ context, baseURL }) => {
  await context.addCookies([{ name: "visual-session", value: "fixture", url: baseURL! }]);
});

test("returning Dashboard has an 8+4 layout and a compact resume card without Learning Plan", async ({ page }, info) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Welcome back, Alex!" })).toBeVisible();
  await expect(page.getByRole("region", { name: "My Courses", exact: true })).toBeVisible();
  await expect(page.getByRole("region", { name: "Learning Progress", exact: true })).toBeVisible();
  const explore = page.getByRole("link", { name: "Explore Courses", exact: true });
  await expect(explore).toHaveAttribute("href", "/courses");
  await expect(explore.locator("svg, img, [aria-hidden]")).toHaveCount(0);
  await expect(page.getByRole("heading", { name: /Learning Plan|Daily Goal|Learning Week/ })).toHaveCount(0);
  await expect(page.getByRole("button", { name: /Edit Plan|Create Plan/ })).toHaveCount(0);
  const resume = page.getByRole("region", { name: "Continue Learning", exact: true });
  await expect(resume.locator("img")).toHaveCount(0);
  await expect(resume.getByRole("link", { name: /Resume Lesson/ })).toBeVisible();
  await ready(page);
  expect((await resume.boundingBox())!.height).toBeLessThan(220);
  const main = (await page.locator(".dashboard-main").boundingBox())!;
  const side = (await page.locator(".dashboard-secondary").boundingBox())!;
  if (info.project.name === "desktop") {
    expect(Math.abs(main.width / side.width - 2)).toBeLessThan(0.02);
    expect(main.y).toBe(side.y);
  } else {
    expect(side.y).toBeGreaterThanOrEqual(main.y + main.height);
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await expect(page).toHaveScreenshot("dashboard.png", { fullPage: true });
});

test("each started course has its own completion ring and in-progress counts", async ({ page }) => {
  await page.goto("/");
  const courses = page.getByRole("region", { name: "My Courses", exact: true });
  const progress = page.getByRole("region", { name: "Learning Progress", exact: true });
  await expect(courses.getByRole("listitem")).toHaveCount(2);
  await expect(progress.getByRole("img")).toHaveCount(2);
  await expect(progress.getByRole("img", { name: "33% complete: 1 completed, 2 in progress, 0 not started", exact: true })).toBeVisible();
  await expect(progress.getByRole("img", { name: "0% complete: 0 completed, 1 in progress, 0 not started", exact: true })).toBeVisible();
  await expect(progress.getByText(/^●\s*In progress$/)).toHaveCount(2);
  await expect(progress.getByText("Started", { exact: true })).toHaveCount(0);
  await expect(courses.getByRole("heading", { name: "Vocabulary Studio" })).toHaveCount(0);
});

test("completed courses remain visible at 100% without a resume action", async ({ page, context, baseURL }) => {
  await context.addCookies([{ name: "visual-dashboard-case", value: "complete", url: baseURL! }]);
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Welcome back, Alex!" })).toBeVisible();
  const courses = page.getByRole("region", { name: "My Courses", exact: true });
  await expect(courses.getByRole("listitem")).toHaveCount(2);
  await expect(courses.getByRole("link", { name: "View Course", exact: true })).toHaveCount(2);
  const progress = page.getByRole("region", { name: "Learning Progress", exact: true });
  await expect(progress.getByRole("img", { name: /^100% complete:/ })).toHaveCount(2);
  await expect(page.getByRole("region", { name: "Continue Learning", exact: true })).toHaveCount(0);
});

test("new learners see the full catalog and choose a course themselves", async ({ page, context, baseURL }) => {
  await context.addCookies([{ name: "visual-dashboard-case", value: "empty", url: baseURL! }]);
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Welcome, Alex!", exact: true })).toBeVisible();
  const catalog = page.getByRole("region", { name: "Available Courses", exact: true });
  await expect(catalog.getByRole("article")).toHaveCount(3);
  for (const title of ["Grammar Foundations", "Everyday Conversation", "Vocabulary Studio"]) {
    await expect(catalog.getByRole("heading", { name: title, exact: true })).toBeVisible();
  }
  await expect(catalog.getByRole("link", { name: "Start Course: Grammar Foundations", exact: true })).toHaveAttribute("href", "/courses/grammar-foundations");
  await expect(page.getByRole("heading", { name: /Continue Learning|Start Learning|My Courses|Learning Progress/ })).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Explore Courses", exact: true })).toHaveCount(0);
  await expect(page.locator(".dashboard-secondary")).toHaveCount(0);
  await ready(page);
  const container = (await page.locator(".learning-dashboard").boundingBox())!;
  expect(Math.abs((await catalog.boundingBox())!.width - container.width)).toBeLessThan(1);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await expect(page).toHaveScreenshot("dashboard-new-user.png", { fullPage: true });
  await catalog.getByRole("link", { name: "Start Course: Grammar Foundations", exact: true }).click();
  await expect(page).toHaveURL(/\/courses\/grammar-foundations$/);
});

test("dependency failures are not treated as empty Progress or an empty catalog", async ({ page, context, baseURL }) => {
  await context.addCookies([{ name: "visual-dashboard-case", value: "progress-error", url: baseURL! }]);
  await page.goto("/");
  await expect(page.getByRole("alert").filter({ hasText: "Progress unavailable" })).toHaveText("Progress unavailable. Refresh to retry; completion is not shown as zero.");
  await expect(page.getByRole("heading", { name: /Available Courses|My Courses|Learning Progress/ })).toHaveCount(0);
  await context.addCookies([{ name: "visual-dashboard-case", value: "catalog-error", url: baseURL! }]);
  await page.reload();
  await expect(page.getByRole("alert").filter({ hasText: "Published courses could not be loaded" })).toHaveText("Published courses could not be loaded. Refresh to retry.");
  await expect(page.getByRole("region", { name: "My Courses", exact: true })).toContainText("Your courses are unavailable");
  await expect(page.getByRole("region", { name: "Learning Progress", exact: true }).getByRole("img")).toHaveCount(0);
  await context.addCookies([{ name: "visual-dashboard-case", value: "empty-catalog-error", url: baseURL! }]);
  await page.reload();
  await expect(page.getByRole("region", { name: "Available Courses", exact: true })).toContainText("Published courses could not be loaded");
  await expect(page.getByText("No courses are published yet.", { exact: true })).toHaveCount(0);
});

test("returning focus switches from course discovery to fresh personal Progress", async ({ page, context, baseURL }) => {
  await context.addCookies([{ name: "visual-dashboard-case", value: "empty", url: baseURL! }]);
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Available Courses", exact: true })).toBeVisible();
  // Exercise a hydrated control before refreshing Progress on a foreground transition.
  await page.getByLabel("Account menu for Alex Student", { exact: true }).click();
  await page.keyboard.press("Escape");
  const otherTab = await context.newPage();
  await context.addCookies([{ name: "visual-dashboard-case", value: "saved", url: baseURL! }]);
  await page.bringToFront();
  // Headless Chromium does not consistently emit OS window-focus events.
  await page.evaluate(() => window.dispatchEvent(new Event("focus")));
  await expect(page.getByRole("heading", { name: "Welcome back, Alex!" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "My Courses", exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Available Courses", exact: true })).toHaveCount(0);
  await otherTab.close();
});

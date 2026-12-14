import { randomUUID } from "node:crypto";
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
  await context.addCookies([
    { name: "visual-session", value: "fixture", url: baseURL! },
    { name: "visual-plan-id", value: randomUUID(), url: baseURL! },
  ]);
});

test("Dashboard uses real snapshot states, an 8+4 layout and a compact resume card", async ({ page }, info) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Today’s Learning Plan" })).toBeVisible();
  await expect(page.getByText("1 / 3 completed", { exact: true })).toBeVisible();
  const week = page.getByRole("list", { name: "Weekly learning calendar" });
  await expect(week.getByRole("listitem", { name: /Mon.*1\/1 completed/ })).toBeVisible();
  await expect(week.getByRole("listitem", { name: /Thu.*Planned/ })).toBeVisible();
  await expect(week.getByRole("listitem", { name: /Sat.*Rest day/ })).toBeVisible();
  const resume = page.getByRole("region", { name: "Continue Learning" });
  await expect(resume.locator("img")).toHaveCount(0);
  expect((await resume.boundingBox())!.height).toBeLessThan(220);
  if (info.project.name === "desktop") {
    const main = (await page.locator(".dashboard-main").boundingBox())!;
    const side = (await page.locator(".dashboard-week").boundingBox())!;
    expect(Math.abs(main.width / side.width - 2)).toBeLessThan(0.02);
    expect(main.y).toBe(side.y);
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await ready(page); await expect(page).toHaveScreenshot("dashboard.png", { fullPage: true });
});

test("inline editor saves independent schedules without refilling today's assignments", async ({ page }) => {
  await page.goto("/"); await page.getByRole("button", { name: "Edit Plan", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Edit Learning Plan" })).toBeFocused();
  await ready(page); await expect(page).toHaveScreenshot("learning-plan-editor.png", { fullPage: true });
  await page.getByRole("searchbox", { name: "Search published courses" }).fill("Vocabulary");
  await page.getByRole("combobox", { name: "Published course", exact: true }).selectOption("3");
  await page.getByRole("button", { name: "Add Course", exact: true }).click();
  await page.getByRole("button", { name: "Save Plan", exact: true }).click();
  await expect(page.getByRole("status")).toContainText("highlighted fields");
  await page.getByRole("checkbox", { name: "Vocabulary Studio Friday", exact: true }).check();
  await page.getByRole("group", { name: "Vocabulary Studio", exact: true }).getByRole("spinbutton").fill("3");
  await page.getByRole("button", { name: "Save Plan", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Today’s Learning Plan" })).toBeVisible();
  await expect(page.getByText("1 / 3 completed", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Edit Plan", exact: true }).click();
  await expect(page.getByRole("checkbox", { name: "Vocabulary Studio Friday", exact: true })).toBeChecked();
  await expect(page.getByRole("group", { name: "Vocabulary Studio", exact: true }).getByRole("spinbutton")).toHaveValue("3");
  await page.getByRole("button", { name: "Cancel", exact: true }).click();
  await expect(page.getByRole("button", { name: "Edit Plan", exact: true })).toBeFocused();
});

test("revision conflict preserves edits and requires deliberate reconciliation", async ({ page, context, baseURL }) => {
  await context.addCookies([{ name: "visual-plan-case", value: "conflict", url: baseURL! }]);
  await page.goto("/"); await page.getByRole("button", { name: "Edit Plan", exact: true }).click();
  const quota = page.getByRole("group", { name: "Grammar Foundations", exact: true }).getByRole("spinbutton");
  await quota.fill("4"); await page.getByRole("button", { name: "Save Plan", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Your saved plan changed" })).toBeVisible();
  await expect(quota).toHaveValue("4");
  await expect(page.getByRole("button", { name: "Save Plan", exact: true })).toBeDisabled();
  await page.getByRole("button", { name: "Load Latest Settings" }).click(); await expect(quota).toHaveValue("2");
  await page.getByRole("button", { name: "Restore My Draft" }).click(); await expect(quota).toHaveValue("4");
  await page.getByRole("button", { name: "Save Plan", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Today’s Learning Plan" })).toBeVisible();
});

test("new users can create a plan; clearing settings preserves the assigned day", async ({ page, context, baseURL }) => {
  await context.addCookies([{ name: "visual-plan-case", value: "empty", url: baseURL! }]);
  await page.goto("/"); await page.getByRole("button", { name: "Create Plan", exact: true }).click();
  await page.getByLabel("Plan Time Zone").fill("Pacific/Auckland");
  await page.getByRole("combobox", { name: "Published course", exact: true }).selectOption("2");
  await page.getByRole("button", { name: "Add Course", exact: true }).click();
  await page.getByRole("checkbox", { name: "Everyday Conversation Wednesday", exact: true }).check();
  await page.getByRole("spinbutton").fill("1"); await page.getByRole("button", { name: "Save Plan", exact: true }).click();
  await expect(page.getByText("0 / 1 completed", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Edit Plan", exact: true }).click();
  await page.getByRole("button", { name: "Remove Everyday Conversation", exact: true }).click();
  await page.getByLabel("Clear my saved course schedule").check();
  await page.getByRole("button", { name: "Save Plan", exact: true }).click();
  await expect(page.getByText("0 / 1 completed", { exact: true })).toBeVisible();
});

test("dependency failures are truthful and save errors retain the draft", async ({ page, context, baseURL }) => {
  await context.addCookies([{ name: "visual-plan-case", value: "progress-error", url: baseURL! }]);
  await page.goto("/"); await expect(page.getByText("Completion unavailable", { exact: true })).toBeVisible();
  await expect(page.getByRole("link", { name: /^Start :/ })).toHaveCount(0);
  await context.addCookies([{ name: "visual-plan-case", value: "save-error", url: baseURL! }]);
  await page.reload(); await page.getByRole("button", { name: "Edit Plan", exact: true }).click();
  const quota = page.getByRole("group", { name: "Grammar Foundations", exact: true }).getByRole("spinbutton");
  await quota.fill("5"); await page.getByRole("button", { name: "Save Plan", exact: true }).click();
  await expect(page.getByRole("status")).toContainText("Could not save"); await expect(quota).toHaveValue("5");
  await context.addCookies([{ name: "visual-plan-case", value: "error", url: baseURL! }]);
  await page.goto("/"); await expect(page.getByRole("button", { name: "Edit Plan", exact: true })).toBeDisabled();
  await expect(page.getByText(/Your daily plan is unavailable/)).toBeVisible();
});

test("returning focus reads fresh Progress without adding assignments", async ({ page, context, baseURL }) => {
  await page.goto("/"); await expect(page.getByText("1 / 3 completed", { exact: true })).toBeVisible();
  // Interact first to ensure hydration, then exercise a real background/foreground transition.
  await page.getByRole("button", { name: "Edit Plan", exact: true }).click();
  await page.getByRole("button", { name: "Cancel", exact: true }).click();
  await expect(page.getByRole("button", { name: "Edit Plan", exact: true })).toBeFocused();
  const otherTab = await context.newPage();
  await context.addCookies([{ name: "visual-plan-case", value: "complete", url: baseURL! }]);
  await page.bringToFront();
  // Headless Chromium does not consistently emit OS window-focus events.
  await page.evaluate(() => window.dispatchEvent(new Event("focus")));
  await expect(page.getByText("3 / 3 completed", { exact: true })).toBeVisible();
  await expect(page.getByRole("status")).toContainText("No extra lessons will be added");
  await expect(page.locator(".task-row")).toHaveCount(3);
  await otherTab.close();
});

import { test, expect } from "@playwright/test";
import questions from "./fixtures/practice.json";
import { expectExerciseTypography } from "./exercise-typography";

const lesson = "/courses/grammar-foundations/getting-started/everyday-phrases";

test("quiz preserves answers, defers feedback, retries submission and reviews results", async ({
  page,
  context,
  baseURL,
}, info) => {
  const consoleErrors: string[] = [];
  const pageErrors: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") consoleErrors.push(message.text());
  });
  page.on("pageerror", (error) => pageErrors.push(error.message));
  await context.addCookies([
    { name: "visual-session", value: "fixture", url: baseURL! },
  ]);
  await page.goto(lesson);
  await page.getByRole("link", { name: "Quiz", exact: true }).click();
  await expect(page).toHaveURL(/\/studio\/.*\/quiz$/);
  const overview = page.getByRole("complementary", { name: "Quiz Overview", includeHidden: true });
  if (info.project.name === "desktop") {
    await expect(overview).toBeVisible();
    await expect(overview.getByRole("navigation", { name: "Quiz questions" }).getByRole("button")).toHaveCount(questions.length);
    await expect(overview.getByText("Pass Target: 80% (4 / 5)")).toBeVisible();
  } else await expect(overview).toBeHidden();
  await expect(page.getByRole("complementary", { name: "Practice controls" })).toHaveCount(0);
  await expect(
    page.getByRole("button", { name: "Previous", exact: true }),
  ).toBeDisabled();
  await expect(
    page.getByRole("button", { name: "Submit quiz" }),
  ).toBeDisabled();

  async function capture(name: string) {
    await page.evaluate(async () => {
      await document.fonts.ready;
      await Promise.all(
        [...document.images]
          .filter((image) => image.offsetWidth > 0)
          .map((image) => image.decode()),
      );
    });
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
    ).toBe(true);
    const geometry = await page.evaluate(() => {
      return [
        "body",
        "header",
        "main",
        "main article",
        "main h1",
        "fieldset label",
        "main aside",
      ].map((selector) => {
        const element = document.querySelector(selector);
        if (!element) return { selector, missing: true };
        const style = getComputedStyle(element);
        const box = element.getBoundingClientRect();
        return {
          selector,
          x: box.x,
          y: box.y,
          width: box.width,
          height: box.height,
          color: style.color,
          background: style.backgroundColor,
          font: style.fontFamily,
          size: style.fontSize,
          lineHeight: style.lineHeight,
          border: style.borderColor,
          shadow: style.boxShadow,
          backdrop: style.backdropFilter,
        };
      });
    });
    await info.attach(name + "-geometry", {
      body: JSON.stringify(geometry, null, 2),
      contentType: "application/json",
    });
    await page.screenshot({
      path: info.outputPath(name + ".png"),
      fullPage: true,
      animations: "disabled",
    });
  }
  for (const [i, question] of questions.entries()) {
    await expect(
      page.getByRole("heading", { name: question.instruction, exact: true }),
    ).toBeVisible();
    await expectExerciseTypography(page);
    await expect(page.locator("details")).toHaveCount(0);
    await expect(
      page.getByRole("region", { name: "Answer review" }),
    ).toHaveCount(0);
    if (question.options) {
      await page.getByRole("radio").first().focus();
      await page.keyboard.press("Space");
      await page.keyboard.press("ArrowDown");
      await expect(page.getByRole("radio").nth(1)).toBeChecked();
      await capture("quiz-question");
    } else if (question.correctOrder) {
      for (const word of question.correctOrder)
        await page
          .getByRole("group", { name: "Word bank" })
          .getByRole("button", { name: word, exact: true, disabled: false })
          .first()
          .click();
    } else await page.getByRole("textbox").fill(question.acceptedAnswers![0]);
    await capture("quiz-" + question.type);
    await expect(
      page.getByText(question.explanation, { exact: true }),
    ).toHaveCount(0);
    if (i < questions.length - 1)
      await page.getByRole("button", { name: "Next question" }).click();
  }
  await page.getByRole("button", { name: "Previous", exact: true }).click();
  await expect(page.getByRole("textbox")).toHaveValue(
    questions[3].acceptedAnswers![0],
  );
  await page.getByRole("button", { name: "Previous", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Next question" }),
  ).toBeEnabled();
  await expect(page.locator('[aria-label="Answer tray"] button')).toHaveCount(
    questions[2].correctOrder!.length,
  );
  await page.getByRole("button", { name: "Next question" }).click();
  await page.getByRole("button", { name: "Next question" }).click();

  await page.route("**/studio/**/quiz", async (route) => {
    if (route.request().method() === "POST") {
      await expect(
        page.getByRole("button", { name: "Saving…" }),
      ).toBeDisabled();
      await expect(page.getByRole("textbox")).toBeDisabled();
      await route.fulfill({ status: 503, body: "Unavailable" });
      await page.unroute("**/studio/**/quiz");
    } else await route.continue();
  });
  await page.getByRole("button", { name: "Submit quiz" }).click();
  await expect(page.locator("p[role=alert]")).toContainText(
    "Your answers are ready to submit again",
  );
  await capture("quiz-save-error");
  await page.getByRole("button", { name: "Submit quiz" }).click();
  await expect(page.getByRole("status")).toContainText("Attempt score: 80%");
  await expect(
    page.getByRole("region", { name: "Answer review" }).locator("li"),
  ).toHaveCount(questions.length);
  await capture("quiz-results");
  await page.getByRole("button", { name: "Restart quiz" }).click();
  await expect(page.getByRole("radio").first()).not.toBeChecked();
  await expect(
    page.getByRole("button", { name: "Submit quiz" }),
  ).toBeDisabled();
  await page.getByRole("link", { name: "Back to Lesson", exact: true }).click();
  await expect(page).toHaveURL(new RegExp(lesson + "$"));
  await info.attach("browser-errors", {
    body: JSON.stringify({ consoleErrors, pageErrors }, null, 2),
    contentType: "application/json",
  });
  expect(pageErrors).toEqual([]);
});

test("quiz handles empty lessons and legacy links", async ({
  page,
  context,
  baseURL,
}) => {
  await context.addCookies([
    { name: "visual-session", value: "fixture", url: baseURL! },
  ]);
  await page.goto(lesson + "?stage=quiz");
  await expect(page).toHaveURL(/\/studio\/.*\/quiz$/);
  await page.goto(
    "/studio/grammar-foundations/getting-started/introductions/quiz",
  );
  await expect(
    page.getByText("No quiz questions are available for this lesson."),
  ).toBeVisible();
  await expect(page.getByRole("button", { name: "Submit quiz" })).toHaveCount(
    0,
  );
});

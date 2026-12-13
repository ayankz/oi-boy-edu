import { test, expect } from "@playwright/test";
import questions from "./fixtures/practice.json";
import { expectExerciseTypography } from "./exercise-typography";

test("practice supports five question types and returns to the lesson", async ({
  page,
  context,
  baseURL,
}, info) => {
  await context.addCookies([
    { name: "visual-session", value: "fixture", url: baseURL! },
  ]);
  const lesson = "/courses/grammar-foundations/getting-started/introductions";
  await page.goto(lesson);
  await page.getByRole("link", { name: "Practice", exact: true }).click();
  for (const [index, q] of questions.entries()) {
    await expect(
      page.getByRole("heading", { name: q.instruction, exact: true }),
    ).toBeVisible();
    await expectExerciseTypography(page);
    const controls = page.getByRole("complementary", { name: "Practice controls" });
    await expect(controls).toBeVisible();
    await expect(page.getByRole("button", { name: "Check answer" })).toHaveCount(1);
    await expect(controls.getByRole("button", { name: "Check answer" })).toBeDisabled();
    await expect(controls.locator("summary")).toHaveText("Hint");
    await expect(page.getByRole("img", { name: "Spray can trophy" })).toHaveCount(0);
    const poster = (await page.locator("form article").boundingBox())!;
    const sidebar = (await controls.boundingBox())!;
    if (info.project.name === "desktop") {
      expect(sidebar.x).toBeGreaterThanOrEqual(poster.x + poster.width);
      expect(Math.abs(sidebar.y - poster.y)).toBeLessThan(1);
    } else {
      expect(sidebar.y).toBeGreaterThanOrEqual(poster.y + poster.height);
      expect(Math.abs(sidebar.width - poster.width)).toBeLessThan(1);
    }
    await expect(
      page.getByRole("button", { name: "Check answer" }),
    ).toBeDisabled();
    await page.getByText("Hint", { exact: true }).click();
    const hint = page.locator("details[open] p");
    await expect(hint).toHaveText(q.hint ?? "Try each choice in the question. Which one fits both the grammar and the meaning?");
    await page.getByText("Hint", { exact: true }).click();
    async function answer(wrong: boolean) {
      if (q.options)
        await page
          .getByRole("group", { name: "Answer choices" })
          .getByText(
            (wrong
              ? q.options.find((o) => o !== q.correctAnswer)
              : q.correctAnswer)!,
            { exact: true },
          )
          .click();
      else if (q.correctOrder) {
        const sequence = wrong ? [...q.correctOrder].reverse() : q.correctOrder;
        for (const word of sequence)
          await page
            .getByRole("group", { name: "Word bank" })
            .getByRole("button", { name: word, exact: true, disabled: false })
            .first()
            .click();
      } else
        await page
          .getByRole("textbox")
          .fill(wrong ? "wrong answer" : q.acceptedAnswers![0]);
      if (q.type === "fill_in_the_blank")
        await page.getByRole("textbox").press("Enter");
      else await controls.getByRole("button", { name: "Check answer" }).click();
    }
    await answer(true);
    await expect(page.getByRole("status")).toHaveText(q.explanation);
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
    await page.screenshot({
      path: info.outputPath(q.type + ".png"),
      fullPage: true,
      animations: "disabled",
    });
    await page.getByRole("button", { name: "Try Again" }).click();
    await answer(false);
    await expect(
      page.getByRole("heading", { name: "Correct!", exact: true }),
    ).toBeVisible();
    await controls
      .getByRole("button", {
        name:
          index === questions.length - 1 ? "Finish practice" : "Next question",
      })
      .click();
  }
  await expect(page.getByRole("status")).toHaveText("Score: 5 / 5");
  await expect(page.getByRole("complementary", { name: "Practice controls" })).toHaveCount(0);
  await page.getByRole("link", { name: "Back to Lesson" }).click();
  await expect(page).toHaveURL(new RegExp(lesson + "$"));
});

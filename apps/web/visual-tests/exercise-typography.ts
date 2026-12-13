import { expect, type Page } from "@playwright/test";

// Exercise-specific rules shared by the existing five-type Practice/Quiz flows.
export async function expectExerciseTypography(page: Page) {
  await page.evaluate(() => document.fonts.ready.then(() => undefined));
  const desktop = page.viewportSize()!.width >= 1024;
  const instruction = page.locator("form article h1");
  const question = instruction.locator("+ div");
  for (const element of [instruction, question]) {
    await expect(element).toHaveCSS("font-family", /Nunito Sans/);
    await expect(element).toHaveCSS("text-transform", "none");
    const fontLoaded = await element.evaluate(async (node) => {
      const style = getComputedStyle(node);
      const family = style.fontFamily.split(",")[0];
      const fonts = await document.fonts.load(
        `${style.fontWeight} ${style.fontSize} ${family}`,
        node.textContent || "English",
      );
      return fonts.length > 0 && fonts.every((font) => font.status === "loaded");
    });
    expect(fontLoaded).toBe(true);
  }
  await expect(instruction).toHaveCSS("font-size", desktop ? "20px" : "16px");
  await expect(instruction).toHaveCSS("font-weight", "600");
  await expect(question).toHaveCSS("font-size", desktop ? "36px" : "24px");
  await expect(question).toHaveCSS("font-weight", "700");
  await expect(instruction).toHaveCSS("color", "rgb(226, 113, 34)");
  await expect(question).toHaveCSS("color", "rgb(246, 240, 236)");
  for (const control of await question.locator("input, button").all()) {
    await expect(control).toHaveCSS("font-size", desktop ? "36px" : "24px");
    await expect(control).toHaveCSS("font-family", /Nunito Sans/);
    await expect(control).toHaveCSS("color", "rgb(246, 240, 236)");
  }
}

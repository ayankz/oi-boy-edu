import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, it, expect } from "vitest";
import { LessonContentSchema } from "./lesson.schema";

describe("Generated lesson content", () => {
    it("validates Unit 01 content", () => {
        const filePath = resolve(
            process.cwd(),
            "../../content/english-grammar-beginner/001-am-is-are/lesson.json"
        );

        const raw = readFileSync(filePath, "utf-8");
        const data = JSON.parse(raw);

        const result = LessonContentSchema.safeParse(data);

        if (!result.success) {
            throw new Error(
                JSON.stringify(result.error.issues, null, 2)
            );
        }

        expect(result.data.practice).toHaveLength(50);
        expect(result.data.quiz).toHaveLength(20);
    });
});
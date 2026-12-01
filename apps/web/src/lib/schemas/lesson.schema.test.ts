import { describe, it, expect } from "vitest";
import { LessonContentSchema } from "./lesson.schema";

const exercise = {
    id: "u01-p001",
    type: "single_choice",
    instruction: "Choose the correct answer.",
    question: "She ___ happy.",
    level: "A1",
    options: ["am", "is", "are"],
    correctAnswer: "is",
    explanation: "We use 'is' with she.",
};

const validLesson = {
    schemaVersion: 1,
    practice: [exercise],
    quiz: [{ ...exercise, id: "u01-q001" }],
};

describe("LessonContentSchema", () => {
    it("accepts valid lesson content", () => {
        expect(
            LessonContentSchema.safeParse(validLesson).success
        ).toBe(true);
    });

    it("rejects unsupported schema version", () => {
        expect(
            LessonContentSchema.safeParse({
                ...validLesson,
                schemaVersion: 2,
            }).success
        ).toBe(false);
    });

    it("rejects empty practice", () => {
        expect(
            LessonContentSchema.safeParse({
                ...validLesson,
                practice: [],
            }).success
        ).toBe(false);
    });

    it("rejects duplicate exercise IDs", () => {
        expect(
            LessonContentSchema.safeParse({
                ...validLesson,
                practice: [exercise, exercise],
            }).success
        ).toBe(false);
    });
});
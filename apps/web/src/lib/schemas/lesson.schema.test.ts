import { describe, it, expect } from "vitest";
import {
    LessonContentSchema,
    LessonImportSchema,
} from "./lesson.schema";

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

const validImport = {
    ...validLesson,

    course: {
        slug: "english-grammar-beginner",
    },

    module: {
        slug: "present",
    },

    lesson: {
        title: "Unit 01 — am / is / are",
        slug: "am-is-are",
        order: 1,
        explanation: "<p>Learn how to use am, is and are.</p>",
        youtubeVideoId: "zPd-ZDIQFBg",
    },
};
describe("LessonImportSchema", () => {
    it("accepts valid lesson import", () => {
        expect(
            LessonImportSchema.safeParse(validImport).success
        ).toBe(true);
    });

    it("accepts lesson without video", () => {
        expect(
            LessonImportSchema.safeParse({
                ...validImport,
                lesson: {
                    ...validImport.lesson,
                    youtubeVideoId: undefined,
                },
            }).success
        ).toBe(true);
    });

    it("rejects missing course", () => {
        expect(
            LessonImportSchema.safeParse({
                ...validImport,
                course: undefined,
            }).success
        ).toBe(false);
    });

    it("rejects missing module", () => {
        expect(
            LessonImportSchema.safeParse({
                ...validImport,
                module: undefined,
            }).success
        ).toBe(false);
    });

    it("rejects empty lesson title", () => {
        expect(
            LessonImportSchema.safeParse({
                ...validImport,
                lesson: {
                    ...validImport.lesson,
                    title: "",
                },
            }).success
        ).toBe(false);
    });

    it("rejects invalid YouTube video ID", () => {
        expect(
            LessonImportSchema.safeParse({
                ...validImport,
                lesson: {
                    ...validImport.lesson,
                    youtubeVideoId: "invalid",
                },
            }).success
        ).toBe(false);
    });

    it("rejects invalid lesson order", () => {
        expect(
            LessonImportSchema.safeParse({
                ...validImport,
                lesson: {
                    ...validImport.lesson,
                    order: 0,
                },
            }).success
        ).toBe(false);
    });

    it("rejects empty practice", () => {
        expect(
            LessonImportSchema.safeParse({
                ...validImport,
                practice: [],
            }).success
        ).toBe(false);
    });

    it("rejects empty quiz", () => {
        expect(
            LessonImportSchema.safeParse({
                ...validImport,
                quiz: [],
            }).success
        ).toBe(false);
    });
});
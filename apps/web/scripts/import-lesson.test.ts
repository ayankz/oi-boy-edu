import { describe, it, expect, vi, afterEach } from "vitest";
import { LessonImportSchema } from "../src/entities/learning-content";
import { importLesson } from "./import-lesson";

const input = {
  schemaVersion: 1,
  course: { slug: "test-course" },
  module: { slug: "test-module" },
  lesson: { title: "Test lesson", slug: "test-lesson", order: 1, explanation: "<p>Test explanation.</p>" },
  practice: [{
    id: "test-p001", type: "single_choice", level: "A1",
    instruction: "Choose an answer.", question: 'Say "hello" in C:\\new\\test — Māori 日本語 😀',
    explanation: "Choose hello.", options: ["hello", "goodbye"], correctAnswer: "hello",
  }],
  quiz: [{
    id: "test-q001", type: "single_choice", level: "A1",
    instruction: "Choose an answer.", question: "Choose a greeting.",
    explanation: "Hello is a greeting.", options: ["hello", "goodbye"], correctAnswer: "hello",
  }],
};
const acknowledgement = () => ({
  success: true, operation: "update", lessonId: 61, slug: input.lesson.slug, status: "draft",
  storedExercises: { practice: JSON.stringify(LessonImportSchema.parse(input).practice), quiz: JSON.stringify(LessonImportSchema.parse(input).quiz) },
});
afterEach(() => vi.unstubAllGlobals());

describe("lesson import receipt validation", () => {
  it("preserves JSON escapes on the wire and validates stored content with strict Zod", async () => {
    const fetch = vi.fn().mockResolvedValue(Response.json(acknowledgement()));
    vi.stubGlobal("fetch", fetch);
    const result = await importLesson(input, "http://localhost/webhook/import-lesson", "test-token");
    expect(JSON.parse(fetch.mock.calls[0][1].body).practice).toEqual(input.practice);
    expect(result.storedExercises).toBeUndefined();
    expect(result.lessonId).toBe(61);
  });
  it.each(["practice", "quiz"] as const)("rejects invalid and valid-but-modified stored %s", async field => {
    const result = acknowledgement();
    result.storedExercises[field as "practice"] = '[{"question":"unescaped "quote""}]';
    vi.stubGlobal("fetch", vi.fn().mockResolvedValueOnce(Response.json(result)));
    await expect(importLesson(input, "http://localhost", "token")).rejects.toThrow();
    result.storedExercises[field as "practice"] = JSON.stringify(input[field].map((e: object) => ({ ...e, question: "changed" })));
    vi.stubGlobal("fetch", vi.fn().mockResolvedValueOnce(Response.json(result)));
    await expect(importLesson(input, "http://localhost", "token")).rejects.toThrow("differs");
  });
  it("rejects invalid input before sending any request", async () => {
    const fetch = vi.fn(); vi.stubGlobal("fetch", fetch);
    await expect(importLesson({ ...input, practice: [] }, "http://localhost", "token")).rejects.toThrow();
    expect(fetch).not.toHaveBeenCalled();
  });
  it("rejects HTTP errors and missing verification receipts", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValueOnce(new Response(null, { status: 403 })));
    await expect(importLesson(input, "http://localhost", "token")).rejects.toThrow("HTTP 403");
    vi.stubGlobal("fetch", vi.fn().mockResolvedValueOnce(Response.json({ ...acknowledgement(), storedExercises: undefined })));
    await expect(importLesson(input, "http://localhost", "token")).rejects.toThrow("Missing stored practice");
  });
});

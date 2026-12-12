import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  getCourseBySlug,
  getCourses,
  getLessonBySlug,
  getLessonsByModuleId,
  getLessons,
  LessonUnavailableError,
  getModulesByCourseId,
} from "@/server/wordpress/client";

vi.mock("server-only", () => ({}));

const fetchMock = vi.fn<typeof fetch>();
const course = {
  id: 13,
  slug: "english-grammar-beginner",
  status: "publish",
  title: { rendered: "English Grammar" },
  content: { rendered: "<p>Beginner grammar</p>" },
  acf: [],
};
const modulePost = {
  ...course,
  id: 19,
  slug: "present",
  acf: { course: 13, order: 2 },
};
const exercise = {
  id: "u01-p001",
  type: "single_choice",
  instruction: "Choose the correct answer.",
  question: "She ___ happy.",
  level: "A1",
  options: ["am", "is", "are"],
  correctAnswer: "is",
  explanation: "Use 'is' with she.",
};
const lesson = {
  ...course,
  id: 31,
  slug: "am-is-are",
  acf: {
    module: 19,
    order: 2,
    youtube_video_id: "",
    practice: JSON.stringify([exercise]),
    quiz: JSON.stringify([{ ...exercise, id: "u01-q001" }]),
  },
};

function page(posts: unknown[], totalPages = 1) {
  return Response.json(posts, { headers: { "X-WP-TotalPages": String(totalPages) } });
}

function requestUrl(call = 0) {
  return new URL(String(fetchMock.mock.calls[call][0]));
}

beforeEach(() => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
  vi.stubEnv("WORDPRESS_API_URL", "http://10.10.1.2/");
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe("WordPress client", () => {
  it("reads all published course pages and sets cache and timeout options", async () => {
    const timeout = vi.spyOn(AbortSignal, "timeout");
    fetchMock
      .mockResolvedValueOnce(page([course], 2))
      .mockResolvedValueOnce(page([{ ...course, id: 14, slug: "intermediate" }], 2));

    expect(await getCourses()).toEqual([
      { id: 13, slug: course.slug, title: "English Grammar", descriptionHtml: "<p>Beginner grammar</p>" },
      { id: 14, slug: "intermediate", title: "English Grammar", descriptionHtml: "<p>Beginner grammar</p>" },
    ]);
    expect(requestUrl().pathname).toBe("/wp-json/wp/v2/courses");
    expect(requestUrl().searchParams.get("status")).toBe("publish");
    expect(requestUrl().searchParams.get("per_page")).toBe("100");
    expect(requestUrl(1).searchParams.get("page")).toBe("2");
    expect(fetchMock.mock.calls[0][1]).toEqual({
      redirect: "error",
      signal: expect.any(AbortSignal),
      next: { revalidate: 60 },
    });
    expect(timeout.mock.calls).toEqual([[10_000], [10_000]]);
  });

  it("queries a course slug safely and returns null for an empty result", async () => {
    fetchMock.mockResolvedValueOnce(page([course])).mockResolvedValueOnce(page([], 0));

    await expect(getCourseBySlug(course.slug)).resolves.toMatchObject({ id: 13 });
    await expect(getCourseBySlug("missing&status=draft")).resolves.toBeNull();
    expect(requestUrl(1).searchParams.get("slug")).toBe("missing&status=draft");
    expect(requestUrl(1).searchParams.get("status")).toBe("publish");
    expect(requestUrl(1).searchParams.get("per_page")).toBe("1");
  });

  it("filters modules by course ID and sorts by ACF order across pages", async () => {
    fetchMock
      .mockResolvedValueOnce(page([modulePost], 2))
      .mockResolvedValueOnce(page([
        { ...modulePost, id: 20, acf: { course: 13, order: 1 } },
        { ...modulePost, id: 21, acf: { course: 14, order: 1 } },
      ], 2));

    const modules = await getModulesByCourseId(13);
    expect(modules.map(({ id, courseId, order }) => ({ id, courseId, order }))).toEqual([
      { id: 20, courseId: 13, order: 1 },
      { id: 19, courseId: 13, order: 2 },
    ]);
    expect(requestUrl().pathname).toBe("/wp-json/wp/v2/modules");
  });

  it("filters lessons by module ID and sorts by ACF order with an ID tie-breaker", async () => {
    fetchMock.mockResolvedValueOnce(page([
      { ...lesson, id: 33 },
      lesson,
      { ...lesson, id: 32, acf: { ...lesson.acf, order: 1 } },
      { ...lesson, id: 34, acf: { ...lesson.acf, module: 20 } },
    ]));

    const lessons = await getLessonsByModuleId(19);
    expect(lessons.map(({ id }) => id)).toEqual([32, 31, 33]);
    expect(requestUrl().pathname).toBe("/wp-json/wp/v2/lessons");
  });

  it("decodes both exercise lists and normalizes a blank video field", async () => {
    fetchMock.mockResolvedValueOnce(page([lesson]));

    await expect(getLessonBySlug(lesson.slug)).resolves.toEqual({
      id: 31,
      slug: lesson.slug,
      title: "English Grammar",
      explanationHtml: "<p>Beginner grammar</p>",
      moduleId: 19,
      order: 2,
      youtubeVideoId: undefined,
      schemaVersion: 1,
      practice: [exercise],
      quiz: [{ ...exercise, id: "u01-q001" }],
    });
    expect(requestUrl().searchParams.get("slug")).toBe(lesson.slug);
  });

  it.each([
    { status: "draft" },
    { acf: { ...lesson.acf, module: null } },
    { acf: { ...lesson.acf, order: 0 } },
    { acf: { ...lesson.acf, youtube_video_id: "invalid" } },
    { acf: { ...lesson.acf, practice: "invalid JSON" } },
    { acf: { ...lesson.acf, quiz: JSON.stringify([{ ...exercise, correctAnswer: "was" }]) } },
  ])("rejects an invalid lesson response %#", async (invalidFields) => {
    fetchMock.mockResolvedValueOnce(page([{ ...lesson, ...invalidFields }]));
    await expect(getLessonBySlug(lesson.slug)).rejects.toThrow(LessonUnavailableError);
  });

  it.each([undefined, null, "", "  ", "[]"])("rejects missing or empty practice (%s)", async (practice) => {
    fetchMock.mockResolvedValueOnce(page([{ ...lesson, acf: { ...lesson.acf, practice } }]));
    await expect(getLessonBySlug(lesson.slug)).rejects.toThrow(LessonUnavailableError);
  });

  it("isolates multiple invalid lessons across pages and logs safe field diagnostics", async () => {
    const bad = { ...lesson, id: 61, slug: "broken", acf: { ...lesson.acf, practice: 'malformed SECRET' } };
    fetchMock.mockResolvedValueOnce(page([lesson, bad], 2))
      .mockResolvedValueOnce(page([{ ...bad, id: 62, acf: { ...lesson.acf, quiz: "{}" } }, { ...lesson, id: 63 }], 2));
    expect((await getLessons()).map(item => item.id)).toEqual([31, 63]);
    const diagnostics = vi.mocked(console.error).mock.calls.map(([line]) => JSON.parse(String(line)));
    expect(diagnostics).toContainEqual(expect.objectContaining({
      event: "wordpress.lesson.invalid", lessonId: 61, slug: "broken", field: "acf.practice",
      reason: "Expected a JSON-encoded exercise list",
    }));
    expect(diagnostics).toContainEqual(expect.objectContaining({ lessonId: 62, field: "acf.quiz" }));
    expect(JSON.stringify(vi.mocked(console.error).mock.calls)).not.toContain("SECRET");
  });

  it("keeps courses and modules available alongside a malformed lesson", async () => {
    fetchMock.mockResolvedValueOnce(page([course])).mockResolvedValueOnce(page([modulePost]))
      .mockResolvedValueOnce(page([lesson, { ...lesson, id: 61, acf: { ...lesson.acf, quiz: "invalid" } }]));
    expect(await getCourses()).toHaveLength(1);
    expect(await getModulesByCourseId(13)).toHaveLength(1);
    expect(await getLessonsByModuleId(19)).toHaveLength(1);
  });

  it("does not turn WordPress lesson outages or bad envelopes into empty lists", async () => {
    fetchMock.mockResolvedValueOnce(new Response(null, { status: 503 }));
    await expect(getLessons()).rejects.toThrow("HTTP 503");
    fetchMock.mockRejectedValueOnce(new TypeError("offline"));
    await expect(getLessons()).rejects.toThrow("request failed");
    fetchMock.mockResolvedValueOnce(Response.json({ error: "not a collection" }));
    await expect(getLessons()).rejects.toThrow("invalid response data");
    fetchMock.mockResolvedValueOnce(new Response("invalid JSON"));
    await expect(getLessons()).rejects.toThrow("could not read JSON response");
  });

  it("rejects missing configuration before fetching", async () => {
    vi.stubEnv("WORDPRESS_API_URL", undefined);
    await expect(getCourses()).rejects.toThrow("WORDPRESS_API_URL is not configured");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("reports upstream HTTP errors", async () => {
    fetchMock.mockResolvedValueOnce(new Response(null, { status: 503 }));
    await expect(getCourses()).rejects.toThrow("HTTP 503");
  });

  it("reports failed requests and timeouts", async () => {
    fetchMock.mockRejectedValue(new TypeError("fetch failed"));
    await expect(getCourses()).rejects.toThrow("request failed");

    vi.spyOn(AbortSignal, "timeout").mockReturnValue(AbortSignal.abort());
    await expect(getCourses()).rejects.toThrow("request timed out");
  });

  it("reports invalid JSON responses", async () => {
    fetchMock.mockResolvedValueOnce(new Response("<html>"));
    await expect(getCourses()).rejects.toThrow("could not read JSON response");
  });
});

import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { Timestamp } from "firebase-admin/firestore";
import Home from "@/app/page";
import QuizPage from "@/app/studio/[courseSlug]/[moduleSlug]/[lessonSlug]/quiz/page";
import * as quizStudio from "@/widgets/learning-studio/ui/quiz";
import PracticePage from "@/app/studio/[courseSlug]/[moduleSlug]/[lessonSlug]/practice/page";
import * as studio from "@/widgets/learning-studio/ui/practice";
import * as workspace from "@/_pages/lesson/ui/lesson-workspace";
import { refresh } from "next/cache";
import { completeLessonWithoutQuiz, getLessonProgress, getUserProgress, startLesson, submitQuizAnswers, type LessonProgress } from "@/server/learning/lesson-progress";
import { requirePageSession } from "@/server/auth/session";
import {
  getCourseBySlug,
  getCourses,
  getModules,
  getLessons,
  getLessonBySlug,
  LessonUnavailableError,
  getLessonsByModuleId,
  getModulesByCourseId,
  type Lesson,
} from "@/server/wordpress/client";
import LessonPage from "@/app/courses/[courseSlug]/[moduleSlug]/[lessonSlug]/page";
import ModulePage from "@/app/courses/[courseSlug]/[moduleSlug]/page";
import CoursePage from "@/app/courses/[courseSlug]/page";
import CoursesPage from "@/app/courses/(catalog)/page";

vi.mock("next/cache", () => ({ refresh: vi.fn() }));
vi.mock("@/widgets/learning-studio/ui/practice", { spy: true });
vi.mock("@/widgets/learning-studio/ui/quiz", { spy: true });
vi.mock("@/_pages/lesson/ui/lesson-workspace", { spy: true });
vi.mock("next/headers", () => ({ cookies: async () => new Map() }));
vi.mock("server-only", () => ({}));
vi.mock("@/server/learning/lesson-progress", () => ({
  startLesson: vi.fn(), getLessonProgress: vi.fn(), getUserProgress: vi.fn(),
  submitQuizAnswers: vi.fn(), completeLessonWithoutQuiz: vi.fn(),
}));
vi.mock("@/server/auth/session", () => ({ requirePageSession: vi.fn() }));
vi.mock("@/server/learning/learning-plan", () => ({ getLearningPlan: async () => null, getTodaysLearningPlan: async () => null }));
vi.mock("@/server/wordpress/client", () => ({
  LessonUnavailableError: class extends Error { constructor(readonly moduleId: unknown) { super("Lesson temporarily unavailable"); } },
  getCourseBySlug: vi.fn(),
  getCourses: vi.fn(),
  getModules: vi.fn(),
  getLessons: vi.fn(),
  getLessonBySlug: vi.fn(),
  getLessonsByModuleId: vi.fn(),
  getModulesByCourseId: vi.fn(),
}));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: () => {} }),
  notFound: () => { throw new Error("Not found"); },
  redirect: (url: string) => { throw new Error(`Redirect: ${url}`); },
}));

const course = { id: 13, slug: "beginner", title: "Beginner Grammar", descriptionHtml: "" };
const courseModule = {
  id: 19,
  slug: "present",
  title: "Present",
  descriptionHtml: "",
  courseId: course.id,
  order: 1,
};
const lesson: Lesson = {
  id: 31,
  slug: "am-is-are",
  title: "Unit 1 &#8211; am / is / are",
  explanationHtml: '<p>Use <strong>am</strong> with <em>I</em>.</p><iframe title="Unapproved media"></iframe>',
  moduleId: courseModule.id,
  order: 1,
  schemaVersion: 1,
  youtubeVideoId: "zPd-ZDIQFBg",
  practice: [],
  quiz: [],
};
const time = Timestamp.fromMillis(100);
const saved: LessonProgress = {
  courseId: course.id, moduleId: courseModule.id, lessonId: lesson.id, status: "completed",
  quizScore: 80, startedAt: time, updatedAt: time, completedAt: time,
};
const params = {
  courseSlug: course.slug,
  moduleSlug: courseModule.slug,
  lessonSlug: lesson.slug,
};
const pageProps = { params: Promise.resolve(params), searchParams: Promise.resolve({}) };

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(requirePageSession).mockResolvedValue({
    uid: "learner", name: "Learner", aud: "test", auth_time: 0, exp: 1, iat: 0, iss: "test", sub: "learner",
    firebase: { identities: {}, sign_in_provider: "google.com" },
  });
  vi.mocked(getUserProgress).mockResolvedValue([]);
  vi.mocked(getLessonProgress).mockResolvedValue(null);
  vi.mocked(getModules).mockResolvedValue([courseModule]);
  vi.mocked(getLessons).mockResolvedValue([lesson]);
  vi.mocked(getCourses).mockResolvedValue([course]);
  vi.mocked(getCourseBySlug).mockResolvedValue(course);
  vi.mocked(getModulesByCourseId).mockResolvedValue([courseModule]);
  vi.mocked(getLessonsByModuleId).mockResolvedValue([lesson]);
  vi.mocked(getLessonBySlug).mockResolvedValue(lesson);
});

describe("course content routes", () => {
  it("shows a safe unavailable state for direct lesson, practice and quiz requests", async () => {
    vi.mocked(getLessonBySlug).mockRejectedValue(new LessonUnavailableError(courseModule.id));
    for (const render of [LessonPage, PracticePage, QuizPage]) {
      const html = renderToStaticMarkup(await render(pageProps));
      expect(html).toContain("Lesson temporarily unavailable");
      expect(html).not.toContain("youtube-nocookie");
      expect(html).not.toContain("question");
    }
    expect(getLessonProgress).not.toHaveBeenCalled();
    expect(startLesson).not.toHaveBeenCalled();
  });

  it("propagates WordPress outages rather than classifying them as malformed lessons", async () => {
    vi.mocked(getLessonBySlug).mockRejectedValue(new Error("WordPress HTTP 503"));
    await expect(LessonPage(pageProps)).rejects.toThrow("WordPress HTTP 503");
    await expect(PracticePage(pageProps)).rejects.toThrow("WordPress HTTP 503");
    await expect(QuizPage(pageProps)).rejects.toThrow("WordPress HTTP 503");
  });

  it("links published courses through modules to lesson content", async () => {
    const catalog = renderToStaticMarkup(await CoursesPage({}));
    expect(catalog).toContain('href="/courses/beginner"');

    const coursePage = renderToStaticMarkup(await CoursePage(pageProps));
    expect(coursePage).toContain('href="/courses/beginner/present/am-is-are"');
    expect(getModulesByCourseId).toHaveBeenCalledWith(course.id);

    const modulePage = renderToStaticMarkup(await ModulePage(pageProps));
    expect(modulePage).toContain('href="/courses/beginner/present/am-is-are"');
    expect(getLessonsByModuleId).toHaveBeenCalledWith(courseModule.id);

    const lessonPage = renderToStaticMarkup(await LessonPage(pageProps));
    expect(startLesson).not.toHaveBeenCalled();
    expect(lessonPage).not.toContain('<strong>am</strong>');
    expect(lessonPage).toContain('href="/courses/beginner/present"');
    expect(lessonPage).toContain("youtube-nocookie.com/embed/zPd-ZDIQFBg");
    expect(lessonPage).not.toContain("Unapproved media");
  });

  it("resumes published catalog lessons, counts completions and handles unavailable progress", async () => {
    vi.mocked(getLessons).mockResolvedValue([lesson, { ...lesson, id: 32, slug: "next" }]);
    vi.mocked(getUserProgress).mockResolvedValue([saved, { ...saved, lessonId: 999 }]);
    const catalog = async () => renderToStaticMarkup(await CoursesPage({}));
    const started = await catalog();
    expect(started).toContain('href="/courses/beginner/present/next"');
    expect(started).toContain('value="1" max="2"');
    vi.mocked(getUserProgress).mockResolvedValue([saved, { ...saved, lessonId: 32 }]);
    expect(await catalog()).toContain('aria-label="View Course: Beginner Grammar"');
    vi.mocked(getUserProgress).mockRejectedValue(new Error("unavailable"));
    const unavailable = await catalog();
    expect(unavailable).toContain("Progress unavailable");
    expect(unavailable).not.toContain("Start Course");
  });

  it("distinguishes an empty published catalog from a WordPress failure", async () => {
    vi.mocked(getCourses).mockResolvedValue([]);
    expect(renderToStaticMarkup(await CoursesPage({}))).toContain("No courses are published yet.");
    expect(getUserProgress).not.toHaveBeenCalled();
    vi.mocked(getCourses).mockRejectedValue(new Error("unavailable"));
    await expect(CoursesPage({})).rejects.toThrow("unavailable");
  });

  it("applies a header search to the existing catalog filter", async () => {
    const html = renderToStaticMarkup(await CoursesPage({ searchParams: Promise.resolve({ q: "no matching course" }) }));
    expect(html).toContain("No courses match your search or filter.");
    expect(html).toContain('value="no matching course"');
  });

  it("stops before fetching WordPress when the session guard rejects the request", async () => {
    vi.mocked(requirePageSession).mockRejectedValue(new Error("Session required"));

    await expect(CoursesPage({})).rejects.toThrow("Session required");
    await expect(CoursePage(pageProps)).rejects.toThrow("Session required");
    await expect(ModulePage(pageProps)).rejects.toThrow("Session required");
    await expect(LessonPage(pageProps)).rejects.toThrow("Session required");
    expect(getCourses).not.toHaveBeenCalled();
    expect(getCourseBySlug).not.toHaveBeenCalled();
  });

  it("shows an empty result without treating it as an upstream failure", async () => {
    vi.mocked(getLessonsByModuleId).mockResolvedValue([]);
    const html = renderToStaticMarkup(await ModulePage(pageProps));
    expect(html).toContain("No lessons are published for this module yet.");
  });

  it("rejects modules and lessons outside the selected parent", async () => {
    await expect(ModulePage({ ...pageProps, params: Promise.resolve({ ...params, moduleSlug: "another-module" }) }))
      .rejects.toThrow("Not found");

    vi.mocked(getLessonBySlug).mockResolvedValue({ ...lesson, moduleId: 99 });
    await expect(LessonPage(pageProps)).rejects.toThrow("Not found");
  });

  it("renders the lesson without a video when WordPress has no video ID", async () => {
    vi.mocked(getLessonBySlug).mockResolvedValue({ ...lesson, youtubeVideoId: undefined });
    const html = renderToStaticMarkup(await LessonPage(pageProps));
    expect(html).not.toContain("<strong>am</strong>");
    expect(html).toContain("No lesson video is available yet.");
    expect(html).not.toContain("<iframe");
  });
});

describe("published learning progress", () => {
  it("shows saved results on a fresh lesson render and offers manual completion only when eligible", async () => {
    const renderLesson = async () => renderToStaticMarkup(await LessonPage(pageProps));
    renderToStaticMarkup(await PracticePage(pageProps));
    expect(vi.mocked(studio.Practice).mock.lastCall![0].completeAction).toBeDefined();
    vi.mocked(getLessonProgress).mockResolvedValue(saved);
    const html = await renderLesson();
    expect(html).toContain("Completed");
    expect(html).toContain("Saved quiz score: 80%");
    renderToStaticMarkup(await PracticePage(pageProps));
    expect(vi.mocked(studio.Practice).mock.lastCall![0].completeAction).toBeUndefined();
    expect(startLesson).not.toHaveBeenCalled();
    expect(getLessonProgress).toHaveBeenCalledWith(lesson.id);
  });

  it("binds quiz and manual completion controls to authenticated server mutations", async () => {
    renderToStaticMarkup(await PracticePage(pageProps));
    const manual = vi.mocked(studio.Practice).mock.lastCall![0];
    await manual.completeAction!();
    expect(completeLessonWithoutQuiz).toHaveBeenCalledWith(params);

    vi.mocked(getLessonBySlug).mockResolvedValue({ ...lesson, quiz: [{
      type: "single_choice", id: "one", question: "Choose", instruction: "Select one",
      options: ["is", "are"], correctAnswer: "is", explanation: "Singular", level: "A1",
    }] });
    const html = renderToStaticMarkup(await LessonPage(pageProps));
    expect(html).not.toContain("Mark lesson complete");
    expect(vi.mocked(workspace.LessonWorkspace).mock.lastCall![0].quizHref).toBe("/studio/beginner/present/am-is-are/quiz");
    renderToStaticMarkup(await QuizPage(pageProps));
    const quiz = vi.mocked(quizStudio.Quiz).mock.lastCall![0];
    vi.mocked(submitQuizAnswers).mockResolvedValue(100);
    expect(await quiz.submitAction(["is"])).toBe(100);
    expect(submitQuizAnswers).toHaveBeenCalledWith(params, ["is"]);
    expect(refresh).toHaveBeenCalledTimes(2);

    vi.mocked(submitQuizAnswers).mockRejectedValue(new Error("unavailable"));
    await expect(quiz.submitAction(["is"])).rejects.toThrow("unavailable");
    expect(refresh).toHaveBeenCalledTimes(2);
  });

  it("counts published lessons and displays all three statuses", async () => {
    const lessons = [lesson, { ...lesson, id: 32 }, { ...lesson, id: 33 }];
    vi.mocked(getLessons).mockResolvedValue(lessons);
    vi.mocked(getLessonsByModuleId).mockResolvedValue(lessons);
    vi.mocked(getUserProgress).mockResolvedValue([
      saved, { ...saved, lessonId: 32, status: "in_progress" }, { ...saved, lessonId: 999 },
    ]);
    const moduleHtml = renderToStaticMarkup(await ModulePage(pageProps));
    expect(moduleHtml).toContain("1 of 3 lessons completed");
    for (const status of ["Not started", "In progress", "Completed"]) expect(moduleHtml).toContain(status);
    expect(renderToStaticMarkup(await CoursePage(pageProps))).toContain("1 of 3 lessons completed");
    expect(getUserProgress).toHaveBeenCalledWith([31, 32, 33]);
  });

  it("links the curriculum to lessons and resumes the latest active lesson", async () => {
    const secondModule = { ...courseModule, id: 20, slug: "past", title: "Past", order: 2 };
    const next = { ...lesson, id: 32, slug: "next", moduleId: secondModule.id };
    vi.mocked(getModulesByCourseId).mockResolvedValue([courseModule, secondModule]);
    vi.mocked(getLessons).mockResolvedValue([lesson, next]);
    vi.mocked(getUserProgress).mockResolvedValue([saved, { ...saved, lessonId: 32, moduleId: 20, status: "in_progress" }]);
    const html = renderToStaticMarkup(await CoursePage(pageProps));
    expect(html).toContain('href="/courses/beginner/past/next"');
    expect(html).toContain("Continue Learning");
    expect(html).toContain("1 of 2 lessons completed");
    expect(html).toContain("In Progress");
    expect(html).toContain("Explanation");
    expect(html).not.toContain("View module");
    expect(html).toContain("<details open=");
    expect(html).not.toContain("Use <strong>am</strong>");
  });

  it("handles empty curriculum and unavailable progress without claiming a lesson is unstarted", async () => {
    vi.mocked(getUserProgress).mockRejectedValue(new Error("unavailable"));
    const unavailable = renderToStaticMarkup(await CoursePage(pageProps));
    expect(unavailable).toContain("Progress unavailable");
    expect(unavailable).toContain("View Lesson");
    expect(unavailable).not.toContain("Start Course");
    vi.mocked(getModulesByCourseId).mockResolvedValue([]);
    expect(renderToStaticMarkup(await CoursePage(pageProps))).toContain("No modules are published for this course yet.");
  });

  it("resumes an in-progress lesson first, then the next unstarted published lesson", async () => {
    const next = { ...lesson, id: 32, slug: "next" };
    const active = { ...lesson, id: 33, slug: "active" };
    vi.mocked(getLessons).mockResolvedValue([lesson, next, active]);
    vi.mocked(getUserProgress).mockResolvedValue([saved, { ...saved, lessonId: 33, status: "in_progress" }]);
    const home = async () => renderToStaticMarkup(await Home());
    expect(await home()).toContain('href="/courses/beginner/present/active"');
    vi.mocked(getUserProgress).mockResolvedValue([saved]);
    expect(await home()).toContain('href="/courses/beginner/present/next"');
    vi.mocked(getLessons).mockResolvedValue([lesson]);
    const completed = await home();
    expect(completed).not.toContain("Continue Learning");
    expect(completed).toContain("100% complete: 1 completed, 0 in progress, 0 not started");
    expect(completed).toContain("My Courses");
    vi.mocked(getLessons).mockResolvedValue([]);
    const unpublished = await home();
    expect(unpublished).toContain("No lessons are currently published for this course.");
    expect(unpublished).not.toContain("Continue Learning");
    expect(unpublished).not.toContain("Available Courses");
  });

  it("keeps content and navigation available on Firestore read failures", async () => {
    vi.mocked(getUserProgress).mockRejectedValue(new Error("unavailable"));
    vi.mocked(getLessonProgress).mockRejectedValue(new Error("unavailable"));
    const home = renderToStaticMarkup(await Home());
    expect(home).not.toContain("Available Courses");
    expect(home).not.toContain("My Courses");
    for (const page of [Home(), CoursePage(pageProps), ModulePage(pageProps), LessonPage(pageProps)]) {
      expect(renderToStaticMarkup(await page)).toContain("Progress unavailable");
    }
    expect(startLesson).not.toHaveBeenCalled();
  });
});

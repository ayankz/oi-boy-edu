export class LessonUnavailableError extends Error { constructor(readonly moduleId: unknown) { super("Lesson temporarily unavailable"); } }
import practiceQuestions from "./practice.json";
// Synthetic fixture content: never used by the production application.
const courses = [
  { id: 1, slug: "grammar-foundations", title: "Grammar Foundations", descriptionHtml: "<p>Build a strong foundation for everyday English.</p>" },
  { id: 2, slug: "everyday-conversation", title: "Everyday Conversation", descriptionHtml: "<p>Practise speaking with confidence.</p>" },
  { id: 3, slug: "vocabulary-studio", title: "Vocabulary Studio", descriptionHtml: "<p>Discover useful words and expressions.</p>" },
];
const modules = [
  { id: 11, courseId: 1, slug: "getting-started", title: "Getting Started", descriptionHtml: "", order: 1 },
  { id: 12, courseId: 1, slug: "building-sentences", title: "Building Sentences", descriptionHtml: "", order: 2 },
  { id: 21, courseId: 2, slug: "conversation", title: "Conversation", descriptionHtml: "", order: 1 },
  { id: 31, courseId: 3, slug: "words", title: "Words", descriptionHtml: "", order: 1 },
];
const lessons = [
  { id: 101, moduleId: 11, slug: "introductions", title: "Unit 01 — Introductions", order: 1 },
  { id: 102, moduleId: 11, slug: "everyday-phrases", title: "Unit 02 — Everyday Phrases", order: 2 },
  { id: 103, moduleId: 12, slug: "sentences", title: "Unit 03 — Simple Sentences", order: 1 },
  { id: 201, moduleId: 21, slug: "hello", title: "Unit 01 — Say Hello", order: 1 },
  { id: 301, moduleId: 31, slug: "new-words", title: "Unit 01 — New Words", order: 1 },
].map(lesson => ({ ...lesson, explanationHtml: "<p>Fixture lesson.</p>", youtubeVideoId: "zPd-ZDIQFBg", practice: lesson.id === 101 ? practiceQuestions : [], quiz: lesson.id === 102 ? practiceQuestions : [], schemaVersion: 1 }));

export async function getCourses() { return courses; }
export async function getCourseBySlug(slug: string) { return courses.find(course => course.slug === slug) ?? null; }
export async function getModules() { return modules; }
export async function getModulesByCourseId(id: number) { return modules.filter(module => module.courseId === id); }
export async function getLessons() { return lessons; }
export async function getLessonsByModuleId(id: number) { return lessons.filter(lesson => lesson.moduleId === id); }
export async function getLessonBySlug(slug: string) { if (slug === "unavailable") throw new LessonUnavailableError(11); return lessons.find(lesson => lesson.slug === slug) ?? null; }

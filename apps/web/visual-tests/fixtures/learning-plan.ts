// Test-only adapter, copied exclusively into the disposable visual app.
import { cookies } from "next/headers";
import { PlanSettingsSchema, generateDailyPlan, type LearningPlan, type DailyPlan } from "@/entities/learning-plan";
import { getCourses, getModules, getLessons } from "@/server/wordpress/client";
import { requirePageSession } from "@/server/auth/session";
import { PlanRevisionConflictError } from "@/server/learning/plan-repository";
import { Timestamp } from "firebase-admin/firestore";

export const fixtureNow = new Date("2026-12-16T02:00:00Z");
const initial: LearningPlan = { schemaVersion: 1, revision: 1, timeZone: "Pacific/Auckland", courses: [
  { courseId: 1, weekdays: [1, 3, 5], lessonsPerDay: 2 }, { courseId: 2, weekdays: [2, 3, 4], lessonsPerDay: 1 },
] };
const timestamp = (value: string) => Timestamp.fromDate(new Date(value));
export function fixtureProgress() {
  return [
    { courseId: 1, moduleId: 11, lessonId: 101, status: "completed" as const, completedAt: timestamp("2026-12-14T02:00:00Z"), updatedAt: timestamp("2026-12-14T02:00:00Z"), startedAt: timestamp("2026-12-14T01:00:00Z"), quizScore: null },
    { courseId: 1, moduleId: 11, lessonId: 102, status: "completed" as const, completedAt: timestamp("2026-12-16T01:00:00Z"), updatedAt: timestamp("2026-12-16T01:00:00Z"), startedAt: timestamp("2026-12-16T00:00:00Z"), quizScore: 100 },
    { courseId: 1, moduleId: 12, lessonId: 103, status: "in_progress" as const, completedAt: null, updatedAt: timestamp("2026-12-16T01:30:00Z"), startedAt: timestamp("2026-12-16T01:30:00Z"), quizScore: null },
  ];
}
const states = new Map<string, { plan: LearningPlan | null; day: DailyPlan | null; conflicted: boolean }>();
export async function fixtureState() {
  await requirePageSession();
  const jar = await cookies();
  const key = jar.get("visual-plan-id")?.value ?? "inspection";
  const mode = jar.get("visual-plan-case")?.value ?? "saved";
  if (!states.has(key)) states.set(key, { plan: mode === "empty" ? null : structuredClone(initial), day: null, conflicted: false });
  return { state: states.get(key)!, mode };
}
export async function getLearningPlan() { return (await fixtureState()).state.plan; }
export async function saveLearningPlan(input: unknown, expectedRevision: unknown) {
  const { state, mode } = await fixtureState();
  const settings = PlanSettingsSchema.parse(input);
  const published = await getCourses();
  if (settings.courses.some(course => !published.some(item => item.id === course.courseId))) throw new Error("Select only published WordPress courses");
  if (mode === "save-error") throw new Error("Fixture write failed");
  if (mode === "conflict" && !state.conflicted && state.plan) { state.plan = { ...state.plan, revision: state.plan.revision + 1 }; state.conflicted = true; }
  if ((state.plan?.revision ?? 0) !== expectedRevision) throw new PlanRevisionConflictError();
  state.plan = { ...settings, schemaVersion: 1, revision: Number(expectedRevision) + 1 };
  return state.plan;
}
export async function getTodaysLearningPlan() {
  const { state, mode } = await fixtureState();
  if (!state.plan) return null;
  if (state.day?.courses.some(course => course.lessons.length) || state.day?.planRevision === state.plan.revision) return state.day;
  const [courses, modules, lessons] = await Promise.all([getCourses(), getModules(), getLessons()]);
  // Simulate the persisted morning snapshot, before today's completion was recorded.
  state.day = generateDailyPlan(state.plan, { courses, modules, lessons }, fixtureProgress().slice(0, 1), fixtureNow);
  if (mode === "rest") state.day.courses = [];
  return state.day;
}
export function fixtureHistory(): DailyPlan[] {
  return [{ schemaVersion: 1, planRevision: 1, date: "2026-12-14", timeZone: initial.timeZone,
    courses: [{ courseId: 1, lessons: [{ moduleId: 11, lessonId: 101 }] }] }];
}

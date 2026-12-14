// Test-only data orchestration. The real Dashboard components and server actions render unchanged.
import { getCourses, getModules, getLessons } from "@/server/wordpress/client";
import { getLearningPlan, getTodaysLearningPlan, fixtureNow, fixtureHistory, fixtureProgress, fixtureState } from "./learning-plan";
import { Timestamp } from "firebase-admin/firestore";

export async function getDashboardData() {
  const { mode } = await fixtureState();
  const [courses, modules, lessons] = await Promise.all([getCourses(), getModules(), getLessons()]);
  const day = await getTodaysLearningPlan();
  const progress = fixtureProgress();
  const completed = mode === "complete" ? [
    ...progress.map(row => ({ ...row, status: "completed" as const, completedAt: row.completedAt ?? Timestamp.fromDate(fixtureNow) })),
    { ...progress[0], courseId: 2, moduleId: 21, lessonId: 201, completedAt: Timestamp.fromDate(fixtureNow) },
  ] : progress;
  return { now: fixtureNow.toISOString(), plan: await getLearningPlan(), planAvailable: mode !== "error",
    catalog: mode === "error" ? null : { courses, modules, lessons }, progress: mode === "progress-error" ? null : completed,
    day, dayAvailable: mode !== "error", history: fixtureHistory(), historyAvailable: mode !== "error" };
}

import "server-only";

import { localDay, PlanSettingsSchema, ExpectedRevisionSchema, canReuseDailyPlan } from "@/entities/learning-plan";
import { userDocument } from "@/server/firebase/user-document";
import { getCourses, getModules, getLessons } from "@/server/wordpress/client";
import { planRepository } from "./plan-repository";

export async function getLearningPlan() {
  return planRepository(await userDocument()).getPlan();
}

export async function saveLearningPlan(input: unknown, expectedRevision: unknown) {
  const repository = planRepository(await userDocument());
  const settings = PlanSettingsSchema.parse(input);
  const revision = ExpectedRevisionSchema.parse(expectedRevision);
  const courses = await getCourses();
  const published = new Set(courses.map(course => course.id));
  if (settings.courses.some(course => !published.has(course.courseId))) {
    throw new Error("Select only published WordPress courses");
  }
  return repository.savePlan(settings, revision);
}

// Server-only use case, called on demand. No background jobs or automatic top-ups.
export async function getTodaysLearningPlan() {
  const repository = planRepository(await userDocument());
  const now = new Date();
  const plan = await repository.getPlan();
  if (!plan) return null;
  const existing = await repository.getDay(localDay(now, plan.timeZone).date);
  if (existing && canReuseDailyPlan(existing, plan)) return existing;
  const [courses, modules, lessons] = await Promise.all([getCourses(), getModules(), getLessons()]);
  return repository.createDay({ courses, modules, lessons }, now);
}

import "server-only";
import { z } from "zod";

import { getCourses, getModules, getLessons } from "@/server/wordpress/client";
import { getLearningPlan, getTodaysLearningPlan } from "./learning-plan";
import { getUserProgress } from "./lesson-progress";
import { planRepository } from "./plan-repository";
import { userDocument } from "@/server/firebase/user-document";
import { CompletionSchema, localDay, weekDates } from "@/entities/learning-plan";
import type { DailyPlan } from "@/entities/learning-plan";

const value = <T>(result: PromiseSettledResult<T>) => result.status === "fulfilled" ? result.value : null;
const timestamp = z.custom<{ toMillis(): number }>(value => {
  try { return !!value && typeof value === "object" && "toMillis" in value && typeof value.toMillis === "function" && Number.isFinite(value.toMillis()); }
  catch { return false; }
});
const dashboardProgress = CompletionSchema.extend({ updatedAt: timestamp, completedAt: timestamp.nullable() });

export async function getDashboardData() {
  const now = new Date();
  const [saved, content, progress] = await Promise.allSettled([
    getLearningPlan(),
    Promise.all([getCourses(), getModules(), getLessons()]).then(([courses, modules, lessons]) => ({ courses, modules, lessons })),
    getUserProgress().then(rows => rows.map(row => { dashboardProgress.parse(row); return row; })),
  ]);
  let plan = value(saved);
  let day: DailyPlan | null = null;
  let dayAvailable = saved.status === "fulfilled";
  if (plan) {
    try {
      day = await getTodaysLearningPlan();
      // Generation may have observed newer settings than the initial read.
      plan = await getLearningPlan();
    } catch { dayAvailable = false; }
  }
  let history: (DailyPlan | null)[] = [];
  let historyAvailable = true;
  if (plan) {
    try {
      const repository = planRepository(await userDocument());
      const today = localDay(now, plan.timeZone).date;
      history = await Promise.all(weekDates(now, plan.timeZone).filter(date => date.date < today)
        .map(date => repository.getDay(date.date)));
    } catch { historyAvailable = false; }
  }
  return { now: now.toISOString(), plan, planAvailable: saved.status === "fulfilled", catalog: value(content),
    progress: value(progress), day, dayAvailable, history, historyAvailable };
}

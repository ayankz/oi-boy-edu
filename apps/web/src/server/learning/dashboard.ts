import "server-only";
import { z } from "zod";

import { getCourses, getModules, getLessons } from "@/server/wordpress/client";
import { getUserProgress } from "./lesson-progress";

const value = <T>(result: PromiseSettledResult<T>) => result.status === "fulfilled" ? result.value : null;
const timestamp = z.custom<{ toMillis(): number }>(value => {
  try { return !!value && typeof value === "object" && "toMillis" in value && typeof value.toMillis === "function" && Number.isFinite(value.toMillis()); }
  catch { return false; }
});
const progressId = z.number().int().positive();
const dashboardProgress = z.object({
  courseId: progressId, moduleId: progressId, lessonId: progressId,
  status: z.enum(["in_progress", "completed"]), updatedAt: timestamp,
});

export async function getDashboardData() {
  const [content, progress] = await Promise.allSettled([
    Promise.all([getCourses(), getModules(), getLessons()]).then(([courses, modules, lessons]) => ({ courses, modules, lessons })),
    getUserProgress().then(rows => rows.map(row => { dashboardProgress.parse(row); return row; })),
  ]);
  return {
    catalog: value(content), progress: value(progress),
    // Preserve the previous payload contract as explicitly unavailable, without plan reads.
    now: new Date().toISOString(), plan: null, planAvailable: false,
    day: null, dayAvailable: false, history: [], historyAvailable: false,
  };
}

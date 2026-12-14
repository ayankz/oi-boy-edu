// Test-only adapter, copied exclusively into the disposable visual app.
import { cookies } from "next/headers";
import { Timestamp } from "firebase-admin/firestore";
import { getCourses, getModules, getLessons } from "@/server/wordpress/client";
import { requirePageSession } from "@/server/auth/session";
import type { LessonProgress } from "@/entities/learning-progress";

export async function getDashboardData() {
  await requirePageSession();
  const mode = (await cookies()).get("visual-dashboard-case")?.value ?? "saved";
  const [courses, modules, lessons] = await Promise.all([getCourses(), getModules(), getLessons()]);
  const timestamp = Timestamp.fromDate(new Date("2026-12-16T02:00:00Z"));
  const progress: LessonProgress[] = lessons.filter(lesson => lesson.id !== 301).map(lesson => ({
    courseId: modules.find(module => module.id === lesson.moduleId)!.courseId,
    moduleId: lesson.moduleId, lessonId: lesson.id,
    status: mode === "complete" || lesson.id === 101 ? "completed" : "in_progress",
    completedAt: mode === "complete" || lesson.id === 101 ? timestamp : null,
    updatedAt: timestamp, startedAt: timestamp, quizScore: null,
  }));
  return {
    catalog: mode === "catalog-error" || mode === "empty-catalog-error" ? null : { courses, modules, lessons },
    progress: mode === "progress-error" ? null : mode === "empty" || mode === "empty-catalog-error" ? [] : progress,
  };
}

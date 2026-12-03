import type { LessonProgress } from "./firebase/lesson-progress";
import type { Lesson, Module } from "./wordpress/client";

export function lessonStatus(row?: LessonProgress | null) {
  if (!row) return "Not started";
  return row.status === "completed" ? "Completed" : "In progress";
}

export function courseOutline(modules: Module[], lessons: Lesson[]) {
  const byModule = new Map<number, Lesson[]>();
  for (const lesson of lessons) {
    const list = byModule.get(lesson.moduleId);
    if (list) list.push(lesson);
    else byModule.set(lesson.moduleId, [lesson]);
  }
  return modules.map(module => ({ module, lessons: byModule.get(module.id) ?? [] }));
}

export function completedCount(lessons: Lesson[], progress: Map<number, LessonProgress>) {
  return lessons.filter(lesson => progress.get(lesson.id)?.status === "completed").length;
}

export function indexProgress(rows: LessonProgress[]) {
  return new Map(rows.map(row => [row.lessonId, row]));
}

import "server-only";

import type { Lesson, Module } from "@/entities/learning-content";
import type { LessonProgress } from "@/entities/learning-progress";

type Outline = { module: Module; lessons: Lesson[] }[];
type CourseEntry = { module: Module; lesson: Lesson; row?: LessonProgress };

export function courseEntries(outline: Outline, progress: Map<number, LessonProgress> | null, courseId?: number): CourseEntry[] {
  return outline.filter(group => courseId === undefined || group.module.courseId === courseId)
    .flatMap(group => group.lessons.map(lesson => ({
      lesson, module: group.module, row: progress?.get(lesson.id),
    })));
}

// Callers keep their own eligibility and fallback policies. Only ordering is shared.
export function mostRecentLesson(entries: CourseEntry[]) {
  return [...entries].sort((a, b) => b.row!.updatedAt.toMillis() - a.row!.updatedAt.toMillis())[0];
}

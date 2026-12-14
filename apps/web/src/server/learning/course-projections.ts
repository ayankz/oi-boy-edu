import "server-only";
import sanitizeHtml from "sanitize-html";
import { decodeHTML } from "entities";

import type { Course, Lesson, Module } from "@/entities/learning-content";
import { completedCount, indexProgress, type LessonProgress } from "@/entities/learning-progress";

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

export function startedCourseSummaries(courses: Course[], outline: Outline, rows: LessonProgress[]) {
  const progress = indexProgress(rows);
  const started = new Set(rows.map(row => row.courseId));
  return courses.filter(course => started.has(course.id)).map(course => {
    const entries = courseEntries(outline, progress, course.id).map(entry => ({
      ...entry,
      row: entry.row?.courseId === course.id && entry.row.moduleId === entry.module.id ? entry.row : undefined,
    }));
    const validProgress = indexProgress(entries.flatMap(entry => entry.row ? [entry.row] : []));
    const completed = completedCount(entries.map(entry => entry.lesson), validProgress);
    const inProgress = entries.filter(entry => entry.row?.status === "in_progress").length;
    const total = entries.length;
    const unfinished = entries.filter(entry => entry.row?.status !== "completed");
    const next = mostRecentLesson(unfinished.filter(entry => entry.row)) ?? unfinished[0];
    return { course, total, completed, inProgress, notStarted: total - completed - inProgress,
      percent: total ? Math.floor(completed * 100 / total) : null, next };
  });
}

function plainText(html: string) {
  const separated = html.replace(/<(?:br\b[^>]*|\/(?:p|li|div|h[1-6]))>/gi, " ");
  return decodeHTML(sanitizeHtml(separated, { allowedTags: [], allowedAttributes: {} })).replace(/\s+/g, " ").trim();
}

export function catalogCards(courses: Course[], outline: Outline, progress: Map<number, LessonProgress> | null) {
  return courses.map(course => {
    const href = `/courses/${encodeURIComponent(course.slug)}`;
    const entries = courseEntries(outline, progress, course.id);
    const total = entries.length;
    const completed = entries.filter(entry => entry.row?.status === "completed").length;
    const started = entries.some(entry => entry.row);
    const active = mostRecentLesson(entries.filter(entry => entry.row?.status === "in_progress"));
    const next = active ?? entries.find(entry => !entry.row);
    const status: "Progress unavailable" | "Completed" | "In progress" | "Not started" = !progress ? "Progress unavailable" : started && completed === total ? "Completed" :
      started ? "In progress" : "Not started";

    return {
      href, title: plainText(course.title), description: plainText(course.descriptionHtml),
      lessonTitles: entries.map(entry => plainText(entry.lesson.title)),
      total, completed, status,
      actionHref: status === "In progress" && next
        ? `${href}/${encodeURIComponent(next.module.slug)}/${encodeURIComponent(next.lesson.slug)}` : href,
    };
  });
}

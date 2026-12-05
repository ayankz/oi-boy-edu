import type { Exercise } from "./exercise.schema";

export type Course = {
  id: number;
  slug: string;
  title: string;
  descriptionHtml: string;
};

export type Module = Course & { courseId: number; order: number };

export type Lesson = {
  id: number;
  slug: string;
  title: string;
  explanationHtml: string;
  moduleId: number;
  order: number;
  youtubeVideoId?: string;
  schemaVersion: 1;
  practice: Exercise[];
  quiz: Exercise[];
};

export type LessonPath = {
  courseSlug: string;
  moduleSlug: string;
  lessonSlug: string;
};

export function courseOutline(modules: Module[], lessons: Lesson[]) {
  const byModule = new Map<number, Lesson[]>();
  for (const lesson of lessons) {
    const list = byModule.get(lesson.moduleId);
    if (list) list.push(lesson);
    else byModule.set(lesson.moduleId, [lesson]);
  }
  return modules.map(module => ({ module, lessons: byModule.get(module.id) ?? [] }));
}

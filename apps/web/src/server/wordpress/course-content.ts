import "server-only";
import { getCourseBySlug, getLessonBySlug, getModulesByCourseId, LessonUnavailableError } from "@/server/wordpress/client";

export async function getCourseModule(courseSlug: string, moduleSlug: string) {
  const course = await getCourseBySlug(courseSlug);
  if (!course) return null;

  const modules = await getModulesByCourseId(course.id);
  const selectedModule = modules.find(({ slug }) => slug === moduleSlug);
  return selectedModule ? { course, module: selectedModule } : null;
}

export async function getCourseLesson(courseSlug: string, moduleSlug: string, lessonSlug: string) {
  const selection = await getCourseModule(courseSlug, moduleSlug);
  if (!selection) return null;

  const lesson = await getLessonBySlug(lessonSlug).catch((error: unknown) => {
    if (!(error instanceof LessonUnavailableError)) throw error;
    if (error.moduleId !== undefined && error.moduleId !== selection.module.id) return null;
    return undefined;
  });
  if (lesson === undefined) return { ...selection, lesson: null };
  if (lesson?.moduleId !== selection.module.id) return null;

  return { ...selection, lesson };
}

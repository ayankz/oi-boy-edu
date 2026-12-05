import "server-only";
import { getCourseBySlug, getLessonBySlug, getModulesByCourseId } from "@/server/wordpress/client";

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

  const lesson = await getLessonBySlug(lessonSlug);
  if (lesson?.moduleId !== selection.module.id) return null;

  return { ...selection, lesson };
}

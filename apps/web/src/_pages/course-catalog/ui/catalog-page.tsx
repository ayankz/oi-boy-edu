import { courseOutline } from "@/entities/learning-content";
import { indexProgress } from "@/entities/learning-progress";
import { getUserProgress } from "@/server/learning/lesson-progress";
import { requirePageSession } from "@/server/auth/session";
import { getCourses, getLessons, getModules } from "@/server/wordpress/client";
import { Catalog } from "./catalog";
import { catalogCards } from "@/server/learning/course-projections";

export default async function CoursesPage({ searchParams }: { searchParams?: Promise<{ q?: string | string[] }> }) {
  const query = (await searchParams)?.q;
  const initialQuery = typeof query === "string" ? query : "";
  await requirePageSession();
  const courses = await getCourses();
  if (!courses.length) return <Catalog courses={[]} initialQuery={initialQuery} />;

  const [modules, lessons, progress] = await Promise.all([
    getModules(), getLessons(), getUserProgress().then(indexProgress).catch(() => null),
  ]);
  const outline = courseOutline(modules, lessons);
  const cards = catalogCards(courses, outline, progress);
  return <Catalog key={initialQuery} courses={cards} initialQuery={initialQuery} />;
}

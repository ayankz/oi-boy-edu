import sanitizeHtml from "sanitize-html";
import { decodeHTML } from "entities";
import { courseOutline } from "@/entities/learning-content";
import { indexProgress } from "@/entities/learning-progress";
import { getUserProgress } from "@/server/learning/lesson-progress";
import { requirePageSession } from "@/server/auth/session";
import { getCourses, getLessons, getModules } from "@/server/wordpress/client";
import { Catalog, type CatalogCourse } from "./catalog";
import { courseEntries, mostRecentLesson } from "@/server/learning/course-projections";

function plainText(html: string) {
  const separated = html.replace(/<(?:br\b[^>]*|\/(?:p|li|div|h[1-6]))>/gi, " ");
  return decodeHTML(sanitizeHtml(separated, { allowedTags: [], allowedAttributes: {} })).replace(/\s+/g, " ").trim();
}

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
  const cards = courses.map((course): CatalogCourse => {
    const href = `/courses/${encodeURIComponent(course.slug)}`;
    const entries = courseEntries(outline, progress, course.id);
    const total = entries.length;
    const completed = entries.filter(entry => entry.row?.status === "completed").length;
    const started = entries.some(entry => entry.row);
    const active = mostRecentLesson(entries.filter(entry => entry.row?.status === "in_progress"));
    const next = active ?? entries.find(entry => !entry.row);
    const status = !progress ? "Progress unavailable" : started && completed === total ? "Completed" :
      started ? "In progress" : "Not started";

    return {
      href, title: plainText(course.title), description: plainText(course.descriptionHtml),
      lessonTitles: entries.map(entry => plainText(entry.lesson.title)),
      total, completed, status,
      actionHref: status === "In progress" && next
        ? `${href}/${encodeURIComponent(next.module.slug)}/${encodeURIComponent(next.lesson.slug)}` : href,
    };
  });
  return <Catalog key={initialQuery} courses={cards} initialQuery={initialQuery} />;
}

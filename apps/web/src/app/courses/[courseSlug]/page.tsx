import Link from "next/link";
import { notFound } from "next/navigation";
import { requirePageSession } from "@/lib/firebase/session";
import { getCourseBySlug, getLessons, getModulesByCourseId } from "@/lib/wordpress/client";
import { getUserProgress } from "@/lib/firebase/lesson-progress";
import { completedCount, courseOutline, indexProgress } from "../../../lib/course-progress";
import { WordPressContent, WordPressTitle } from "../wordpress-content";

export default async function CoursePage({ params }: PageProps<"/courses/[courseSlug]">) {
  await requirePageSession();
  const { courseSlug } = await params;
  const course = await getCourseBySlug(courseSlug);
  if (!course) notFound();

  const [modules, lessons] = await Promise.all([
    getModulesByCourseId(course.id), getLessons(),
  ]);
  const outline = courseOutline(modules, lessons);
  const courseLessons = outline.flatMap(group => group.lessons);
  const progress = await getUserProgress(courseLessons.map(lesson => lesson.id)).then(indexProgress).catch(() => null);
  const coursePath = `/courses/${encodeURIComponent(course.slug)}`;

  return (
    <>
      <nav aria-label="Breadcrumb"><Link className="underline" href="/courses">Courses</Link></nav>
      <h1 className="text-xl font-semibold"><WordPressTitle html={course.title} /></h1>
      <WordPressContent html={course.descriptionHtml} />
      <p>{progress ? `${completedCount(courseLessons, progress)} of ${courseLessons.length} lessons completed` : "Progress unavailable. Refresh to retry."}</p>
      <h2 className="font-semibold">Modules</h2>
      {modules.length === 0 ? <p>No modules are published for this course yet.</p> : (
        <ul className="list-disc pl-6">
          {outline.map(({ module, lessons }) => (
            <li key={module.id}>
              <Link className="underline" href={`${coursePath}/${encodeURIComponent(module.slug)}`}>
                <WordPressTitle html={module.title} />
              </Link>
              {progress && ` — ${completedCount(lessons, progress)} of ${lessons.length} lessons completed`}
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

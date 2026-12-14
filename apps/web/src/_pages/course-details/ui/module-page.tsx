import { getTranslations } from "@/shared/i18n/index.server";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requirePageSession } from "@/server/auth/session";
import { getLessonsByModuleId } from "@/server/wordpress/client";
import { getCourseModule } from "@/server/wordpress/course-content";
import { getUserProgress } from "@/server/learning/lesson-progress";
import { completedCount, indexProgress, lessonStatus } from "@/entities/learning-progress";
import { WordPressContent, WordPressTitle } from "@/shared/ui/index.server";

export default async function ModulePage({ params }: PageProps<"/courses/[courseSlug]/[moduleSlug]">) {
  await requirePageSession();
  const t = await getTranslations();
  const { courseSlug, moduleSlug } = await params;
  const selection = await getCourseModule(courseSlug, moduleSlug);
  if (!selection) notFound();

  const { course, module } = selection;
  const lessons = await getLessonsByModuleId(module.id);
  const progress = await getUserProgress(lessons.map(lesson => lesson.id)).then(indexProgress).catch(() => null);
  const coursePath = `/courses/${encodeURIComponent(course.slug)}`;
  const modulePath = `${coursePath}/${encodeURIComponent(module.slug)}`;

  return (
    <>
      <nav aria-label={t("Breadcrumb")}>
        <Link className="underline" href="/courses">{t("Courses")}</Link>
        {" / "}
        <Link className="underline" href={coursePath}><WordPressTitle html={course.title} /></Link>
      </nav>
      <h1 className="text-xl font-semibold"><WordPressTitle html={module.title} /></h1>
      <WordPressContent html={module.descriptionHtml} />
      <p>{progress ? t("Lessons completed: {completed} / {total}", { count: lessons.length, completed: completedCount(lessons, progress), total: lessons.length }) : t("Progress unavailable. Refresh to retry.")}</p>
      <h2 className="font-semibold">{t("Lessons")}</h2>
      {lessons.length === 0 ? <p>{t("No lessons are published for this module yet.")}</p> : (
        <ul className="list-disc pl-6">
          {lessons.map((lesson) => (
            <li key={lesson.id}>
              <Link className="underline" href={`${modulePath}/${encodeURIComponent(lesson.slug)}`}>
                <WordPressTitle html={lesson.title} />
              </Link>
              {progress && ` — ${t(lessonStatus(progress.get(lesson.id)))}`}
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

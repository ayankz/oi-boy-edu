import { formatPercent } from "@/shared/i18n";
import { getLocale, getTranslations } from "@/shared/i18n/index.server";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { refresh } from "next/cache";
import { getLessonProgress, startLesson } from "@/server/learning/lesson-progress";
import { courseOutline } from "@/entities/learning-content";
import { lessonStatus } from "@/entities/learning-progress";
import { LessonOpened } from "@/features/start-lesson";
import { requirePageSession } from "@/server/auth/session";
import { getCourseLesson } from "@/server/wordpress/course-content";
import { getLessons, getModulesByCourseId } from "@/server/wordpress/client";
import { WordPressTitle } from "@/shared/ui/index.server";

import { LessonWorkspace } from "./lesson-workspace";

export default async function LessonPage({ params, searchParams }: PageProps<"/courses/[courseSlug]/[moduleSlug]/[lessonSlug]">) {
  await requirePageSession();
  const t = await getTranslations();
  const locale = await getLocale();
  const { courseSlug, moduleSlug, lessonSlug } = await params;
  const selection = await getCourseLesson(courseSlug, moduleSlug, lessonSlug);
  if (!selection) notFound();
  if (!selection.lesson) return <p role="status">{t("Lesson temporarily unavailable")}</p>;

  const { course, module, lesson } = selection;
  const [modules, lessons] = await Promise.all([getModulesByCourseId(course.id), getLessons()]);
  const outline = courseOutline(modules, lessons);
  const progress = await getLessonProgress(lesson.id).catch(() => undefined);
  const coursePath = `/courses/${encodeURIComponent(course.slug)}`;
  const modulePath = `${coursePath}/${encodeURIComponent(module.slug)}`;

  async function startAction() {
    "use server";
    await startLesson({ courseSlug, moduleSlug, lessonSlug });
    refresh();
  }

  const studioPath = `/studio/${[courseSlug, moduleSlug, lessonSlug].map(encodeURIComponent).join("/")}`;
  if ((await searchParams).stage === "quiz") redirect(`${studioPath}/quiz`);

  return (
    <>
      <nav aria-label={t("Breadcrumb")}>
        <Link className="underline" href="/courses">{t("Courses")}</Link>
        {" / "}
        <Link className="underline" href={coursePath}><WordPressTitle html={course.title} /></Link>
        {" / "}
        <Link className="underline" href={modulePath}><WordPressTitle html={module.title} /></Link>
      </nav>
      <article className="space-y-4">
        <div className="charcoal-speckle rounded-lg bg-inverse-surface p-4 text-inverse-on-surface md:p-6">
          <p className="text-label-md text-brand-orange"><WordPressTitle html={module.title} /></p>
          <p className="font-headline text-headline-md md:text-headline-lg"><WordPressTitle html={course.title} /></p>
        </div>
        <p role="status">{progress === undefined ? t("Progress unavailable. Refresh to retry.") : t(lessonStatus(progress))}</p>
        {progress?.quizScore != null && <p className="font-mono font-medium">{t("Saved quiz score: {score}", { score: formatPercent(locale, progress.quizScore / 100) })}</p>}
        {progress === null && <LessonOpened startAction={startAction} />}
        <div className="grid items-start gap-4 lg:grid-cols-3 lg:gap-6">
          <div className="min-w-0 lg:col-span-2"><LessonWorkspace key={lesson.id} title={<WordPressTitle html={lesson.title} />} videoId={lesson.youtubeVideoId} practiceHref={`/studio/${[courseSlug,moduleSlug,lessonSlug].map(encodeURIComponent).join("/")}/practice`} quizHref={`${studioPath}/quiz`} /></div>
          <aside aria-label={t("Course modules and lessons")} className="space-y-3 rounded-lg border border-outline-variant bg-surface-bright p-4 md:p-6">
            <h2 className="font-headline text-headline-md">{t("Modules & Lessons")}</h2>
            {outline.map(group => <details key={group.module.id} open={group.module.id === module.id || undefined} className="overflow-hidden rounded-lg border border-outline-variant bg-surface-container-low">
              <summary className="cursor-pointer px-3 py-3 text-label-lg"><WordPressTitle html={group.module.title} /> <span className="text-label-md">({group.lessons.length})</span></summary>
              <ul className="space-y-1 border-t border-outline-variant p-2">{group.lessons.map(item => <li key={item.id}><Link href={`${coursePath}/${encodeURIComponent(group.module.slug)}/${encodeURIComponent(item.slug)}`} aria-current={item.id === lesson.id ? "page" : undefined} className={`block min-h-11 rounded px-3 py-2 text-body-md ${item.id === lesson.id ? "bg-primary-container text-on-primary-container" : "hover:bg-surface-container"}`}><WordPressTitle html={item.title} /></Link></li>)}</ul>
            </details>)}
          </aside>
        </div>
      </article>
    </>
  );
}

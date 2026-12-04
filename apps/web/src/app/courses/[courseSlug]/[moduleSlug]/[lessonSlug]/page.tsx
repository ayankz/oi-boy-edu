import Link from "next/link";
import { notFound } from "next/navigation";
import { refresh } from "next/cache";
import { completeLessonWithoutQuiz, getLessonProgress, startLesson, submitQuizAnswers } from "@/lib/firebase/lesson-progress";
import { courseOutline, lessonStatus } from "../../../../../lib/course-progress";
import { LessonOpened } from "../../../lesson-opened";
import { requirePageSession } from "@/lib/firebase/session";
import { getCourseLesson } from "@/lib/wordpress/course-content";
import { getLessons, getModulesByCourseId } from "@/lib/wordpress/client";
import { WordPressTitle } from "../../../wordpress-content";

import { LessonWorkspace } from "../../../lesson-workspace";

export default async function LessonPage({ params }: PageProps<"/courses/[courseSlug]/[moduleSlug]/[lessonSlug]">) {
  await requirePageSession();
  const { courseSlug, moduleSlug, lessonSlug } = await params;
  const selection = await getCourseLesson(courseSlug, moduleSlug, lessonSlug);
  if (!selection) notFound();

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

  async function submitAction(answers: string[]) {
    "use server";
    const score = await submitQuizAnswers({ courseSlug, moduleSlug, lessonSlug }, answers);
    refresh();
    return score;
  }

  async function completeAction() {
    "use server";
    await completeLessonWithoutQuiz({ courseSlug, moduleSlug, lessonSlug });
    refresh();
  }

  return (
    <>
      <nav aria-label="Breadcrumb">
        <Link className="underline" href="/courses">Courses</Link>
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
        <p role="status">{progress === undefined ? "Progress unavailable. Refresh to retry." : lessonStatus(progress)}</p>
        {progress?.quizScore != null && <p>Saved quiz score: {Number(progress.quizScore.toFixed(2))}%</p>}
        {progress === null && <LessonOpened startAction={startAction} />}
        <div className="grid items-start gap-4 lg:grid-cols-3 lg:gap-6">
          <div className="min-w-0 lg:col-span-2"><LessonWorkspace key={lesson.id} title={<WordPressTitle html={lesson.title} />} videoId={lesson.youtubeVideoId} practice={lesson.practice} quiz={lesson.quiz}
            submitAction={submitAction} completeAction={progress?.status === "completed" ? undefined : completeAction} /></div>
          <aside aria-label="Course modules and lessons" className="space-y-3 rounded-lg border border-outline-variant bg-surface-bright p-4 md:p-6">
            <h2 className="font-headline text-headline-md">Modules &amp; Lessons</h2>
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

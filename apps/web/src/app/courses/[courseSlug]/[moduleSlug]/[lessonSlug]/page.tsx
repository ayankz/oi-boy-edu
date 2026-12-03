import Link from "next/link";
import { notFound } from "next/navigation";
import { refresh } from "next/cache";
import { completeLessonWithoutQuiz, getLessonProgress, startLesson, submitQuizAnswers } from "@/lib/firebase/lesson-progress";
import { lessonStatus } from "../../../../../lib/course-progress";
import { LessonOpened } from "../../../lesson-opened";
import { requirePageSession } from "@/lib/firebase/session";
import { getCourseLesson } from "@/lib/wordpress/course-content";
import { WordPressContent, WordPressTitle } from "../../../wordpress-content";

import { LessonExercises } from "../../../lesson-exercises";

export default async function LessonPage({ params }: PageProps<"/courses/[courseSlug]/[moduleSlug]/[lessonSlug]">) {
  await requirePageSession();
  const { courseSlug, moduleSlug, lessonSlug } = await params;
  const selection = await getCourseLesson(courseSlug, moduleSlug, lessonSlug);
  if (!selection) notFound();

  const { course, module, lesson } = selection;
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
        <h1 className="text-xl font-semibold"><WordPressTitle html={lesson.title} /></h1>
        <p role="status">{progress === undefined ? "Progress unavailable. Refresh to retry." : lessonStatus(progress)}</p>
        {progress?.quizScore != null && <p>Saved quiz score: {Number(progress.quizScore.toFixed(2))}%</p>}
        {progress === null && <LessonOpened startAction={startAction} />}
        <WordPressContent html={lesson.explanationHtml} />
        {lesson.youtubeVideoId && (
          <iframe
            className="aspect-video w-full"
            src={`https://www.youtube-nocookie.com/embed/${lesson.youtubeVideoId}`}
            title="Lesson video"
            loading="lazy"
            allowFullScreen
          />
        )}
        {!lesson.explanationHtml.trim() && !lesson.youtubeVideoId && <p>No lesson content is available yet.</p>}
        <LessonExercises key={lesson.id} practice={lesson.practice} quiz={lesson.quiz}
          submitAction={submitAction} completeAction={progress?.status === "completed" ? undefined : completeAction} />
      </article>
    </>
  );
}

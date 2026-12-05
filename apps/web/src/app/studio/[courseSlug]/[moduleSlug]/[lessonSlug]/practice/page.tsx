import { notFound } from "next/navigation";
import { refresh } from "next/cache";
import { requirePageSession } from "@/lib/firebase/session";
import { getCourseLesson } from "@/lib/wordpress/course-content";
import {
  completeLessonWithoutQuiz,
  getLessonProgress,
  startLesson,
} from "@/lib/firebase/lesson-progress";
import { WordPressTitle } from "../../../../../courses/wordpress-content";
import { LessonOpened } from "../../../../../courses/lesson-opened";
import { Practice } from "../../../../practice";

export default async function PracticePage({
  params,
}: PageProps<"/studio/[courseSlug]/[moduleSlug]/[lessonSlug]/practice">) {
  const session = await requirePageSession();
  const { courseSlug, moduleSlug, lessonSlug } = await params;
  const selection = await getCourseLesson(courseSlug, moduleSlug, lessonSlug);
  if (!selection) notFound();
  const { lesson, course, module } = selection;
  const progress = await getLessonProgress(lesson.id).catch(() => undefined);
  const path = [courseSlug, moduleSlug, lessonSlug]
    .map(encodeURIComponent)
    .join("/");
  async function startAction() {
    "use server";
    await startLesson({ courseSlug, moduleSlug, lessonSlug });
    refresh();
  }

  async function completeAction() {
    "use server";
    await completeLessonWithoutQuiz({ courseSlug, moduleSlug, lessonSlug });
    refresh();
  }

  return (
    <>
      {progress === null && <LessonOpened startAction={startAction} />}
      <Practice
        key={lesson.id}
        exercises={lesson.practice}
        lessonHref={`/courses/${path}`}
        course={<WordPressTitle html={course.title} />}
        context={
          <>
            <WordPressTitle html={module.title} /> •{" "}
            <WordPressTitle html={lesson.title} />
          </>
        }
        user={session.name || session.email || "Account"}
        completeAction={
          !lesson.quiz.length && progress?.status !== "completed"
            ? completeAction
            : undefined
        }
      />
    </>
  );
}

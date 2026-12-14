import { getTranslations } from "@/shared/i18n/index.server";
import { notFound } from "next/navigation";
import { refresh } from "next/cache";
import { requirePageSession } from "@/server/auth/session";
import { getCourseLesson } from "@/server/wordpress/course-content";
import {
  completeLessonWithoutQuiz,
  getLessonProgress,
  startLesson,
} from "@/server/learning/lesson-progress";
import { WordPressTitle } from "@/shared/ui/index.server";
import { LessonOpened } from "@/features/start-lesson";
import { Practice } from "@/widgets/learning-studio";

export default async function PracticePage({
  params,
}: PageProps<"/studio/[courseSlug]/[moduleSlug]/[lessonSlug]/practice">) {
  const session = await requirePageSession();
  const t = await getTranslations();
  const { courseSlug, moduleSlug, lessonSlug } = await params;
  const selection = await getCourseLesson(courseSlug, moduleSlug, lessonSlug);
  if (!selection) notFound();
  if (!selection.lesson) return <p role="status">{t("Lesson temporarily unavailable")}</p>;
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
        user={session.name || session.email || t("Account")}
        completeAction={
          !lesson.quiz.length && progress?.status !== "completed"
            ? completeAction
            : undefined
        }
      />
    </>
  );
}

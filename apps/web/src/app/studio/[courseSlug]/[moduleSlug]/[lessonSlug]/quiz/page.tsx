import { notFound } from "next/navigation";
import { refresh } from "next/cache";
import { requirePageSession } from "@/lib/firebase/session";
import { getCourseLesson } from "@/lib/wordpress/course-content";
import {
  submitQuizAnswers,
  getLessonProgress,
  startLesson,
} from "@/lib/firebase/lesson-progress";
import { WordPressTitle } from "../../../../../courses/wordpress-content";
import { LessonOpened } from "../../../../../courses/lesson-opened";
import { Quiz } from "../../../../quiz";

export default async function QuizPage({
  params,
}: PageProps<"/studio/[courseSlug]/[moduleSlug]/[lessonSlug]/quiz">) {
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

  async function submitAction(answers: string[]) {
    "use server";
    const score = await submitQuizAnswers(
      { courseSlug, moduleSlug, lessonSlug },
      answers,
    );
    refresh();
    return score;
  }

  return (
    <>
      {progress === null && <LessonOpened startAction={startAction} />}
      <Quiz
        key={lesson.id}
        exercises={lesson.quiz}
        lessonHref={`/courses/${path}`}
        course={<WordPressTitle html={course.title} />}
        context={
          <>
            <WordPressTitle html={module.title} /> •{" "}
            <WordPressTitle html={lesson.title} />
          </>
        }
        user={session.name || session.email || "Account"}
        submitAction={submitAction}
      />
    </>
  );
}

import "server-only";

import { scoreExercises, type LessonPath } from "@/entities/learning-content";
import { getCourseLesson } from "@/server/wordpress/course-content";
import { userProgressCollection, saveLessonProgress } from "./progress-repository";

export { getLessonProgress, getUserProgress } from "./progress-repository";
export type { LessonProgress } from "@/entities/learning-progress";

type Attempt = { kind: "start" } | { kind: "quiz"; answers: string[] } | { kind: "manual" };

async function recordProgress(path: LessonPath, attempt: Attempt) {
  const collection = await userProgressCollection();
  const selection = await getCourseLesson(path.courseSlug, path.moduleSlug, path.lessonSlug);
  if (!selection?.lesson) throw new Error("Lesson not found in this course and module");
  const { course, module, lesson } = selection;

  let quizScore: number | null = null;
  if (attempt.kind === "quiz") {
    if (!lesson.quiz.length) throw new Error("This lesson has no quiz");
    const { answers } = attempt;
    if (!Array.isArray(answers) || answers.length !== lesson.quiz.length ||
        !Array.from(answers).every(answer => typeof answer === "string")) {
      throw new Error("Expected one answer per quiz question");
    }
    quizScore = scoreExercises(lesson.quiz, answers) * 100 / lesson.quiz.length;
  } else if (attempt.kind === "manual" && lesson.quiz.length) {
    throw new Error("Pass the quiz to complete this lesson");
  }

  const completed = attempt.kind === "manual" || (quizScore !== null && quizScore >= 80);
  await saveLessonProgress(collection, course, module, lesson, attempt, quizScore, completed);
  return quizScore;
}

export async function startLesson(path: LessonPath) {
  await recordProgress(path, { kind: "start" });
}

export async function submitQuizAnswers(path: LessonPath, answers: string[]) {
  return (await recordProgress(path, { kind: "quiz", answers }))!;
}

export async function completeLessonWithoutQuiz(path: LessonPath) {
  await recordProgress(path, { kind: "manual" });
}

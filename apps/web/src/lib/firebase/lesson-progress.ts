import "server-only";

import { FieldPath, FieldValue, getFirestore, type Timestamp } from "firebase-admin/firestore";
import { scoreExercises } from "../exercise-engine";
import { getCourseLesson } from "../wordpress/course-content";
import { getFirebaseAdminApp } from "./admin";
import { getSession } from "./session";

type LessonPath = { courseSlug: string; moduleSlug: string; lessonSlug: string };

export type LessonProgress = {
  courseId: number;
  moduleId: number;
  lessonId: number;
  status: "in_progress" | "completed";
  quizScore: number | null;
  startedAt: Timestamp;
  completedAt: Timestamp | null;
  updatedAt: Timestamp;
};

async function userProgressCollection() {
  const session = await getSession();
  if (!session) throw new Error("Authentication required");
  if (!session.uid || session.uid.includes("/")) throw new Error("Invalid user document ID");
  return getFirestore(getFirebaseAdminApp())
    .collection("users").doc(session.uid).collection("lessonProgress");
}

type Attempt = { kind: "start" } | { kind: "quiz"; answers: string[] } | { kind: "manual" };

async function recordProgress(path: LessonPath, attempt: Attempt) {
  const collection = await userProgressCollection();
  const selection = await getCourseLesson(path.courseSlug, path.moduleSlug, path.lessonSlug);
  if (!selection) throw new Error("Lesson not found in this course and module");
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
  const ref = collection.doc(String(lesson.id));
  await collection.firestore.runTransaction(async transaction => {
    const snapshot = await transaction.get(ref);
    if (snapshot.exists && (attempt.kind === "start" || snapshot.get("status") === "completed")) return;

    if (snapshot.exists && !completed && snapshot.get("quizScore") === quizScore &&
        snapshot.get("courseId") === course.id && snapshot.get("moduleId") === module.id) return;

    const now = FieldValue.serverTimestamp();
    const fields = {
      courseId: course.id,
      moduleId: module.id,
      lessonId: lesson.id,
      status: completed ? "completed" : "in_progress",
      quizScore,
      completedAt: completed ? now : null,
      updatedAt: now,
    };
    if (snapshot.exists) transaction.update(ref, fields);
    else transaction.create(ref, { ...fields, startedAt: now });
  });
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

export async function getLessonProgress(lessonId: number): Promise<LessonProgress | null> {
  const collection = await userProgressCollection();
  const snapshot = await collection.doc(String(lessonId)).get();
  return (snapshot.data() as LessonProgress | undefined) ?? null;
}

export async function getUserProgress(lessonIds?: number[]): Promise<LessonProgress[]> {
  const collection = await userProgressCollection();
  if (!lessonIds) {
    const snapshot = await collection.get();
    return snapshot.docs.map(doc => doc.data() as LessonProgress);
  }

  // Firestore accepts up to 30 document IDs per "in" query.
  const reads = [];
  for (let i = 0; i < lessonIds.length; i += 30) {
    const ids = lessonIds.slice(i, i + 30).map(String);
    reads.push(collection.where(FieldPath.documentId(), "in", ids).get());
  }
  const snapshots = await Promise.all(reads);
  return snapshots.flatMap(snapshot => snapshot.docs.map(doc => doc.data() as LessonProgress));
}

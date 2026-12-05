import "server-only";

import { FieldPath, FieldValue, getFirestore } from "firebase-admin/firestore";
import type { LessonProgress } from "@/entities/learning-progress";
import { getFirebaseAdminApp } from "@/server/firebase/admin";
import { getSession } from "@/server/auth/session";

export async function userProgressCollection() {
  const session = await getSession();
  if (!session) throw new Error("Authentication required");
  if (!session.uid || session.uid.includes("/")) throw new Error("Invalid user document ID");
  return getFirestore(getFirebaseAdminApp())
    .collection("users").doc(session.uid).collection("lessonProgress");
}

export async function saveLessonProgress(
  collection: Awaited<ReturnType<typeof userProgressCollection>>,
  course: { id: number },
  module: { id: number },
  lesson: { id: number },
  attempt: { kind: "start" | "quiz" | "manual" },
  quizScore: number | null,
  completed: boolean,
) {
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

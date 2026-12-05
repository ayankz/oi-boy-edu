// The UI needs timestamp ordering, not a dependency on the Firebase Admin SDK.
// Firestore timestamps already satisfy this contract; no conversion or validation is added.
type ProgressTimestamp = { toMillis(): number };

export type LessonProgress = {
  courseId: number;
  moduleId: number;
  lessonId: number;
  status: "in_progress" | "completed";
  quizScore: number | null;
  startedAt: ProgressTimestamp;
  completedAt: ProgressTimestamp | null;
  updatedAt: ProgressTimestamp;
};

export function lessonStatus(row?: LessonProgress | null) {
  if (!row) return "Not started";
  return row.status === "completed" ? "Completed" : "In progress";
}

export function completedCount(lessons: { id: number }[], progress: Map<number, LessonProgress>) {
  return lessons.filter(lesson => progress.get(lesson.id)?.status === "completed").length;
}

export function indexProgress(rows: LessonProgress[]) {
  return new Map(rows.map(row => [row.lessonId, row]));
}

export async function getUserProgress() {
  return [];
}
export async function getLessonProgress() { return null; }
export async function startLesson() {}
// Grade the synthetic fixture with the same pure engine as the production server.
export async function submitQuizAnswers(_selection: unknown, answers: string[]) {
  const { scoreExercises } = await import("@/entities/learning-content");
  const { default: questions } = await import("./practice.json");
  return scoreExercises(questions as import("@/entities/learning-content").Exercise[], answers) / questions.length * 100;
}
export async function completeLessonWithoutQuiz() {}

import type { Exercise } from "./schemas/exercise.schema";

export function expectedAnswers(exercise: Exercise): string[] {
  switch (exercise.type) {
    case "single_choice":
      return [exercise.correctAnswer];
    case "word_ordering":
      return [exercise.correctOrder.join(" ")];
    default:
      return exercise.acceptedAnswers;
  }
}

function normalize(text: string) {
  return text.trim().replace(/\s+/g, " ").toLowerCase();
}

export function isCorrect(exercise: Exercise, answer: string): boolean {
  if (!answer.trim()) return false;
  if (exercise.type === "single_choice") return answer === exercise.correctAnswer;
  return expectedAnswers(exercise).some(expected => normalize(expected) === normalize(answer));
}

export function scoreExercises(exercises: Exercise[], answers: string[]): number {
  return exercises.filter((exercise, index) => isCorrect(exercise, answers[index] ?? "")).length;
}

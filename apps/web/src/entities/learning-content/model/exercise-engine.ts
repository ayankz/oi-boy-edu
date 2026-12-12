import type { Exercise } from "./exercise.schema";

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

function normalize(text: string, type: Exercise["type"]) {
  const normalized = text.trim().replace(/\s+/g, " ").toLowerCase();
  // Word ordering compares the supplied tokens, including their punctuation.
  if (type === "word_ordering") return normalized;
  // Ignore one optional sentence terminator, preserving internal punctuation
  // and repeated punctuation. Contractions remain exercise-specific answers.
  return normalized.replace(/[‘’]/g, "'").replace(/[.?]$/, "").trimEnd();
}

export function isCorrect(exercise: Exercise, answer: string): boolean {
  if (!answer.trim()) return false;
  if (exercise.type === "single_choice") return answer === exercise.correctAnswer;
  const normalizedAnswer = normalize(answer, exercise.type);
  return !!normalizedAnswer && expectedAnswers(exercise).some(
    expected => normalize(expected, exercise.type) === normalizedAnswer,
  );
}

export function scoreExercises(exercises: Exercise[], answers: string[]): number {
  return exercises.filter((exercise, index) => isCorrect(exercise, answers[index] ?? "")).length;
}

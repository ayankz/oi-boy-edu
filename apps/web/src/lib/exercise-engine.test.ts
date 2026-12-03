import { expect, it } from "vitest";
import type { Exercise } from "./schemas/exercise.schema";
import { isCorrect, scoreExercises } from "./exercise-engine";

const base = { id: "1", level: "A1", instruction: "Answer", question: "Question", explanation: "Explanation" } as const;

const choice: Exercise = { ...base, type: "single_choice", options: ["I", "i"], correctAnswer: "I" };
const ordering: Exercise = { ...base, type: "word_ordering", words: ["go", "we", "go"], correctOrder: ["we", "go", "go"] };

it("matches the exact selected option", () => {
  expect(isCorrect(choice, "I")).toBe(true);
  expect(isCorrect(choice, "i")).toBe(false);
});

it.each(["fill_in_the_blank", "error_correction", "sentence_transformation"] as const)(
  "accepts listed alternatives with normalized case and spacing for %s", type => {
    const exercise = { ...base, type, acceptedAnswers: ["I am.", "I'm."] };
    expect(isCorrect(exercise, " i   AM. ")).toBe(true);
    expect(isCorrect(exercise, "I'm.")).toBe(true);
    expect(isCorrect(exercise, "I am")).toBe(false);
    expect(isCorrect(exercise, " ")).toBe(false);
  },
);

it("requires every word in order, including repeated words", () => {
  expect(isCorrect(ordering, "We go go")).toBe(true);
  expect(isCorrect(ordering, "go we go")).toBe(false);
  expect(isCorrect(ordering, "we go")).toBe(false);
});

it("scores each question once and treats missing answers as incorrect", () => {
  expect(scoreExercises([choice, ordering], ["I", "we go go"])).toBe(2);
  expect(scoreExercises([choice, ordering], ["I"])).toBe(1);
  expect(scoreExercises([choice, ordering], ["i", "go we go"])).toBe(0);
  expect(scoreExercises([], [])).toBe(0);
});

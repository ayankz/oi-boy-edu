import { describe, expect, it } from "vitest";
import type { Exercise } from "./exercise.schema";
import { expectedAnswers, isCorrect, scoreExercises } from "./exercise-engine";

const base = { id: "1", level: "A1", instruction: "Answer", question: "Question", explanation: "Explanation" } as const;

const choice: Exercise = { ...base, type: "single_choice", options: ["I", "i"], correctAnswer: "I" };
const ordering: Exercise = { ...base, type: "word_ordering", words: ["go", "we", "go"], correctOrder: ["we", "go", "go"] };

it("matches the exact selected option", () => {
  expect(isCorrect(choice, "I")).toBe(true);
  for (const answer of ["i", " I ", "I.", "I?"]) {
    expect(isCorrect(choice, answer), answer).toBe(false);
  }
});

describe.each(["fill_in_the_blank", "error_correction", "sentence_transformation"] as const)(
  "%s", type => {
    const exercise = { ...base, type, acceptedAnswers: ["I have finished.", "I've finished."] };

    it("accepts formatting variations and explicitly listed contractions", () => {
      for (const answer of [
        "I have finished.", "I have finished", "i have finished", "  I have finished.  ",
        "I  have\tfinished.\n", "I've finished.", "I've finished", "I’ve finished.",
        "I‘ve finished", "  i’VE   finished  ",
      ]) {
        expect(isCorrect(exercise, answer), answer).toBe(true);
      }
    });

    it("normalizes accepted answers too and keeps multiple alternatives", () => {
      const alternatives = { ...exercise, acceptedAnswers: ["  I’ve  FINISHED  ", "I have completed it."] };
      expect(isCorrect(alternatives, "I've finished.")).toBe(true);
      expect(isCorrect(alternatives, "i have completed it")).toBe(true);
      expect(isCorrect(alternatives, "I have finished")).toBe(false);
    });

    it("accepts questions with or without a terminal question mark", () => {
      for (const expected of ["Have you ever been to Astana?", "Have you ever been to Astana"]) {
        const question = { ...exercise, acceptedAnswers: [expected] };
        for (const answer of ["Have you ever been to Astana?", " have YOU ever  been to Astana "]) {
          expect(isCorrect(question, answer), answer).toBe(true);
        }
      }
    });

    it("rejects grammar errors, missing apostrophes, internal punctuation and empty answers", () => {
      for (const answer of [
        "I has finished.", "I have finish.", "I have went.", "Ive finished.",
        "I finished.", "Have I finished.", "I, have finished.", "I' ve finished.",
        "I have.finished.", "I have finished!", "I have finished..", "I have finished??",
        "", " \t\n", ".", "?",
      ]) {
        expect(isCorrect(exercise, answer), answer).toBe(false);
      }
    });

    it("preserves required word order, been/gone and negative meaning", () => {
      const experience = { ...exercise, acceptedAnswers: ["I have never been to Almaty."] };
      for (const answer of [
        "I never have been to Almaty", "I have never gone to Almaty",
        "I have been to Almaty", "I have not never been to Almaty",
      ]) {
        expect(isCorrect(experience, answer), answer).toBe(false);
      }
      const shortAnswer = { ...exercise, acceptedAnswers: ["No, I haven't."] };
      expect(isCorrect(shortAnswer, "No, I haven’t")).toBe(true);
      expect(isCorrect(shortAnswer, "No I haven't")).toBe(false);
    });

    it("does not expand ambiguous contractions or override contraction requirements", () => {
      for (const accepted of ["He has finished.", "He is finished."]) {
        expect(isCorrect({ ...exercise, acceptedAnswers: [accepted] }, "He's finished")).toBe(false);
      }
      const contracted = { ...exercise, acceptedAnswers: ["He's finished."] };
      expect(isCorrect(contracted, "He’s finished")).toBe(true);
      expect(isCorrect(contracted, "He has finished")).toBe(false);
      expect(isCorrect(contracted, "He is finished")).toBe(false);
      const explicit = { ...exercise, acceptedAnswers: ["He's finished.", "He has finished."] };
      expect(isCorrect(explicit, "He has finished")).toBe(true);
      expect(isCorrect(explicit, "He is finished")).toBe(false);
    });

    it("preserves content and submitted answers for display", () => {
      const acceptedAnswers = ["I have finished.", "I've finished."];
      const original = { ...exercise, acceptedAnswers };
      const before = structuredClone(original);
      const answers = ["  i’ve   finished  "];
      expect(scoreExercises([original], answers)).toBe(1);
      expect(original).toEqual(before);
      expect(expectedAnswers(original)).toEqual(acceptedAnswers);
      expect(answers).toEqual(["  i’ve   finished  "]);
    });
  },
);

it("requires every word in order, including repeated words", () => {
  expect(isCorrect(ordering, "We go go")).toBe(true);
  expect(isCorrect(ordering, "go we go")).toBe(false);
  expect(isCorrect(ordering, "we go")).toBe(false);
});

it("preserves word ordering token punctuation and apostrophes", () => {
  const tokens = { ...ordering, words: ["I've", "finished."], correctOrder: ["I've", "finished."] };
  expect(isCorrect(tokens, "  I'VE  finished. ")).toBe(true);
  for (const answer of ["I've finished", "I’ve finished.", "I have finished.", "finished. I've"]) {
    expect(isCorrect(tokens, answer), answer).toBe(false);
  }
});

it("scores each question once and treats missing answers as incorrect", () => {
  expect(scoreExercises([choice, ordering], ["I", "we go go"])).toBe(2);
  expect(scoreExercises([choice, ordering], ["I"])).toBe(1);
  expect(scoreExercises([choice, ordering], ["i", "go we go"])).toBe(0);
  expect(scoreExercises([], [])).toBe(0);
});

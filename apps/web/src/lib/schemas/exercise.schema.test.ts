import { describe, it, expect } from "vitest";
import { ExerciseSchema } from "./exercise.schema";

const validExercise = {
    id: "u01-p001",
    type: "single_choice",
    instruction: "Choose the correct answer.",
    question: "She ___ happy.",
    level: "A1",
    options: ["am", "is", "are"],
    correctAnswer: "is",
    explanation: "We use 'is' with she.",
};

describe("SingleChoiceSchema", () => {
    it("accepts a valid exercise", () => {
        const result = ExerciseSchema.safeParse(validExercise);

        if (!result.success) {
            console.log(result.error.issues);
        }

        expect(result.success).toBe(true);
    });

    it("rejects an answer not present in options", () => {
        const result = ExerciseSchema.safeParse({
            ...validExercise,
            correctAnswer: "was",
        });

        expect(result.success).toBe(false);
    });

    it("rejects duplicate options", () => {
        const result = ExerciseSchema.safeParse({
            ...validExercise,
            options: ["am", "is", "is"],
        });

        expect(result.success).toBe(false);
    });
});
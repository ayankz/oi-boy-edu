import { z } from "zod";

export const LevelSchema = z.enum([
    "A1",
    "A2",
    "B1",
    "B2",
    "C1",
    "C2",
]);

export const BaseExerciseSchema = z.object({
    id: z.string().min(1),
    instruction: z.string().min(1),
    question: z.string().min(1),
    level: LevelSchema,
    hint: z.string().optional(),
    explanation: z.string().min(1),
});
export const SingleChoiceSchema = BaseExerciseSchema
    .extend({
        type: z.literal("single_choice"),
        options: z.array(z.string().min(1)).min(2),
        correctAnswer: z.string().min(1),
    })
    .refine(
        (data) => data.options.includes(data.correctAnswer),
        {
            message: "Correct answer must be one of the options",
            path: ["correctAnswer"],
        }
    )
    .refine(
        (data) => new Set(data.options).size === data.options.length,
        {
            message: "Options must be unique",
            path: ["options"],
        }
    );

export const FillInTheBlankSchema = BaseExerciseSchema.extend({
    type: z.literal("fill_in_the_blank"),
    acceptedAnswers: z.array(z.string().min(1)).min(1),
});

export const WordOrderingSchema = BaseExerciseSchema.extend({
    type: z.literal("word_ordering"),
    words: z.array(z.string().min(1)).min(2),
    correctOrder: z.array(z.string().min(1)).min(2),
}).refine(
    (data) =>
        JSON.stringify([...data.words].sort()) ===
        JSON.stringify([...data.correctOrder].sort()),
    {
        message: "Correct order must contain the same words",
        path: ["correctOrder"],
    }
);

export const ErrorCorrectionSchema = BaseExerciseSchema.extend({
    type: z.literal("error_correction"),
    acceptedAnswers: z.array(z.string().min(1)).min(1),
});

export const SentenceTransformationSchema = BaseExerciseSchema.extend({
    type: z.literal("sentence_transformation"),
    acceptedAnswers: z.array(z.string().min(1)).min(1),
});

export const ExerciseSchema = z.discriminatedUnion("type", [
    SingleChoiceSchema,
    FillInTheBlankSchema,
    WordOrderingSchema,
    ErrorCorrectionSchema,
    SentenceTransformationSchema,
]);

export type Exercise = z.infer<typeof ExerciseSchema>;

export type SingleChoice = z.infer<
    typeof SingleChoiceSchema
>;
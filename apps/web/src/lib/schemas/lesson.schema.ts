import { z } from "zod";
import { ExerciseSchema } from "./exercise.schema";

export const ExerciseListSchema = z
    .array(ExerciseSchema)
    .min(1)
    .refine(
        (exercises) =>
            new Set(exercises.map((e) => e.id)).size ===
            exercises.length,
        {
            message: "Exercise IDs must be unique",
        }
    );

export const LessonContentSchema = z.object({
    schemaVersion: z.literal(1),
    practice: ExerciseListSchema,
    quiz: ExerciseListSchema,
});

export type LessonContent = z.infer<
    typeof LessonContentSchema
>;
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

export const LessonImportSchema = LessonContentSchema.extend({
    course: z.object({
        slug: z.string().min(1),
    }),

    module: z.object({
        slug: z.string().min(1),
    }),

    lesson: z.object({
        title: z.string().min(1),
        slug: z.string().min(1),
        order: z.number().int().positive(),
        explanation: z.string().min(1),
        youtubeVideoId: z.string()
            .regex(/^[a-zA-Z0-9_-]{11}$/)
            .optional(),
    }),
});

export type LessonImport = z.infer<
    typeof LessonImportSchema
>;
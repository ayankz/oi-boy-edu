import "server-only";

import { z } from "zod";
import type { Course, Module, Lesson } from "@/entities/learning-content";
import { ExerciseListSchema } from "@/entities/learning-content";

const positiveInteger = z.number().int().positive();
const rendered = z.object({ rendered: z.string() });

const PublishedPostSchema = z.object({
  id: positiveInteger,
  slug: z.string().min(1),
  status: z.literal("publish"),
  title: rendered,
  content: rendered,
});

export const CourseSchema = PublishedPostSchema.transform((post): Course => ({
  id: post.id,
  slug: post.slug,
  title: post.title.rendered,
  descriptionHtml: post.content.rendered,
}));

export const ModuleSchema = PublishedPostSchema.extend({
  acf: z.object({
    course: positiveInteger,
    order: positiveInteger,
  }),
}).transform((post): Module => ({
  id: post.id,
  slug: post.slug,
  title: post.title.rendered,
  descriptionHtml: post.content.rendered,
  courseId: post.acf.course,
  order: post.acf.order,
}));

const ExerciseJsonSchema = z.string().nullish().transform((value, context): unknown => {
  if (!value?.trim()) return [];
  try {
    return JSON.parse(value);
  } catch {
    context.issues.push({
      code: "custom",
      message: "Expected a JSON-encoded exercise list",
      input: value,
    });
    return z.NEVER;
  }
}).pipe(z.union([z.tuple([]), ExerciseListSchema]));

export const LessonSchema = PublishedPostSchema.extend({
  acf: z.object({
    module: positiveInteger,
    order: positiveInteger,
    youtube_video_id: z.string().nullish()
      .transform((value) => value?.trim() || undefined)
      .pipe(z.string().regex(/^[a-zA-Z0-9_-]{11}$/).optional()),
    practice: ExerciseJsonSchema,
    quiz: ExerciseJsonSchema,
  }),
}).transform((post): Lesson => ({
  id: post.id,
  slug: post.slug,
  title: post.title.rendered,
  explanationHtml: post.content.rendered,
  moduleId: post.acf.module,
  order: post.acf.order,
  youtubeVideoId: post.acf.youtube_video_id,
  // The importer validates version 1 but stores only the exercise lists.
  schemaVersion: 1 as const,
  practice: post.acf.practice,
  quiz: post.acf.quiz,
}));

export type { Course, Module, Lesson } from "@/entities/learning-content";

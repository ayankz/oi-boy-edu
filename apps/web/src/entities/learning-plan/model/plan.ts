import { z } from "zod";

const id = z.number().int().positive();
export const MAX_PLAN_COURSES = 20;
export const MAX_LESSONS_PER_DAY = 10;
export const PlanSettingsSchema = z.strictObject({
  timeZone: z.string().min(1).max(100).refine(value => {
    try { new Intl.DateTimeFormat("en", { timeZone: value }); return !/^[+-]/.test(value); }
    catch { return false; }
  }, "Expected an IANA time zone"),
  courses: z.array(z.strictObject({
    courseId: id,
    weekdays: z.array(z.number().int().min(1).max(7)).min(1).max(7)
      .refine(days => new Set(days).size === days.length, "Duplicate weekday"),
    lessonsPerDay: z.number().int().min(1).max(MAX_LESSONS_PER_DAY),
  })).max(MAX_PLAN_COURSES).refine(courses => new Set(courses.map(course => course.courseId)).size === courses.length,
    "Duplicate course"),
});

export type PlanSettings = z.infer<typeof PlanSettingsSchema>;
export const ExpectedRevisionSchema = z.number().int().nonnegative();
// Stored records include server timestamps; validate domain fields and strip metadata.
export const LearningPlanSchema = PlanSettingsSchema.extend({
  schemaVersion: z.literal(1), revision: id,
}).strip();
export const DailyPlanSchema = z.object({
  schemaVersion: z.literal(1),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine(value => {
    const parsed = new Date(`${value}T00:00:00Z`);
    return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
  }, "Invalid calendar date"),
  timeZone: PlanSettingsSchema.shape.timeZone,
  planRevision: id,
  courses: z.array(z.object({
    courseId: id,
    lessons: z.array(z.object({ moduleId: id, lessonId: id })).max(MAX_LESSONS_PER_DAY),
  })).max(MAX_PLAN_COURSES),
}).refine(day => new Set(day.courses.map(course => course.courseId)).size === day.courses.length,
  "Duplicate course").refine(day => {
    const lessons = day.courses.flatMap(course => course.lessons.map(lesson => lesson.lessonId));
    return new Set(lessons).size === lessons.length;
  }, "Duplicate lesson");
// Validate only fields consumed by scheduling. Progress storage and writes stay unchanged.
export const CompletionSchema = z.object({
  courseId: id, moduleId: id, lessonId: id, status: z.enum(["in_progress", "completed"]),
});
export type LearningPlan = z.infer<typeof LearningPlanSchema>;
export type DailyPlan = z.infer<typeof DailyPlanSchema>;
export type AssignedLesson = DailyPlan["courses"][number]["lessons"][number];

export function canReuseDailyPlan(day: DailyPlan, plan: LearningPlan) {
  return day.courses.some(course => course.lessons.length > 0) || day.planRevision === plan.revision;
}

// Structural inputs keep domain slices independent of content/progress entities.
export type PlanCatalog = {
  courses: { id: number }[];
  modules: { id: number; courseId: number; order: number }[];
  lessons: { id: number; moduleId: number; order: number }[];
};
export type Completion = { courseId: number; moduleId: number; lessonId: number; status: string };

export function localDay(now: Date, timeZone: string) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone, year: "numeric", month: "2-digit", day: "2-digit",
  }).formatToParts(now);
  const part = (type: string) => parts.find(part => part.type === type)!.value;
  const date = `${part("year")}-${part("month")}-${part("day")}`;
  const weekday = new Date(`${date}T00:00:00Z`).getUTCDay() || 7;
  return { date, weekday };
}

const compareOrder = (a: { order: number; id: number }, b: { order: number; id: number }) =>
  a.order - b.order || a.id - b.id;

export function generateDailyPlan(plan: LearningPlan, catalog: PlanCatalog, progress: Completion[], now: Date): DailyPlan {
  const { date, weekday } = localDay(now, plan.timeZone);
  const published = new Set(catalog.courses.map(course => course.id));
  const completed = new Set(progress.filter(row => row.status === "completed")
    .map(row => `${row.courseId}/${row.moduleId}/${row.lessonId}`));
  return {
    schemaVersion: 1, date, timeZone: plan.timeZone, planRevision: plan.revision,
    courses: plan.courses.filter(course => published.has(course.courseId) && course.weekdays.includes(weekday))
      .map(schedule => ({
        courseId: schedule.courseId,
        lessons: [...catalog.modules].filter(module => module.courseId === schedule.courseId).sort(compareOrder)
          .flatMap(module => [...catalog.lessons].filter(lesson => lesson.moduleId === module.id).sort(compareOrder)
            .filter(lesson => !completed.has(`${schedule.courseId}/${module.id}/${lesson.id}`))
            .map(lesson => ({ moduleId: module.id, lessonId: lesson.id })))
          .slice(0, schedule.lessonsPerDay),
      })),
  };
}

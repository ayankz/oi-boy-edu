import { z } from "zod";

const id = z.number().int().positive();
export const PlanSettingsSchema = z.strictObject({
  timeZone: z.string().min(1).max(100).refine(value => {
    try { new Intl.DateTimeFormat("en", { timeZone: value }); return !/^[+-]/.test(value); }
    catch { return false; }
  }, "Expected an IANA time zone"),
  courses: z.array(z.strictObject({
    courseId: id,
    weekdays: z.array(z.number().int().min(1).max(7)).min(1).max(7)
      .refine(days => new Set(days).size === days.length, "Duplicate weekday"),
    lessonsPerDay: z.number().int().min(1).max(100),
  })).max(100).refine(courses => new Set(courses.map(course => course.courseId)).size === courses.length,
    "Duplicate course"),
});

export type PlanSettings = z.infer<typeof PlanSettingsSchema>;
export type LearningPlan = PlanSettings & { schemaVersion: 1; revision: number };
export type AssignedLesson = { moduleId: number; lessonId: number };
export type DailyPlan = {
  schemaVersion: 1;
  date: string;
  timeZone: string;
  planRevision: number;
  courses: { courseId: number; lessons: AssignedLesson[] }[];
};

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

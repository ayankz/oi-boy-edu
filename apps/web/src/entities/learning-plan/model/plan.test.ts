import { describe, expect, it } from "vitest";
import { generateDailyPlan, localDay, PlanSettingsSchema, LearningPlanSchema, DailyPlanSchema, CompletionSchema, canReuseDailyPlan, type LearningPlan, type PlanCatalog } from "./plan";

const plan: LearningPlan = {
  schemaVersion: 1, revision: 2, timeZone: "Pacific/Auckland",
  courses: [
    { courseId: 1, weekdays: [1, 3], lessonsPerDay: 2 },
    { courseId: 2, weekdays: [1], lessonsPerDay: 1 },
    { courseId: 3, weekdays: [2], lessonsPerDay: 3 },
    { courseId: 4, weekdays: [1], lessonsPerDay: 1 },
  ],
};
const catalog: PlanCatalog = {
  courses: [{ id: 1 }, { id: 2 }, { id: 3 }],
  modules: [{ id: 12, courseId: 1, order: 2 }, { id: 11, courseId: 1, order: 1 }, { id: 21, courseId: 2, order: 1 }, { id: 41, courseId: 4, order: 1 }],
  lessons: [
    { id: 103, moduleId: 12, order: 1 }, { id: 102, moduleId: 11, order: 1 },
    { id: 101, moduleId: 11, order: 1 }, { id: 201, moduleId: 21, order: 1 },
    { id: 401, moduleId: 41, order: 1 }, { id: 999, moduleId: 99, order: 1 },
  ],
};
const monday = new Date("2026-12-13T12:00:00Z");

describe("personal learning schedule", () => {
  it("accepts exactly 20 courses and 10 lessons per course, rejects either limit plus one", () => {
    const courses = Array.from({ length: 20 }, (_, index) => ({ courseId: index + 1, weekdays: [1], lessonsPerDay: 10 }));
    expect(PlanSettingsSchema.parse({ timeZone: "UTC", courses }).courses).toHaveLength(20);
    expect(PlanSettingsSchema.safeParse({ timeZone: "UTC", courses: [...courses, { ...courses[0], courseId: 21 }] }).success).toBe(false);
    expect(PlanSettingsSchema.safeParse({ timeZone: "UTC", courses: [{ ...courses[0], lessonsPerDay: 11 }] }).success).toBe(false);
    expect(LearningPlanSchema.safeParse({ ...plan, courses: [...courses, { ...courses[0], courseId: 21 }] }).success).toBe(false);
    const day = generateDailyPlan(plan, catalog, [], monday);
    expect(DailyPlanSchema.safeParse({ ...day, courses: [{ courseId: 1, lessons: Array.from({ length: 11 }, (_, i) => ({ moduleId: 11, lessonId: i + 1 })) }] }).success).toBe(false);
    expect(DailyPlanSchema.safeParse({ ...day, courses: Array.from({ length: 21 }, (_, i) => ({ courseId: i + 1, lessons: [] })) }).success).toBe(false);
  });

  it("validates stored record uniqueness and strips unused storage metadata", () => {
    const day = generateDailyPlan(plan, catalog, [], monday);
    expect(LearningPlanSchema.parse({ ...plan, updatedAt: "metadata" })).toEqual(plan);
    expect(DailyPlanSchema.parse({ ...day, createdAt: "metadata" })).toEqual(day);
    expect(CompletionSchema.parse({ courseId: 1, moduleId: 11, lessonId: 101, status: "completed", quizScore: 100 }))
      .toEqual({ courseId: 1, moduleId: 11, lessonId: 101, status: "completed" });
    expect(DailyPlanSchema.safeParse({ ...day, courses: [day.courses[0], day.courses[0]] }).success).toBe(false);
    expect(DailyPlanSchema.safeParse({ ...day, courses: [{ ...day.courses[0], lessons: [day.courses[0].lessons[0], day.courses[0].lessons[0]] }] }).success).toBe(false);
  });

  it("never reuses stale empty days, and never replaces any nonempty day", () => {
    const day = generateDailyPlan(plan, catalog, [], monday);
    const empty = { ...day, courses: [{ courseId: 1, lessons: [] }] };
    expect(canReuseDailyPlan(empty, plan)).toBe(true);
    expect(canReuseDailyPlan(empty, { ...plan, revision: 3 })).toBe(false);
    expect(canReuseDailyPlan(day, { ...plan, revision: 3 })).toBe(true);
  });

  it("uses each course's weekdays/quota and canonical module/lesson order with ID tie breaks", () => {
    const original = structuredClone(catalog);
    expect(generateDailyPlan(plan, catalog, [], monday)).toEqual({
      schemaVersion: 1, date: "2026-12-14", timeZone: "Pacific/Auckland", planRevision: 2,
      courses: [
        { courseId: 1, lessons: [{ moduleId: 11, lessonId: 101 }, { moduleId: 11, lessonId: 102 }] },
        { courseId: 2, lessons: [{ moduleId: 21, lessonId: 201 }] },
      ],
    });
    expect(catalog).toEqual(original);
  });

  it("excludes only completed lessons with matching canonical ancestry", () => {
    const result = generateDailyPlan(plan, catalog, [
      { courseId: 1, moduleId: 11, lessonId: 101, status: "completed" },
      { courseId: 1, moduleId: 11, lessonId: 102, status: "in_progress" },
      { courseId: 99, moduleId: 21, lessonId: 201, status: "completed" },
    ], monday);
    expect(result.courses[0].lessons.map(lesson => lesson.lessonId)).toEqual([102, 103]);
    expect(result.courses[1].lessons.map(lesson => lesson.lessonId)).toEqual([201]);
  });

  it("handles finished/empty courses, removed parents and rest days without invented assignments", () => {
    expect(generateDailyPlan(plan, { ...catalog, lessons: [] }, [], monday).courses)
      .toEqual([{ courseId: 1, lessons: [] }, { courseId: 2, lessons: [] }]);
    expect(generateDailyPlan(plan, { ...catalog, modules: [] }, [], monday).courses[0].lessons).toEqual([]);
    expect(generateDailyPlan(plan, catalog, [], new Date("2026-12-17T12:00:00Z")).courses).toEqual([]);
    const progress = catalog.lessons.filter(lesson => lesson.moduleId === 11 || lesson.moduleId === 12)
      .map(lesson => ({ courseId: 1, moduleId: lesson.moduleId, lessonId: lesson.id, status: "completed" }));
    expect(generateDailyPlan(plan, catalog, progress, monday).courses[0].lessons).toEqual([]);
  });

  it("uses local dates across UTC midnight, DST transitions and the year boundary", () => {
    expect(localDay(monday, "UTC")).toEqual({ date: "2026-12-13", weekday: 7 });
    expect(localDay(monday, "Pacific/Auckland")).toEqual({ date: "2026-12-14", weekday: 1 });
    expect(localDay(new Date("2026-12-31T12:00:00Z"), "Pacific/Auckland")).toEqual({ date: "2027-01-01", weekday: 5 });
    expect(localDay(new Date("2026-09-26T13:59:00Z"), "Pacific/Auckland").date).toBe("2026-09-27");
    expect(localDay(new Date("2026-09-26T14:01:00Z"), "Pacific/Auckland").date).toBe("2026-09-27");
    expect(() => localDay(new Date("invalid"), "UTC")).toThrow();
  });

  it.each([
    { timeZone: "invalid" }, { timeZone: "+01:00" }, { uid: "other-user" },
    { courses: [{ courseId: 1, weekdays: [], lessonsPerDay: 1 }] },
    { courses: [{ courseId: 1, weekdays: [1, 1], lessonsPerDay: 1 }] },
    { courses: [{ courseId: 1, weekdays: [0], lessonsPerDay: 1 }] },
    { courses: [{ courseId: 1, weekdays: [8], lessonsPerDay: 1 }] },
    { courses: [{ courseId: 1, weekdays: [1], lessonsPerDay: 0 }] },
    { courses: [{ courseId: 1, weekdays: [1], lessonsPerDay: 1.5 }] },
    { courses: [{ courseId: 1, weekdays: [1], lessonsPerDay: 101 }] },
    { courses: [plan.courses[0], plan.courses[0]] },
  ])("rejects invalid or untrusted settings %j", input => {
    expect(PlanSettingsSchema.safeParse({ timeZone: plan.timeZone, courses: plan.courses, ...input }).success).toBe(false);
  });

  it("allows clearing selected courses", () => {
    expect(PlanSettingsSchema.parse({ timeZone: "UTC", courses: [] }).courses).toEqual([]);
  });
});

import { describe, expect, it } from "vitest";
import { learningWeek, weekDates } from "./week";
import type { DailyPlan, LearningPlan } from "./plan";

const plan: LearningPlan = { schemaVersion: 1, revision: 1, timeZone: "Pacific/Auckland", courses: [{ courseId: 1, weekdays: [1, 3, 5], lessonsPerDay: 2 }] };
const now = new Date("2026-12-15T12:00:00Z"); // Wednesday in Auckland
const saved: DailyPlan = { schemaVersion: 1, planRevision: 1, timeZone: plan.timeZone, date: "2026-12-14", courses: [{ courseId: 1, lessons: [{ moduleId: 10, lessonId: 100 }] }] };
const row = (completedAt: string) => ({ courseId: 1, moduleId: 10, lessonId: 100, status: "completed", completedAt: { toMillis: () => Date.parse(completedAt) } });

describe("learning week read projection", () => {
  it("uses local calendar dates across a year boundary", () => {
    expect(weekDates(new Date("2026-12-31T12:00:00Z"), plan.timeZone).map(day => day.date)).toEqual(["2026-12-28", "2026-12-29", "2026-12-30", "2026-12-31", "2027-01-01", "2027-01-02", "2027-01-03"]);
  });
  it("distinguishes actual completion, unknown history, planned capacity and rest days", () => {
    const days = learningWeek(plan, [saved], [row("2026-12-14T03:00:00Z")], now);
    expect(days.map(day => day.kind)).toEqual(["completed", "unknown", "planned", "rest", "planned", "rest", "rest"]);
    expect(days[0].detail).toBe("1/1 completed");
    expect(days[2].today).toBe(true);
    expect(days[4].detail).toBe("Planned · up to 2 lessons");
  });
  it("does not credit an earlier day when the lesson was completed later", () => {
    expect(learningWeek(plan, [saved], [row("2026-12-15T03:00:00Z")], now)[0]).toMatchObject({ kind: "assigned", detail: "0/1 completed" });
  });
  it("matches course/module ancestry and treats missing Progress as unknown completion", () => {
    expect(learningWeek(plan, [saved], [{ ...row("2026-12-14T03:00:00Z"), courseId: 2 }], now)[0].kind).toBe("assigned");
    expect(learningWeek(plan, [saved], null, now)[0].detail).toBe("1 assigned; completion unavailable");
  });
  it("does not present future documents as formed assignments or missing reads as rest", () => {
    expect(learningWeek(plan, [{ ...saved, date: "2026-12-18" }], [], now)[4].kind).toBe("planned");
    expect(learningWeek(plan, [], [], now, false)[2].kind).toBe("unknown");
  });
  it("distinguishes a saved empty day from a missing record", () => {
    expect(learningWeek(plan, [{ ...saved, courses: [] }], [], now)[0].kind).toBe("empty");
  });
});

import { describe, expect, it } from "vitest";
import { planDraft, validateDraft } from "./editor";
import type { LearningPlan } from "@/entities/learning-plan";

describe("learning plan editor", () => {
  it("copies existing settings without mutating the saved plan", () => {
    const plan: LearningPlan = { schemaVersion: 1, revision: 3, timeZone: "UTC", courses: [{ courseId: 1, weekdays: [1], lessonsPerDay: 2 }] };
    const draft = planDraft(plan);
    draft.courses[0].weekdays.push(3);
    expect(plan.courses[0].weekdays).toEqual([1]);
    expect(draft.courses[0].lessonsPerDay).toBe("2");
  });
  it("requires an explicit clear confirmation and validates quotas/days with the engine schema", () => {
    const empty = planDraft(null, "UTC");
    expect(validateDraft(empty, false).fields?.courses).toBeTruthy();
    expect(validateDraft(empty, true).settings).toEqual({ timeZone: "UTC", courses: [] });
    const draft = { timeZone: "UTC", courses: [{ courseId: 1, weekdays: [], lessonsPerDay: "" }] };
    expect(validateDraft(draft, false).fields).toHaveProperty("courses.0.weekdays");
    expect(validateDraft({ ...draft, courses: [{ courseId: 1, weekdays: [1], lessonsPerDay: "11" }] }, false).fields).toHaveProperty("courses.0.lessonsPerDay");
    expect(validateDraft({ ...draft, courses: [{ courseId: 1, weekdays: [1], lessonsPerDay: "2" }] }, false).settings?.courses[0].lessonsPerDay).toBe(2);
  });
});

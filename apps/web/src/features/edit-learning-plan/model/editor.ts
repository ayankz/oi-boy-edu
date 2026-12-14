import { PlanSettingsSchema, type LearningPlan, type PlanSettings } from "@/entities/learning-plan";

export type CourseOption = { id: number; title: string };
export type SavePlanResult = { kind: "saved"; plan: LearningPlan }
  | { kind: "conflict"; current: LearningPlan | null }
  | { kind: "error"; message: string; fields?: Record<string, string> };
export type SavePlan = (input: PlanSettings, expectedRevision: number) => Promise<SavePlanResult>;
export type Draft = { timeZone: string; courses: { courseId: number; weekdays: number[]; lessonsPerDay: string }[] };

export function planDraft(plan: LearningPlan | null, suggestedTimeZone = ""): Draft {
  return { timeZone: plan?.timeZone ?? suggestedTimeZone,
    courses: plan?.courses.map(course => ({ ...course, weekdays: [...course.weekdays], lessonsPerDay: String(course.lessonsPerDay) })) ?? [] };
}

export function validateDraft(draft: Draft, allowEmpty: boolean) {
  const input = { ...draft, courses: draft.courses.map(course => ({ ...course,
    lessonsPerDay: course.lessonsPerDay.trim() ? Number(course.lessonsPerDay) : NaN })) };
  const result = PlanSettingsSchema.safeParse(input);
  if (!result.success) return { fields: Object.fromEntries(result.error.issues.map(issue => [issue.path.join("."), issue.message])) };
  if (!input.courses.length && !allowEmpty) return { fields: { courses: "Add a course, or explicitly confirm clearing your saved plan." } };
  return { settings: result.data };
}

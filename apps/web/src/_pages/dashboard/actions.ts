"use server";

import { revalidatePath } from "next/cache";
import { ZodError } from "zod";
import { getLearningPlan, saveLearningPlan } from "@/server/learning/learning-plan";
import { PlanRevisionConflictError } from "@/server/learning/plan-repository";
import type { SavePlanResult } from "@/features/edit-learning-plan";

export async function saveDashboardPlan(input: unknown, expectedRevision: unknown): Promise<SavePlanResult> {
  try {
    const current = await getLearningPlan();
    // The editor cannot change an existing plan's timezone, including after a conflict.
    const settings = current && input !== null && typeof input === "object" && !Array.isArray(input)
      ? { ...input, timeZone: current.timeZone } : input;
    const plan = await saveLearningPlan(settings, expectedRevision);
    revalidatePath("/");
    return { kind: "saved", plan };
  } catch (error) {
    if (error instanceof PlanRevisionConflictError) {
      try { return { kind: "conflict", current: await getLearningPlan() }; }
      catch { return { kind: "error", message: "Could not load the current plan. Your edits are preserved. Please try again." }; }
    }
    if (error instanceof ZodError) return { kind: "error", message: "Check your plan settings.",
      fields: Object.fromEntries(error.issues.map(issue => [issue.path.join("."), issue.message])) };
    if (error instanceof Error && error.message === "Select only published WordPress courses") {
      return { kind: "error", message: "A selected course is no longer published. Refresh the course list and remove unavailable courses before saving." };
    }
    return { kind: "error", message: "Could not save your plan. Check your connection and sign-in, then try again. Your edits are preserved." };
  }
}

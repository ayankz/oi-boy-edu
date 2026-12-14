import { beforeEach, describe, expect, it, vi } from "vitest";
import { ZodError } from "zod";
import { saveDashboardPlan } from "./actions";
import { PlanRevisionConflictError } from "@/server/learning/plan-repository";

const { save, current, revalidate } = vi.hoisted(() => ({ save: vi.fn(), current: vi.fn(), revalidate: vi.fn() }));
vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ revalidatePath: revalidate }));
vi.mock("@/server/learning/learning-plan", () => ({ saveLearningPlan: save, getLearningPlan: current }));
beforeEach(() => vi.clearAllMocks());

describe("Dashboard plan action", () => {
  it("delegates settings/revision to authenticated service and refreshes only after success", async () => {
    save.mockResolvedValue({ revision: 2 });
    expect(await saveDashboardPlan({ courses: [] }, 1)).toEqual({ kind: "saved", plan: { revision: 2 } });
    expect(save).toHaveBeenCalledWith({ courses: [] }, 1);
    expect(revalidate).toHaveBeenCalledWith("/");
  });
  it("returns the authenticated user's latest plan on conflict without saving twice", async () => {
    save.mockRejectedValue(new PlanRevisionConflictError()); current.mockResolvedValue({ revision: 4 });
    expect(await saveDashboardPlan({}, 1)).toEqual({ kind: "conflict", current: { revision: 4 } });
    expect(save).toHaveBeenCalledTimes(1); expect(revalidate).not.toHaveBeenCalled();
  });
  it("maps validation errors and keeps backend details private", async () => {
    save.mockRejectedValueOnce(new ZodError([{ code: "custom", path: ["courses", 0, "weekdays"], message: "Select study days" }]));
    expect(await saveDashboardPlan({}, 0)).toMatchObject({ kind: "error", fields: { "courses.0.weekdays": "Select study days" } });
    save.mockRejectedValueOnce(new Error("private datastore credentials"));
    const result = await saveDashboardPlan({}, 0);
    expect(JSON.stringify(result)).not.toContain("credentials");
    expect(result.kind).toBe("error");
  });
});

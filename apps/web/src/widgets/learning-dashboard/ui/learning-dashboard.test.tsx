import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { DailyAssignments } from "./learning-dashboard";
import type { DailyPlan, LearningPlan } from "@/entities/learning-plan";

vi.mock("server-only", () => ({}));
const plan: LearningPlan = { schemaVersion: 1, revision: 2, timeZone: "UTC", courses: [] };
const day: DailyPlan = { schemaVersion: 1, date: "2026-12-16", timeZone: "UTC", planRevision: 1,
  courses: [{ courseId: 1, lessons: [{ moduleId: 10, lessonId: 100 }] }] };

describe("persisted daily assignment presentation", () => {
  it("keeps an assigned day visible after clearing the saved course schedule", () => {
    const html = renderToStaticMarkup(<DailyAssignments day={day} plan={plan} available catalog={{ courses: [], modules: [], lessons: [] }} progress={[]} />);
    expect(html).toContain("0 / 1 completed"); expect(html).toContain("Assigned lesson unavailable");
    expect(html).not.toContain("Make room for learning"); expect(html).not.toContain('href="/courses/');
  });
  it("does not classify a dependency outage as unstarted, unpublished or zero completion", () => {
    const html = renderToStaticMarkup(<DailyAssignments day={day} plan={plan} available catalog={null} progress={null} />);
    expect(html).toContain("Completion unavailable"); expect(html).toContain("Content unavailable");
    expect(html).not.toContain("0 / 1"); expect(html).not.toContain("Not started"); expect(html).not.toContain("Not currently published");
  });
});

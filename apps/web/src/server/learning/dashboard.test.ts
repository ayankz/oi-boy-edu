import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getDashboardData } from "./dashboard";

const { getPlan, today, progress, courses, modules, lessons, readDay } = vi.hoisted(() => ({
  getPlan: vi.fn(), today: vi.fn(), progress: vi.fn(), courses: vi.fn(), modules: vi.fn(), lessons: vi.fn(), readDay: vi.fn(),
}));
vi.mock("server-only", () => ({}));
vi.mock("./learning-plan", () => ({ getLearningPlan: getPlan, getTodaysLearningPlan: today }));
vi.mock("./lesson-progress", () => ({ getUserProgress: progress }));
vi.mock("./plan-repository", () => ({ planRepository: () => ({ getDay: readDay }) }));
vi.mock("@/server/firebase/user-document", () => ({ userDocument: async () => "session-scoped-user" }));
vi.mock("@/server/wordpress/client", () => ({ getCourses: courses, getModules: modules, getLessons: lessons }));

const plan = { schemaVersion: 1, revision: 1, timeZone: "Pacific/Auckland", courses: [] };
beforeEach(() => {
  vi.resetAllMocks(); vi.useFakeTimers(); vi.setSystemTime(new Date("2026-12-16T02:00:00Z"));
  getPlan.mockResolvedValue(plan); today.mockResolvedValue(null); progress.mockResolvedValue([]);
  courses.mockResolvedValue([]); modules.mockResolvedValue([]); lessons.mockResolvedValue([]); readDay.mockResolvedValue(null);
});
afterEach(() => vi.useRealTimers());

describe("Dashboard data boundaries", () => {
  it("loads catalog and Progress without reading or generating learning plans", async () => {
    const data = await getDashboardData();
    expect(data.catalog).toEqual({ courses: [], modules: [], lessons: [] });
    expect(data.progress).toEqual([]);
    for (const dependency of [courses, modules, lessons, progress]) expect(dependency).toHaveBeenCalledTimes(1);
    expect(getPlan).not.toHaveBeenCalled(); expect(today).not.toHaveBeenCalled(); expect(readDay).not.toHaveBeenCalled();
  });
  it("identifies a new learner from empty Progress independently of saved settings", async () => {
    getPlan.mockResolvedValue(null);
    expect((await getDashboardData()).progress).toEqual([]);
    expect(getPlan).not.toHaveBeenCalled(); expect(today).not.toHaveBeenCalled(); expect(readDay).not.toHaveBeenCalled();
  });
  it("preserves separate dependency failure states instead of inventing zero progress", async () => {
    progress.mockRejectedValue(new Error("Progress offline"));
    const data = await getDashboardData();
    expect(data.progress).toBeNull(); expect(data.catalog).not.toBeNull();
  });
  it("keeps existing Progress available when the catalog fails", async () => {
    const rows = [{ courseId: 1, moduleId: 10, lessonId: 100, status: "completed", updatedAt: { toMillis: () => 100 } }];
    courses.mockRejectedValue(new Error("WordPress offline")); progress.mockResolvedValue(rows);
    const data = await getDashboardData();
    expect(data.catalog).toBeNull(); expect(data.progress).toEqual(rows);
  });
  it("rejects invalid consumed Progress timestamps without inventing completion", async () => {
    progress.mockResolvedValue([{ courseId: 1, moduleId: 10, lessonId: 100, status: "completed", updatedAt: "bad", completedAt: "bad" }]);
    expect((await getDashboardData()).progress).toBeNull();
  });
});

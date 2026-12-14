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
  it("reads saved past days without creating future or backfilled assignments", async () => {
    const data = await getDashboardData();
    expect(readDay.mock.calls).toEqual([["2026-12-14"], ["2026-12-15"]]);
    expect(today).toHaveBeenCalledTimes(1);
    expect(data.historyAvailable).toBe(true);
  });
  it("does not generate assignments for an unconfigured user", async () => {
    getPlan.mockResolvedValue(null);
    expect((await getDashboardData()).plan).toBeNull();
    expect(today).not.toHaveBeenCalled(); expect(readDay).not.toHaveBeenCalled();
  });
  it("preserves separate dependency failure states instead of inventing zero progress", async () => {
    progress.mockRejectedValue(new Error("Progress offline")); readDay.mockRejectedValue(new Error("History offline"));
    const data = await getDashboardData();
    expect(data.progress).toBeNull(); expect(data.catalog).not.toBeNull(); expect(data.plan).toEqual(plan);
    expect(data.historyAvailable).toBe(false);
  });
  it("keeps existing day assignments available when the catalog fails", async () => {
    const day = { courses: [{ courseId: 1, lessons: [{ moduleId: 10, lessonId: 100 }] }] };
    courses.mockRejectedValue(new Error("WordPress offline")); today.mockResolvedValue(day);
    const data = await getDashboardData();
    expect(data.catalog).toBeNull(); expect(data.day).toEqual(day);
  });
  it("rejects invalid consumed Progress timestamps without inventing completion", async () => {
    progress.mockResolvedValue([{ courseId: 1, moduleId: 10, lessonId: 100, status: "completed", updatedAt: "bad", completedAt: "bad" }]);
    expect((await getDashboardData()).progress).toBeNull();
  });
});

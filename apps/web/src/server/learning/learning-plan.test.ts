import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getLearningPlan, getTodaysLearningPlan, saveLearningPlan } from "./learning-plan";
import { PlanRevisionConflictError } from "./plan-repository";

const { session, getFirestore, getCourses, getModules, getLessons } = vi.hoisted(() => ({
  session: vi.fn(), getFirestore: vi.fn(), getCourses: vi.fn(), getModules: vi.fn(), getLessons: vi.fn(),
}));
vi.mock("server-only", () => ({}));
vi.mock("@/server/firebase/admin", () => ({ getFirebaseAdminApp: () => "admin" }));
vi.mock("@/server/auth/session", () => ({ getSession: session }));
vi.mock("@/server/wordpress/client", () => ({ getCourses, getModules, getLessons }));
vi.mock("firebase-admin/firestore", () => ({ getFirestore, FieldValue: { serverTimestamp: () => "SERVER_TIME" } }));

// In-memory Firestore boundary double. Serial transactions model committed state,
// not the SDK's optimistic retry protocol (which requires the emulator).
const records = new Map<string, Record<string, unknown>>();
const reads: string[] = [];
let chain = Promise.resolve();
const writes: string[] = [];
const snapshot = (path: string) => ({
  exists: records.has(path), data: () => records.get(path),
  get: (key: string) => records.get(path)?.[key],
});
const ref = (path: string) => ({
  path,
  get firestore() { return db; },
  get: async () => { reads.push(path); return snapshot(path); },
  collection: (name: string) => collection(`${path}/${name}`),
});
const collection = (path: string) => ({ path, doc: (id: string) => ref(`${path}/${id}`) });
const db = {
  collection,
  runTransaction: async <T>(work: (tx: typeof transaction) => Promise<T>): Promise<T> => {
    const result = chain.then(() => work(transaction));
    chain = result.then(() => undefined, () => undefined);
    return result;
  },
};
const transaction = {
  get: async (reference: { path: string }) => {
    reads.push(reference.path);
    if (reference.path.endsWith("/lessonProgress")) {
      return { docs: [...records].filter(([path]) => path.startsWith(`${reference.path}/`)).map(([, data]) => ({ data: () => data })) };
    }
    return snapshot(reference.path);
  },
  set: (reference: { path: string }, data: Record<string, unknown>) => {
    writes.push(reference.path); records.set(reference.path, data);
  },
  create: (reference: { path: string }, data: Record<string, unknown>) => {
    if (records.has(reference.path)) throw new Error("Already exists");
    writes.push(reference.path); records.set(reference.path, data);
  },
};
const settings = { timeZone: "Pacific/Auckland", courses: [{ courseId: 1, weekdays: [1], lessonsPerDay: 1 }] };
const planPath = "users/alice/learningPlan/current";
const dayPath = "users/alice/dailyLearningPlans/2026-12-14";

beforeEach(() => {
  vi.clearAllMocks();
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2026-12-13T12:00:00Z"));
  records.clear(); reads.length = 0; writes.length = 0; chain = Promise.resolve();
  session.mockResolvedValue({ uid: "alice" });
  getFirestore.mockReturnValue(db);
  getCourses.mockResolvedValue([{ id: 1 }]);
  getModules.mockResolvedValue([{ id: 10, courseId: 1, order: 1 }]);
  getLessons.mockResolvedValue([{ id: 100, moduleId: 10, order: 1 }, { id: 101, moduleId: 10, order: 2 }]);
});

afterEach(() => vi.useRealTimers());

describe("learning plan service and repository", () => {
  it("rejects stale revisions and prevents conflicting first-time/concurrent saves", async () => {
    const results = await Promise.allSettled([
      saveLearningPlan(settings, 0), saveLearningPlan({ ...settings, courses: [] }, 0),
    ]);
    expect(results.map(result => result.status)).toEqual(["fulfilled", "rejected"]);
    expect(results[1]).toMatchObject({ reason: expect.any(PlanRevisionConflictError) });
    expect(records.get(planPath)?.revision).toBe(1);
    expect(writes).toHaveLength(1);
    await saveLearningPlan({ ...settings, courses: [] }, 1);
    const current = structuredClone(records.get(planPath));
    await expect(saveLearningPlan(settings, 1)).rejects.toBeInstanceOf(PlanRevisionConflictError);
    expect(records.get(planPath)).toEqual(current);
  });

  it.each([undefined, -1, 0.5, "1"])("rejects invalid expectedRevision %j", async revision => {
    await expect(saveLearningPlan(settings, revision)).rejects.toThrow();
    expect(writes).toEqual([]);
    expect(getCourses).not.toHaveBeenCalled();
  });

  it("rejects a nonzero revision when creating settings", async () => {
    await expect(saveLearningPlan(settings, 1)).rejects.toBeInstanceOf(PlanRevisionConflictError);
    expect(writes).toEqual([]);
  });

  it.each([
    { schemaVersion: 2 }, { revision: "1" }, { revision: -1 },
    { timeZone: "bad" }, { courses: "bad" },
  ])("rejects malformed stored plans %j on reads and writes", async corrupt => {
    records.set(planPath, { ...settings, schemaVersion: 1, revision: 1, ...corrupt });
    await expect(getLearningPlan()).rejects.toThrow();
    await expect(getTodaysLearningPlan()).rejects.toThrow();
    await expect(saveLearningPlan(settings, 1)).rejects.toThrow();
    expect(writes).toEqual([]);
  });

  it.each([
    { schemaVersion: 2 }, { date: "2026-02-30" }, { date: "2026-12-15" },
    { planRevision: 0 }, { courses: [{ courseId: 1, lessons: [{ moduleId: 10, lessonId: "100" }] }] },
  ])("rejects malformed daily records without replacement %j", async corrupt => {
    await saveLearningPlan(settings, 0);
    await getTodaysLearningPlan();
    records.set(dayPath, { ...records.get(dayPath), ...corrupt });
    writes.length = 0;
    await expect(getTodaysLearningPlan()).rejects.toThrow();
    expect(writes).toEqual([]);
  });

  it.each([
    { courseId: "1", moduleId: 10, lessonId: 100, status: "completed" },
    { courseId: 1, moduleId: 10, lessonId: 100, status: "unknown" },
    { courseId: 1, moduleId: -10, lessonId: 100, status: "completed" },
    { courseId: 1, moduleId: 10, status: "completed" },
  ])("rejects malformed consumed Progress fields without creating a day %j", async corrupt => {
    await saveLearningPlan(settings, 0);
    records.set("users/alice/lessonProgress/100", corrupt);
    await expect(getTodaysLearningPlan()).rejects.toThrow();
    expect(records.has(dayPath)).toBe(false);
  });

  it("recreates an all-empty per-course snapshot once under parallel requests after revision changes", async () => {
    await saveLearningPlan(settings, 0);
    getLessons.mockResolvedValue([]);
    expect((await getTodaysLearningPlan())?.courses).toEqual([{ courseId: 1, lessons: [] }]);
    getLessons.mockResolvedValue([{ id: 101, moduleId: 10, order: 1 }]);
    // Content changes alone cannot refill the empty day.
    expect((await getTodaysLearningPlan())?.courses[0].lessons).toEqual([]);
    await saveLearningPlan({ ...settings, courses: [{ ...settings.courses[0], lessonsPerDay: 2 }] }, 1);
    const results = await Promise.all([getTodaysLearningPlan(), getTodaysLearningPlan()]);
    expect(results[0]).toEqual(results[1]);
    expect(results[0]?.courses[0].lessons).toEqual([{ moduleId: 10, lessonId: 101 }]);
    expect(writes.filter(path => path === dayPath)).toHaveLength(2);
  });

  it("preserves assigned lessons and empty course groups after expanding settings", async () => {
    getCourses.mockResolvedValue([{ id: 1 }, { id: 2 }]);
    const selected = [settings.courses[0], { ...settings.courses[0], courseId: 2 }];
    await saveLearningPlan({ ...settings, courses: selected }, 0);
    const day = await getTodaysLearningPlan();
    expect(day?.courses[1].lessons).toEqual([]);
    getModules.mockResolvedValue([{ id: 10, courseId: 1, order: 1 }, { id: 20, courseId: 2, order: 1 }]);
    getLessons.mockResolvedValue([{ id: 101, moduleId: 10, order: 1 }, { id: 200, moduleId: 20, order: 1 }]);
    await saveLearningPlan({ ...settings, courses: selected.map(course => ({ ...course, lessonsPerDay: 10 })) }, 1);
    expect(await getTodaysLearningPlan()).toEqual(day);
    expect(writes.filter(path => path === dayPath)).toHaveLength(1);
  });

  it.each(["plan", "day"])("validates %s records again inside the generation transaction", async target => {
    await saveLearningPlan(settings, 0);
    getLessons.mockImplementationOnce(async () => {
      if (target === "plan") records.set(planPath, { ...settings, schemaVersion: 1, revision: "bad" });
      else records.set(dayPath, { schemaVersion: 1, date: "2026-12-14", timeZone: "UTC", planRevision: 1, courses: "bad" });
      return [];
    });
    writes.length = 0;
    await expect(getTodaysLearningPlan()).rejects.toThrow();
    expect(writes).toEqual([]);
  });

  it("does not overwrite a stale empty snapshot if regeneration fails", async () => {
    await saveLearningPlan({ ...settings, courses: [] }, 0);
    const empty = await getTodaysLearningPlan();
    await saveLearningPlan(settings, 1);
    getLessons.mockRejectedValue(new Error("Unavailable"));
    await expect(getTodaysLearningPlan()).rejects.toThrow("Unavailable");
    expect(records.get(dayPath)).toEqual({ ...empty, createdAt: "SERVER_TIME" });
    expect(writes.filter(path => path === dayPath)).toHaveLength(1);
  });

  it("persists validated settings and increments revisions", async () => {
    expect(await getLearningPlan()).toBeNull();
    expect(await saveLearningPlan(settings, 0)).toEqual({ ...settings, schemaVersion: 1, revision: 1 });
    await saveLearningPlan({ ...settings, courses: [] }, 1);
    expect(records.get(planPath)).toEqual({ ...settings, courses: [], schemaVersion: 1, revision: 2, updatedAt: "SERVER_TIME" });
    expect((await getLearningPlan())?.revision).toBe(2);
  });

  it("rejects unpublished courses and malformed settings before writes", async () => {
    await expect(saveLearningPlan({ ...settings, courses: [{ ...settings.courses[0], courseId: 2 }] }, 0)).rejects.toThrow("published");
    await expect(saveLearningPlan({ ...settings, uid: "bob" }, 0)).rejects.toThrow();
    expect(writes).toEqual([]);
  });

  it.each([null, { uid: "" }, { uid: "alice/other" }])("rejects invalid sessions %j before storage/content access", async identity => {
    session.mockResolvedValue(identity);
    await expect(getLearningPlan()).rejects.toThrow();
    await expect(saveLearningPlan(settings, 0)).rejects.toThrow();
    await expect(getTodaysLearningPlan()).rejects.toThrow();
    expect(getFirestore).not.toHaveBeenCalled();
    expect(getCourses).not.toHaveBeenCalled();
  });

  it("does not create a daily plan or query WordPress for an unconfigured user", async () => {
    expect(await getTodaysLearningPlan()).toBeNull();
    expect(getCourses).not.toHaveBeenCalled();
    expect(writes).toEqual([]);
  });

  it("uses existing Progress and never tops up a persisted day after completion or settings changes", async () => {
    await saveLearningPlan(settings, 0);
    records.set("users/alice/lessonProgress/100", { courseId: 1, moduleId: 10, lessonId: 100, status: "completed" });
    const day = await getTodaysLearningPlan();
    expect(day?.courses[0].lessons).toEqual([{ moduleId: 10, lessonId: 101 }]);
    expect(records.get(dayPath)).toEqual({ ...day, createdAt: "SERVER_TIME" });
    records.set("users/alice/lessonProgress/101", { courseId: 1, moduleId: 10, lessonId: 101, status: "completed" });
    await saveLearningPlan({ ...settings, courses: [] }, 1);
    getCourses.mockRejectedValue(new Error("WordPress unavailable"));
    expect(await getTodaysLearningPlan()).toMatchObject(day!);
    expect(writes.filter(path => path === dayPath)).toHaveLength(1);
    expect(writes.some(path => path.includes("lessonProgress"))).toBe(false);
  });

  it("returns the winning snapshot for concurrent generation requests", async () => {
    await saveLearningPlan(settings, 0);
    const results = await Promise.all([getTodaysLearningPlan(), getTodaysLearningPlan(), getTodaysLearningPlan()]);
    expect(results.every(day => JSON.stringify(day?.courses) === JSON.stringify(results[0]?.courses))).toBe(true);
    expect(writes.filter(path => path === dayPath)).toHaveLength(1);
  });

  it("re-reads the latest settings in the generation transaction", async () => {
    await saveLearningPlan(settings, 0);
    getLessons.mockImplementationOnce(async () => {
      await saveLearningPlan({ ...settings, courses: [] }, 1);
      return [];
    });
    expect(await getTodaysLearningPlan()).toMatchObject({ planRevision: 2, courses: [] });
  });

  it("keeps users' settings, Progress and daily assignments isolated", async () => {
    await saveLearningPlan(settings, 0);
    const alice = await getTodaysLearningPlan();
    session.mockResolvedValue({ uid: "bob" });
    expect(await getLearningPlan()).toBeNull();
    expect(await getTodaysLearningPlan()).toBeNull();
    await saveLearningPlan(settings, 0);
    records.set("users/bob/lessonProgress/100", { courseId: 1, moduleId: 10, lessonId: 100, status: "completed" });
    const bob = await getTodaysLearningPlan();
    expect(alice?.courses[0].lessons[0].lessonId).toBe(100);
    expect(bob?.courses[0].lessons[0].lessonId).toBe(101);
    expect(records.has("users/bob/dailyLearningPlans/2026-12-14")).toBe(true);
  });

  it("does not freeze an empty snapshot on upstream failure", async () => {
    await saveLearningPlan(settings, 0);
    getModules.mockRejectedValue(new Error("Unavailable"));
    await expect(getTodaysLearningPlan()).rejects.toThrow("Unavailable");
    expect(records.has(dayPath)).toBe(false);
  });

  it("uses the next scheduled day without backfilling missed days or losing unfinished lessons", async () => {
    await saveLearningPlan(settings, 0);
    await getTodaysLearningPlan();
    vi.setSystemTime(new Date("2026-12-20T12:00:00Z"));
    const next = await getTodaysLearningPlan();
    expect(next?.date).toBe("2026-12-21");
    expect(next?.courses[0].lessons[0].lessonId).toBe(100);
    expect(writes.filter(path => path.includes("dailyLearningPlans"))).toHaveLength(2);
  });

  it("regenerates an empty day only after a settings revision change", async () => {
    await saveLearningPlan({ ...settings, courses: [] }, 0);
    expect((await getTodaysLearningPlan())?.courses).toEqual([]);
    expect((await getTodaysLearningPlan())?.courses).toEqual([]);
    expect(writes.filter(path => path === dayPath)).toHaveLength(1);
    await saveLearningPlan(settings, 1);
    expect((await getTodaysLearningPlan())?.courses[0].lessons).toEqual([{ moduleId: 10, lessonId: 100 }]);
    expect(writes.filter(path => path === dayPath)).toHaveLength(2);
  });
});

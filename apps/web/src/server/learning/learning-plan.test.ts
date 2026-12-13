import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getLearningPlan, getTodaysLearningPlan, saveLearningPlan } from "./learning-plan";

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
  it("persists validated settings and increments revisions", async () => {
    expect(await getLearningPlan()).toBeNull();
    expect(await saveLearningPlan(settings)).toEqual({ ...settings, schemaVersion: 1, revision: 1 });
    await saveLearningPlan({ ...settings, courses: [] });
    expect(records.get(planPath)).toEqual({ ...settings, courses: [], schemaVersion: 1, revision: 2, updatedAt: "SERVER_TIME" });
    expect((await getLearningPlan())?.revision).toBe(2);
  });

  it("rejects unpublished courses and malformed settings before writes", async () => {
    await expect(saveLearningPlan({ ...settings, courses: [{ ...settings.courses[0], courseId: 2 }] })).rejects.toThrow("published");
    await expect(saveLearningPlan({ ...settings, uid: "bob" })).rejects.toThrow();
    expect(writes).toEqual([]);
  });

  it.each([null, { uid: "" }, { uid: "alice/other" }])("rejects invalid sessions %j before storage/content access", async identity => {
    session.mockResolvedValue(identity);
    await expect(getLearningPlan()).rejects.toThrow();
    await expect(saveLearningPlan(settings)).rejects.toThrow();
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
    await saveLearningPlan(settings);
    records.set("users/alice/lessonProgress/100", { courseId: 1, moduleId: 10, lessonId: 100, status: "completed" });
    const day = await getTodaysLearningPlan();
    expect(day?.courses[0].lessons).toEqual([{ moduleId: 10, lessonId: 101 }]);
    expect(records.get(dayPath)).toEqual({ ...day, createdAt: "SERVER_TIME" });
    records.set("users/alice/lessonProgress/101", { courseId: 1, moduleId: 10, lessonId: 101, status: "completed" });
    await saveLearningPlan({ ...settings, courses: [] });
    getCourses.mockRejectedValue(new Error("WordPress unavailable"));
    expect(await getTodaysLearningPlan()).toMatchObject(day!);
    expect(writes.filter(path => path === dayPath)).toHaveLength(1);
    expect(writes.some(path => path.includes("lessonProgress"))).toBe(false);
  });

  it("returns the winning snapshot for concurrent generation requests", async () => {
    await saveLearningPlan(settings);
    const results = await Promise.all([getTodaysLearningPlan(), getTodaysLearningPlan(), getTodaysLearningPlan()]);
    expect(results.every(day => JSON.stringify(day?.courses) === JSON.stringify(results[0]?.courses))).toBe(true);
    expect(writes.filter(path => path === dayPath)).toHaveLength(1);
  });

  it("re-reads the latest settings in the generation transaction", async () => {
    await saveLearningPlan(settings);
    getLessons.mockImplementationOnce(async () => {
      await saveLearningPlan({ ...settings, courses: [] });
      return [];
    });
    expect(await getTodaysLearningPlan()).toMatchObject({ planRevision: 2, courses: [] });
  });

  it("keeps users' settings, Progress and daily assignments isolated", async () => {
    await saveLearningPlan(settings);
    const alice = await getTodaysLearningPlan();
    session.mockResolvedValue({ uid: "bob" });
    expect(await getLearningPlan()).toBeNull();
    expect(await getTodaysLearningPlan()).toBeNull();
    await saveLearningPlan(settings);
    records.set("users/bob/lessonProgress/100", { courseId: 1, moduleId: 10, lessonId: 100, status: "completed" });
    const bob = await getTodaysLearningPlan();
    expect(alice?.courses[0].lessons[0].lessonId).toBe(100);
    expect(bob?.courses[0].lessons[0].lessonId).toBe(101);
    expect(records.has("users/bob/dailyLearningPlans/2026-12-14")).toBe(true);
  });

  it("does not freeze an empty snapshot on upstream failure", async () => {
    await saveLearningPlan(settings);
    getModules.mockRejectedValue(new Error("Unavailable"));
    await expect(getTodaysLearningPlan()).rejects.toThrow("Unavailable");
    expect(records.has(dayPath)).toBe(false);
  });

  it("uses the next scheduled day without backfilling missed days or losing unfinished lessons", async () => {
    await saveLearningPlan(settings);
    await getTodaysLearningPlan();
    vi.setSystemTime(new Date("2026-12-20T12:00:00Z"));
    const next = await getTodaysLearningPlan();
    expect(next?.date).toBe("2026-12-21");
    expect(next?.courses[0].lessons[0].lessonId).toBe(100);
    expect(writes.filter(path => path.includes("dailyLearningPlans"))).toHaveLength(2);
  });

  it("persists empty days once and respects their immutability", async () => {
    await saveLearningPlan({ ...settings, courses: [] });
    expect((await getTodaysLearningPlan())?.courses).toEqual([]);
    await saveLearningPlan(settings);
    expect((await getTodaysLearningPlan())?.courses).toEqual([]);
    expect(writes.filter(path => path === dayPath)).toHaveLength(1);
  });
});

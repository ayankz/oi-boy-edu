import { randomUUID } from "node:crypto";
import { afterAll, afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { FieldValue, Firestore, Timestamp } from "firebase-admin/firestore";
import type { DocumentReference } from "firebase-admin/firestore";
import { planRepository, PlanRevisionConflictError } from "@/server/learning/plan-repository";
import type { PlanCatalog } from "@/entities/learning-plan";
import { assertEmulatorEnvironment } from "./environment.mjs";

const { projectId, databaseId, host } = assertEmulatorEnvironment();
// Explicit immutable client settings: never ADC, the default Firebase app or a cloud endpoint.
const options = { projectId, databaseId, host, ssl: false };
const db = new Firestore(options);
const otherClient = new Firestore(options);
const monday = new Date("2026-12-13T12:00:00Z");
const date = "2026-12-14";
const settings = { timeZone: "Pacific/Auckland", courses: [{ courseId: 1, weekdays: [1], lessonsPerDay: 1 }] };
const catalog: PlanCatalog = {
  courses: [{ id: 1 }, { id: 2 }],
  modules: [{ id: 10, courseId: 1, order: 1 }, { id: 20, courseId: 2, order: 1 }],
  lessons: [
    { id: 101, moduleId: 10, order: 2 }, { id: 100, moduleId: 10, order: 1 },
    { id: 200, moduleId: 20, order: 1 },
  ],
};
let user: DocumentReference;
let repository: ReturnType<typeof planRepository>;
const planRef = () => user.collection("learningPlan").doc("current");
const dayRef = () => user.collection("dailyLearningPlans").doc(date);
const progressRef = (lessonId = 100) => user.collection("lessonProgress").doc(String(lessonId));
const completed = { courseId: 1, moduleId: 10, lessonId: 100, status: "completed", updatedAt: FieldValue.serverTimestamp() };

beforeEach(() => {
  user = db.collection("users").doc(`integration-${randomUUID()}`);
  repository = planRepository(user);
});
afterEach(() => vi.restoreAllMocks());
afterAll(async () => { await Promise.all([db.terminate(), otherClient.terminate()]); });

describe("learning-plan repository with real Firestore transactions", () => {
  it.each([0, 1])("allows exactly one concurrent settings save at revision %i", async revision => {
    if (revision) await repository.savePlan(settings, 0);
    let attempts = 0;
    let readers = 0;
    let bothRead!: () => void;
    const barrier = new Promise<void>(resolve => { bothRead = resolve; });
    for (const client of [db, otherClient]) {
      const realTransaction = client.runTransaction.bind(client);
      let first = true;
      vi.spyOn(client, "runTransaction").mockImplementation((callback, options) => realTransaction(async tx => {
        attempts++;
        if (first) {
          first = false;
          await tx.get(client.doc(planRef().path));
          if (++readers === 2) bothRead();
          await barrier;
        }
        return callback(tx);
      }, options));
    }
    const peer = planRepository(otherClient.doc(user.path));
    const choices = [settings, { ...settings, courses: [] }];
    const results = await Promise.allSettled([
      repository.savePlan(choices[0], revision), peer.savePlan(choices[1], revision),
    ]);
    const winner = results.findIndex(result => result.status === "fulfilled");
    expect(results.filter(result => result.status === "fulfilled")).toHaveLength(1);
    // Both first attempts read the same revision before either commits. The real
    // emulator aborts a contender and the real SDK invokes its callback again.
    expect(attempts).toBeGreaterThan(2);
    expect(results[1 - winner]).toMatchObject({ status: "rejected", reason: expect.any(PlanRevisionConflictError) });
    expect(await repository.getPlan()).toEqual({ ...choices[winner], schemaVersion: 1, revision: revision + 1 });
    expect((await planRef().get()).get("updatedAt")).toBeInstanceOf(Timestamp);
    expect((await user.collection("learningPlan").get()).size).toBe(1);
  });

  it("persists one winning daily snapshot under concurrent generation and reads real Progress", async () => {
    await repository.savePlan({ ...settings, courses: [...settings.courses, { courseId: 2, weekdays: [1], lessonsPerDay: 2 }] }, 0);
    await progressRef().set(completed);
    const results = await Promise.all([
      repository.createDay(catalog, monday),
      planRepository(otherClient.doc(user.path)).createDay(catalog, monday),
      repository.createDay(catalog, monday),
    ]);
    for (const result of results) expect(result).toEqual(results[0]);
    expect(results[0]?.courses).toEqual([
      { courseId: 1, lessons: [{ moduleId: 10, lessonId: 101 }] },
      { courseId: 2, lessons: [{ moduleId: 20, lessonId: 200 }] },
    ]);
    expect((await user.collection("dailyLearningPlans").get()).size).toBe(1);
    const stored = await dayRef().get();
    expect(stored.get("createdAt")).toBeInstanceOf(Timestamp);
    expect(stored.data()).toEqual({ ...results[0], createdAt: expect.any(Timestamp) });
    expect((await progressRef().get()).get("updatedAt")).toBeInstanceOf(Timestamp);
  });

  it("regenerates an older empty day once, then preserves all assigned lessons after completion/settings edits", async () => {
    await repository.savePlan({ ...settings, courses: [] }, 0);
    expect((await repository.createDay(catalog, monday))?.courses).toEqual([]);
    const empty = await dayRef().get();
    await repository.createDay(catalog, monday);
    expect((await dayRef().get()).updateTime).toEqual(empty.updateTime);
    await repository.savePlan(settings, 1);
    const results = await Promise.all([
      repository.createDay(catalog, monday), planRepository(otherClient.doc(user.path)).createDay(catalog, monday),
    ]);
    expect(results[0]).toEqual(results[1]);
    expect(results[0]?.planRevision).toBe(2);
    expect(results[0]?.courses[0].lessons).toEqual([{ moduleId: 10, lessonId: 100 }]);
    const assigned = await dayRef().get();
    await progressRef().set(completed);
    await repository.savePlan({ ...settings, courses: [{ ...settings.courses[0], lessonsPerDay: 10 }] }, 2);
    expect(await repository.createDay(catalog, monday)).toEqual(results[0]);
    expect((await dayRef().get()).updateTime).toEqual(assigned.updateTime);
  });

  it("reuses an all-empty per-course day until revision changes", async () => {
    await repository.savePlan(settings, 0);
    expect((await repository.createDay({ ...catalog, lessons: [] }, monday))?.courses[0].lessons).toEqual([]);
    expect((await repository.createDay(catalog, monday))?.courses[0].lessons).toEqual([]);
    await repository.savePlan(settings, 1);
    expect((await repository.createDay(catalog, monday))?.courses[0].lessons).toEqual([{ moduleId: 10, lessonId: 100 }]);
  });

  it("isolates settings, daily assignments and Progress between users in the same database", async () => {
    const bob = db.collection("users").doc(`integration-bob-${randomUUID()}`);
    const peer = planRepository(bob);
    await Promise.all([repository.savePlan(settings, 0), peer.savePlan(settings, 0)]);
    await bob.collection("lessonProgress").doc("100").set(completed);
    const [aliceDay, bobDay] = await Promise.all([repository.createDay(catalog, monday), peer.createDay(catalog, monday)]);
    expect(aliceDay?.courses[0].lessons[0].lessonId).toBe(100);
    expect(bobDay?.courses[0].lessons[0].lessonId).toBe(101);
    await peer.savePlan({ ...settings, courses: [] }, 1);
    expect((await repository.getPlan())?.revision).toBe(1);
    expect((await user.collection("lessonProgress").get()).empty).toBe(true);
    expect((await bob.collection("lessonProgress").get()).size).toBe(1);
  });

  it.each([
    { schemaVersion: 2 }, { revision: "1" }, { timeZone: "invalid" },
  ])("rejects corrupt stored settings without overwriting them: %j", async corrupt => {
    const record = { ...settings, schemaVersion: 1, revision: 1, ...corrupt };
    await planRef().set(record);
    const before = await planRef().get();
    await expect(repository.getPlan()).rejects.toThrow();
    await expect(repository.savePlan(settings, 1)).rejects.toThrow();
    await expect(repository.createDay(catalog, monday)).rejects.toThrow();
    expect((await planRef().get()).updateTime).toEqual(before.updateTime);
    expect((await dayRef().get()).exists).toBe(false);
  });

  it.each([
    { courses: "invalid" }, { date: "2026-12-15" }, { planRevision: 0 },
  ])("rejects corrupt daily records without replacement: %j", async corrupt => {
    await repository.savePlan(settings, 0);
    await dayRef().set({ schemaVersion: 1, date, timeZone: settings.timeZone, planRevision: 1, courses: [], ...corrupt });
    const before = await dayRef().get();
    await expect(repository.getDay(date)).rejects.toThrow();
    await expect(repository.createDay(catalog, monday)).rejects.toThrow();
    expect((await dayRef().get()).data()).toEqual(before.data());
    expect((await dayRef().get()).updateTime).toEqual(before.updateTime);
  });

  it.each(["no-day", "stale-empty"])("rejects invalid Progress and preserves %s without partial writes", async scenario => {
    await repository.savePlan({ ...settings, courses: [] }, 0);
    if (scenario === "stale-empty") await repository.createDay(catalog, monday);
    const before = await dayRef().get();
    await repository.savePlan(settings, 1);
    await progressRef().set({ ...completed, status: "invalid" });
    await expect(repository.createDay(catalog, monday)).rejects.toThrow();
    const after = await dayRef().get();
    expect(after.exists).toBe(before.exists);
    expect(after.data()).toEqual(before.data());
    expect(after.updateTime).toEqual(before.updateTime);
    expect((await progressRef().get()).get("status")).toBe("invalid");
    expect((await repository.getPlan())?.revision).toBe(2);
  });

  it("keeps a consistent snapshot while real settings/Progress writes overlap generation", async () => {
    await repository.savePlan(settings, 0);
    await progressRef().set({ ...completed, status: "in_progress" });
    // Intercept only callback entry to coordinate overlap; all reads/writes/commits
    // and retries execute through the real SDK and emulator.
    let entered!: () => void;
    let release!: () => void;
    const inside = new Promise<void>(resolve => { entered = resolve; });
    const gate = new Promise<void>(resolve => { release = resolve; });
    const realTransaction = db.runTransaction.bind(db);
    let attempts = 0;
    vi.spyOn(db, "runTransaction").mockImplementation((callback, options) => realTransaction(async tx => {
      attempts++;
      if (attempts === 1) {
        await tx.get(planRef());
        await tx.get(progressRef());
        entered();
        await gate;
      }
      return callback(tx);
    }, options));
    const creating = repository.createDay(catalog, monday);
    await inside;
    // Atomic competing update makes mixed old/new reads detectable. Do not await
    // the writer while holding locks: that would manufacture a test deadlock.
    const batch = otherClient.batch();
    batch.set(otherClient.doc(progressRef().path), completed);
    batch.set(otherClient.doc(planRef().path), {
      ...settings, schemaVersion: 1, revision: 2,
      courses: [{ ...settings.courses[0], lessonsPerDay: 2 }], updatedAt: FieldValue.serverTimestamp(),
    });
    const changing = batch.commit();
    release();
    const [day] = await Promise.all([creating, changing]);
    expect([1, 2]).toContain(day?.planRevision);
    expect(day?.courses[0].lessons).toEqual([{ moduleId: 10, lessonId: day?.planRevision === 1 ? 100 : 101 }]);
    expect((await dayRef().get()).data()).toEqual({ ...day, createdAt: expect.any(Timestamp) });
    expect(await repository.createDay(catalog, monday)).toEqual(day);
  });

  it("rolls back pending writes when a transaction fails", async () => {
    const marker = user.collection("testOnly").doc("rollback");
    await expect(db.runTransaction(async tx => {
      tx.create(marker, { value: "must not persist" });
      throw new Error("abort before commit");
    })).rejects.toThrow("abort before commit");
    expect((await marker.get()).exists).toBe(false);
  });
});

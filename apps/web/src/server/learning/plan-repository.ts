import "server-only";

import { FieldValue } from "firebase-admin/firestore";
import type { DocumentReference } from "firebase-admin/firestore";
import {
  generateDailyPlan, localDay, canReuseDailyPlan,
  LearningPlanSchema, DailyPlanSchema, CompletionSchema, ExpectedRevisionSchema, PlanSettingsSchema,
  type DailyPlan, type LearningPlan, type PlanCatalog, type PlanSettings,
} from "@/entities/learning-plan";

export class PlanRevisionConflictError extends Error {
  constructor() {
    super("Learning plan has changed; reload settings before saving");
    this.name = "PlanRevisionConflictError";
  }
}

function parseDay(data: unknown, date: string) {
  const day = DailyPlanSchema.parse(data);
  if (day.date !== date) throw new Error("Daily plan date does not match document ID");
  return day;
}

// The caller obtains this reference from userDocument(), never from request input.
export function planRepository(user: DocumentReference) {
  const planRef = user.collection("learningPlan").doc("current");
  const days = user.collection("dailyLearningPlans");
  const db = user.firestore;
  return {
    async getPlan(): Promise<LearningPlan | null> {
      const snapshot = await planRef.get();
      return snapshot.exists ? LearningPlanSchema.parse(snapshot.data()) : null;
    },
    async savePlan(settings: PlanSettings, expectedRevision: number): Promise<LearningPlan> {
      const validated = PlanSettingsSchema.parse(settings);
      ExpectedRevisionSchema.parse(expectedRevision);
      return db.runTransaction(async tx => {
        const snapshot = await tx.get(planRef);
        const current = snapshot.exists ? LearningPlanSchema.parse(snapshot.data()) : null;
        if ((current?.revision ?? 0) !== expectedRevision) throw new PlanRevisionConflictError();
        const plan = LearningPlanSchema.parse({ ...validated, schemaVersion: 1, revision: expectedRevision + 1 });
        tx.set(planRef, { ...plan, updatedAt: FieldValue.serverTimestamp() });
        return plan;
      });
    },
    async getDay(date: string): Promise<DailyPlan | null> {
      const snapshot = await days.doc(date).get();
      return snapshot.exists ? parseDay(snapshot.data(), date) : null;
    },
    async createDay(catalog: PlanCatalog, now: Date): Promise<DailyPlan | null> {
      return db.runTransaction(async tx => {
        const snapshot = await tx.get(planRef);
        if (!snapshot.exists) return null;
        const plan = LearningPlanSchema.parse(snapshot.data());
        const date = localDay(now, plan.timeZone).date;
        const ref = days.doc(date);
        const existing = await tx.get(ref);
        const stored = existing.exists ? parseDay(existing.data(), date) : null;
        if (stored && canReuseDailyPlan(stored, plan)) return stored;
        // Read Progress in the same transaction: concurrent completions trigger a retry.
        const progress = await tx.get(user.collection("lessonProgress"));
        const rows = progress.docs.map(doc => CompletionSchema.parse(doc.data()));
        const day = DailyPlanSchema.parse(generateDailyPlan(plan, catalog, rows, now));
        const fields = { ...day, createdAt: FieldValue.serverTimestamp() };
        if (stored) tx.set(ref, fields);
        else tx.create(ref, fields);
        return day;
      });
    },
  };
}

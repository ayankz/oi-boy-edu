import "server-only";

import { FieldValue } from "firebase-admin/firestore";
import type { DocumentReference } from "firebase-admin/firestore";
import { generateDailyPlan, localDay, type DailyPlan, type LearningPlan, type PlanCatalog, type PlanSettings } from "@/entities/learning-plan";
import type { LessonProgress } from "@/entities/learning-progress";

// The caller obtains this reference from userDocument(), never from request input.
export function planRepository(user: DocumentReference) {
  const planRef = user.collection("learningPlan").doc("current");
  const days = user.collection("dailyLearningPlans");
  const db = user.firestore;
  return {
    async getPlan(): Promise<LearningPlan | null> {
      const snapshot = await planRef.get();
      return snapshot.exists ? snapshot.data() as LearningPlan : null;
    },
    async savePlan(settings: PlanSettings): Promise<LearningPlan> {
      return db.runTransaction(async tx => {
        const snapshot = await tx.get(planRef);
        const plan: LearningPlan = { ...settings, schemaVersion: 1, revision: (snapshot.get("revision") ?? 0) + 1 };
        tx.set(planRef, { ...plan, updatedAt: FieldValue.serverTimestamp() });
        return plan;
      });
    },
    async getDay(date: string): Promise<DailyPlan | null> {
      const snapshot = await days.doc(date).get();
      return snapshot.exists ? snapshot.data() as DailyPlan : null;
    },
    async createDay(catalog: PlanCatalog, now: Date): Promise<DailyPlan | null> {
      return db.runTransaction(async tx => {
        const snapshot = await tx.get(planRef);
        if (!snapshot.exists) return null;
        const plan = snapshot.data() as LearningPlan;
        const ref = days.doc(localDay(now, plan.timeZone).date);
        const existing = await tx.get(ref);
        if (existing.exists) return existing.data() as DailyPlan;
        // Read Progress in the same transaction: concurrent completions trigger a retry.
        const progress = await tx.get(user.collection("lessonProgress"));
        const day = generateDailyPlan(plan, catalog, progress.docs.map(doc => doc.data() as LessonProgress), now);
        tx.create(ref, { ...day, createdAt: FieldValue.serverTimestamp() });
        return day;
      });
    },
  };
}

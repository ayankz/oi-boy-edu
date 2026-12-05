import "server-only";

import { applicationDefault, getApps, initializeApp } from "firebase-admin/app";

export function getFirebaseAdminApp() {
  const app = getApps().find(({ name }) => name === "[DEFAULT]");
  if (app) return app;

  const projectId = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
  if (!projectId) {
    throw new Error("Set NEXT_PUBLIC_FIREBASE_PROJECT_ID to initialize Firebase Admin.");
  }

  return initializeApp({ credential: applicationDefault(), projectId });
}

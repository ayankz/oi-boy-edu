import "client-only";

import { getApps, initializeApp } from "firebase/app";

export function getFirebaseClientApp() {
  const app = getApps().find(({ name }) => name === "[DEFAULT]");
  if (app) return app;

  const apiKey = process.env.NEXT_PUBLIC_FIREBASE_API_KEY;
  const authDomain = process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN;
  const projectId = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;

  if (!apiKey || !authDomain || !projectId) {
    throw new Error(
      "Set NEXT_PUBLIC_FIREBASE_API_KEY, NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN, and NEXT_PUBLIC_FIREBASE_PROJECT_ID to initialize Firebase Client.",
    );
  }

  return initializeApp({ apiKey, authDomain, projectId });
}

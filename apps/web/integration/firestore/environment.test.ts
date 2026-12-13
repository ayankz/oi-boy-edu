import { describe, expect, it } from "vitest";
import { assertEmulatorEnvironment, projectId } from "./environment.mjs";

describe("Firestore integration safety boundary", () => {
  const safe = {
    NODE_ENV: "test" as const,
    OI_BOY_FIRESTORE_TEST_PROJECT: projectId, GCLOUD_PROJECT: projectId, GOOGLE_CLOUD_PROJECT: projectId,
    FIRESTORE_EMULATOR_HOST: "127.0.0.1:54321",
    OI_BOY_FIRESTORE_TEST_DATABASE: `learning-plan-test-${"a".repeat(24)}`,
  };
  it("accepts only the explicit demo project, loopback endpoint and isolated database", () => {
    expect(assertEmulatorEnvironment(safe)).toEqual({ projectId, databaseId: safe.OI_BOY_FIRESTORE_TEST_DATABASE, host: safe.FIRESTORE_EMULATOR_HOST });
  });
  it.each([
    { FIRESTORE_EMULATOR_HOST: undefined }, { FIRESTORE_EMULATOR_HOST: "firestore.googleapis.com:443" },
    { FIRESTORE_EMULATOR_HOST: "localhost:8080" }, { FIRESTORE_EMULATOR_HOST: "127.0.0.1:65536" },
    { FIRESTORE_EMULATOR_HOST: "https://127.0.0.1:8080" },
    { OI_BOY_FIRESTORE_TEST_PROJECT: "oi-boy-dev" }, { GCLOUD_PROJECT: "oi-boy-dev" },
    { GOOGLE_CLOUD_PROJECT: "oi-boy-dev" }, { OI_BOY_FIRESTORE_TEST_DATABASE: "(default)" },
    { GOOGLE_APPLICATION_CREDENTIALS: "/production/key.json" },
    { FIREBASE_CONFIG: "{}" }, { NEXT_PUBLIC_FIREBASE_PROJECT_ID: "oi-boy-dev" },
  ])("rejects unsafe configuration before any SDK client exists: %j", override => {
    expect(() => assertEmulatorEnvironment({ ...safe, ...override })).toThrow();
  });
});

export const projectId = "demo-oi-boy-learning-plan";

// Check before constructing any SDK client, also when Vitest is invoked directly.
export function assertEmulatorEnvironment(env = process.env) {
  if (env.OI_BOY_FIRESTORE_TEST_PROJECT !== projectId ||
      env.GCLOUD_PROJECT !== projectId || env.GOOGLE_CLOUD_PROJECT !== projectId) {
    throw new Error("Firestore integration tests require the dedicated demo project");
  }
  if (!/^127\.0\.0\.1:[1-9]\d{0,4}$/.test(env.FIRESTORE_EMULATOR_HOST ?? "") ||
      Number(env.FIRESTORE_EMULATOR_HOST.split(":")[1]) > 65535) {
    throw new Error("Firestore integration tests require a loopback emulator host");
  }
  if (!/^learning-plan-test-[a-f0-9]{24}$/.test(env.OI_BOY_FIRESTORE_TEST_DATABASE ?? "")) {
    throw new Error("Firestore integration tests require an isolated test database");
  }
  if (env.GOOGLE_APPLICATION_CREDENTIALS || env.FIREBASE_CONFIG || env.NEXT_PUBLIC_FIREBASE_PROJECT_ID) {
    throw new Error("Cloud Firebase configuration is forbidden in Firestore integration tests");
  }
  return { projectId, databaseId: env.OI_BOY_FIRESTORE_TEST_DATABASE, host: env.FIRESTORE_EMULATOR_HOST };
}

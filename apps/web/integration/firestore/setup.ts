import { vi } from "vitest";
import { assertEmulatorEnvironment } from "./environment.mjs";

assertEmulatorEnvironment();
// Only the Next.js marker is stubbed; the repository and Firestore SDK are real.
vi.mock("server-only", () => ({}));

// A test must never import the application's ADC/default-app initializer.
vi.mock("@/server/firebase/admin", () => {
  throw new Error("Production Firebase initialization is forbidden in emulator tests");
});

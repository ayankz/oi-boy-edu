import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";
import { assertEmulatorEnvironment } from "./integration/firestore/environment.mjs";

assertEmulatorEnvironment();

export default defineConfig({
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
  test: {
    include: ["integration/firestore/**/*.test.ts"],
    setupFiles: ["./integration/firestore/setup.ts"],
    fileParallelism: false,
    maxWorkers: 1,
    reporters: ["verbose"],
    testTimeout: 60_000,
    hookTimeout: 30_000,
  },
});

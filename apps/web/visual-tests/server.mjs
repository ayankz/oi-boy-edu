import { cp, mkdtemp, readFile, rm, symlink, writeFile } from "node:fs/promises";
import { rmSync } from "node:fs";
import { join, resolve } from "node:path";
import { spawn } from "node:child_process";

// Run unchanged application pages in an isolated copy. Only the copy receives
// fixture adapters; production authentication and data code are never altered.
const root = process.cwd();
const app = await mkdtemp(join(root, ".visual-app-"));
for (const path of ["src", "public", "next.config.ts", "tsconfig.json", "package.json"]) {
  await cp(join(root, path), join(app, path), { recursive: true, filter: source => !/\.test\.[cm]?[jt]sx?$/.test(source) });
}
for (const [source, target] of [
  ["session.ts", "src/server/auth/session.ts"],
  ["lesson-progress.ts", "src/server/learning/lesson-progress.ts"],
  ["learning-plan.ts", "src/server/learning/learning-plan.ts"],
  ["dashboard.ts", "src/server/learning/dashboard.ts"],
  ["practice.json", "src/server/wordpress/practice.json"],
  ["practice.json", "src/server/learning/practice.json"],
  ["client.ts", "src/server/wordpress/client.ts"],
]) await cp(join(root, "visual-tests/fixtures", source), join(app, target));
await symlink(resolve(root, "node_modules"), join(app, "node_modules"), "dir");
const configPath = join(app, "next.config.ts");
const config = await readFile(configPath, "utf8");
await writeFile(configPath, config.replace("turbopack: {", `devIndicators: false, turbopack: { root: ${JSON.stringify(root)},`));
const child = spawn(process.execPath, [join(root, "node_modules/next/dist/bin/next"), "dev", "--hostname", "127.0.0.1", "--port", process.env.VISUAL_PORT || "3100"], {
  cwd: app,
  stdio: "inherit",
  env: { ...process.env, NEXT_TELEMETRY_DISABLED: "1", WORDPRESS_API_URL: "", FIRESTORE_EMULATOR_HOST: "" },
});
for (const signal of ["SIGINT", "SIGTERM"]) process.on(signal, () => child.kill(signal));
process.on("exit", () => rmSync(app, { recursive: true, force: true }));
child.on("exit", async code => { await rm(app, { recursive: true, force: true }); process.exit(code ?? 1); });

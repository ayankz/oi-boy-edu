import { spawn, spawnSync } from "node:child_process";
import { createHash, randomBytes } from "node:crypto";
import { createReadStream } from "node:fs";
import { mkdir, mkdtemp, rename, rm, writeFile } from "node:fs/promises";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { setTimeout as delay } from "node:timers/promises";
import { assertEmulatorEnvironment, projectId } from "../integration/firestore/environment.mjs";

// Official Firebase emulator binary; no Firebase CLI dependency or Docker daemon.
// Source: firebase-tools/src/emulator/downloadableEmulatorInfo.json
const version = "1.22.0";
const checksum = "9b6498b7f62714d67f48f59b3818883cd682dbcd46b9f59511de81c97bb5166c";
const webRoot = fileURLToPath(new URL("../", import.meta.url));
const java = process.env.JAVA_HOME ? join(process.env.JAVA_HOME, "bin/java") : "java";
const javaCheck = spawnSync(java, ["-version"], { encoding: "utf8" });
if (javaCheck.status !== 0 || Number(/version "(\d+)/.exec(javaCheck.stderr)?.[1] ?? 0) < 21) {
  throw new Error("Java 21+ required. Set JAVA_HOME to a local JRE/JDK; no Docker is needed.");
}

// Inherit only process essentials, never ADC/Firebase settings, proxy settings or .env files.
const env = Object.fromEntries(["PATH", "HOME", "TMPDIR", "SystemRoot"].flatMap(key =>
  process.env[key] ? [[key, process.env[key]]] : []));
Object.assign(env, {
  NODE_ENV: "test", NODE_OPTIONS: "--max-old-space-size=512",
  OI_BOY_FIRESTORE_TEST_PROJECT: projectId, GCLOUD_PROJECT: projectId, GOOGLE_CLOUD_PROJECT: projectId,
  OI_BOY_FIRESTORE_TEST_DATABASE: `learning-plan-test-${randomBytes(12).toString("hex")}`,
  GCE_METADATA_HOST: "127.0.0.1:1", GCE_METADATA_IP: "127.0.0.1:1",
});

const cache = join(webRoot, "node_modules/.cache/firestore-emulator");
await mkdir(cache, { recursive: true });
const jar = join(cache, `cloud-firestore-emulator-v${version}.jar`);
async function digest(path) {
  const hash = createHash("sha256");
  for await (const chunk of createReadStream(path)) hash.update(chunk);
  return hash.digest("hex");
}
if (await digest(jar).catch(() => null) !== checksum) {
  console.log(`Downloading official Firestore Emulator ${version} (cached after SHA-256 validation)...`);
  const response = await fetch(`https://storage.googleapis.com/firebase-preview-drop/emulator/cloud-firestore-emulator-v${version}.jar`,
    { signal: AbortSignal.timeout(180_000) });
  if (!response.ok) throw new Error(`Emulator download failed: ${response.status}`);
  const temporary = `${jar}.${randomBytes(6).toString("hex")}.download`;
  try {
    await writeFile(temporary, response.body);
    if (await digest(temporary) !== checksum) throw new Error("Emulator SHA-256 mismatch");
    await rename(temporary, jar);
  } finally {
    await rm(temporary, { force: true });
  }
}

const workdir = await mkdtemp(join(tmpdir(), "oi-boy-firestore-"));
const log = join(workdir, "emulator.log");
// A dynamic port avoids touching another developer's emulator. Never attach to an existing instance.
const probe = createServer();
await new Promise((resolve, reject) => probe.once("error", reject).listen(0, "127.0.0.1", resolve));
const address = probe.address();
if (!address || typeof address === "string") throw new Error("Could not allocate emulator port");
const port = address.port;
await new Promise(resolve => probe.close(resolve));
env.FIRESTORE_EMULATOR_HOST = `127.0.0.1:${port}`;
assertEmulatorEnvironment(env);

let tests;
const emulator = spawn(java, ["-Xms64m", "-Xmx512m", "-XX:ActiveProcessorCount=2", "-jar", jar,
  "--host", "127.0.0.1", "--port", String(port), "--project_id", projectId, "--single_project_mode", "true"],
{ cwd: workdir, env, stdio: ["ignore", "pipe", "pipe"] });
let output = "";
for (const stream of [emulator.stdout, emulator.stderr]) {
  stream.on("data", chunk => { output = (output + chunk).slice(-64_000); });
}
const finished = new Promise(resolve => {
  emulator.once("exit", (code, signal) => resolve({ code, signal }));
  emulator.once("error", error => resolve({ error }));
});
let stopped = false;
finished.then(() => { stopped = true; });
const interrupt = () => { tests?.kill("SIGTERM"); emulator.kill("SIGTERM"); };
process.once("SIGINT", interrupt);
process.once("SIGTERM", interrupt);
let successful = false;
try {
  const readyUrl = `http://${env.FIRESTORE_EMULATOR_HOST}/v1/projects/${projectId}/databases/${env.OI_BOY_FIRESTORE_TEST_DATABASE}/documents/__readiness`;
  const deadline = Date.now() + 30_000;
  for (;;) {
    if (stopped) throw new Error("Firestore Emulator exited before readiness");
    const response = await fetch(readyUrl, { signal: AbortSignal.timeout(500) }).catch(() => null);
    if (response?.ok && output.includes("Dev App Server is now running.")) break;
    if (Date.now() > deadline) throw new Error("Firestore Emulator readiness timed out");
    await delay(200);
  }
  console.log(`Firestore Emulator ${version}: ${env.FIRESTORE_EMULATOR_HOST}; database ${env.OI_BOY_FIRESTORE_TEST_DATABASE}`);
  tests = spawn(process.execPath, ["node_modules/vitest/vitest.mjs", "run", "--config", "vitest.firestore.config.mts"],
    { cwd: webRoot, env, stdio: "inherit" });
  const result = await new Promise((resolve, reject) => {
    tests.once("exit", (code, signal) => resolve({ code, signal }));
    tests.once("error", reject);
    finished.then(() => { if (tests.exitCode === null) tests.kill("SIGTERM"); });
  });
  successful = result.code === 0 && !stopped;
  process.exitCode = successful ? 0 : 1;
} finally {
  emulator.kill("SIGTERM");
  await Promise.race([finished, delay(5000, undefined, { ref: false })]);
  if (!stopped) { emulator.kill("SIGKILL"); await finished; }
  process.removeListener("SIGINT", interrupt);
  process.removeListener("SIGTERM", interrupt);
  if (successful) await rm(workdir, { recursive: true, force: true });
  else {
    await writeFile(log, output);
    console.error(`Emulator diagnostics: ${log}\n${output.slice(-4000)}`);
  }
}

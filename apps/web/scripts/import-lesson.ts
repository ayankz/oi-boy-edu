import { readFileSync } from "node:fs";
import { LessonImportSchema, ExerciseListSchema } from "../src/entities/learning-content";

export async function importLesson(input: unknown, endpoint: string, token: string) {
  const lesson = LessonImportSchema.parse(input);
  if (!token) throw new Error("Import token is required");
  const response = await fetch(endpoint, {
    method: "POST",
    redirect: "error",
    headers: { "Content-Type": "application/json", "X-Oi-Boy-Token": token },
    body: JSON.stringify(lesson),
    signal: AbortSignal.timeout(60_000),
  });
  if (!response.ok) {
    const failure = await response.json().catch(() => null);
    const message = failure?.error?.message ?? failure?.message;
    throw new Error(`Lesson import HTTP ${response.status}${typeof message === "string" ? `: ${message}` : ""}`);
  }
  const result = await response.json();
  if (result?.success !== true || result.status !== "draft" || result.slug !== lesson.lesson.slug ||
      !Number.isInteger(result.lessonId) || result.lessonId < 1) throw new Error("Invalid import acknowledgement");
  for (const field of ["practice", "quiz"] as const) {
    const raw = result.storedExercises?.[field];
    if (typeof raw !== "string") throw new Error(`Missing stored ${field}`);
    ExerciseListSchema.parse(JSON.parse(raw));
    if (raw !== JSON.stringify(lesson[field])) throw new Error(`Stored ${field} differs from validated input`);
  }
  // Exercise data is validated here, but never printed as part of the receipt.
  const { storedExercises: _, ...receipt } = result;
  void _;
  return receipt;
}

async function main() {
  try {
    const [file, endpoint] = process.argv.slice(2);
    if (!file || !endpoint) throw new Error("Usage: import-lesson.ts FILE WEBHOOK_URL");
    console.log(JSON.stringify(await importLesson(JSON.parse(readFileSync(file, "utf8")), endpoint, process.env.OI_BOY_IMPORT_TOKEN ?? "")));
  } catch (error) {
    console.error(error instanceof Error ? error.message : "Lesson import failed");
    process.exitCode = 1;
  }
}

if (process.argv[1]?.endsWith("/import-lesson.ts")) {
  void main();
}

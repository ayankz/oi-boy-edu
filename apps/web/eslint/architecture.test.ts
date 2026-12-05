import { Linter } from "eslint";
import { describe, expect, it } from "vitest";
import { architectureRule } from "./architecture.mjs";

function messages(file: string, code: string) {
  const linter = new Linter({ cwd: "/project" });
  return linter.verify(code, [{
    files: ["**/*.js"],
    plugins: { architecture: { rules: { boundaries: architectureRule } } },
    rules: { "architecture/boundaries": "error" },
  }], { filename: `/project/src/${file}.js` });
}

describe("architecture import boundaries", () => {
  it.each([
    ["_pages/lesson/ui/page", 'import { load } from "@/server/learning/lesson-progress"'],
    ["widgets/learning-studio/ui/quiz", 'import { Exercise } from "@/entities/learning-content"'],
    ["features/authentication/ui/login", 'import { signIn } from "../api/sign-in"'],
    ["features/authentication/api/sign-in", 'import { signIn } from "firebase/auth"'],
    ["server/learning/projections", 'import { status } from "@/entities/learning-progress"'],
    ["_pages/lesson/ui/page", 'import { Title } from "@/shared/ui/index.server"'],
  ])("allows %s → %s", (file, code) => expect(messages(file, code)).toEqual([]));

  it.each([
    ["entities/learning-content/model/content", 'import { Quiz } from "@/widgets/learning-studio"'],
    ["features/start-lesson/ui/start", 'import { Login } from "@/features/authentication"'],
    ["widgets/learning-studio/ui/quiz", 'import { load } from "@/server/learning/lesson-progress"'],
    ["widgets/application-shell/ui/shell", 'import { Login } from "../../../features/authentication/ui/login"'],
    ["widgets/learning-studio/ui/quiz", 'import { Exercise } from "@/entities/learning-content/model/exercise"'],
    ["features/authentication/ui/login", 'import { Login } from "@/features/authentication"'],
    ["_pages/lesson/ui/page", '"use client"; import { load } from "@/server/learning/lesson-progress"'],
    ["features/authentication/ui/login", '"use client"; import { Title } from "@/shared/ui/index.server"'],
    ["server/learning/projections", 'import { Quiz } from "@/widgets/learning-studio"'],
    ["server/learning/projections", 'import { Card } from "@/shared/ui"'],
    ["entities/learning-progress/model/progress", 'import { Timestamp } from "firebase-admin/firestore"'],
    ["widgets/learning-studio/ui/quiz", 'import { auth } from "firebase/auth"'],
    ["widgets/learning-studio/ui/quiz", 'const data = import("@/server/learning/lesson-progress")'],
    ["widgets/learning-studio/ui/quiz", 'export { load } from "@/server/learning/lesson-progress"'],
    ["widgets/learning-studio/ui/quiz", 'const data = require("@/server/learning/lesson-progress")'],
  ])("rejects %s → %s", (file, code) => {
    const results = messages(file, code);
    expect(results).toHaveLength(1);
    expect(results[0].ruleId).toBe("architecture/boundaries");
  });
});

import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { describe, expect, it } from "vitest";
const workflow = JSON.parse(readFileSync(new URL("../../../n8n/workflows/import-lesson.json", import.meta.url), "utf8"));
const node = (name: string) => workflow.nodes.find((n: { name: string }) => n.name === name);
const input = { lesson: { slug: "example", title: "Example", explanation: "<p>Example</p>", order: 1 }, moduleId: 19,
  practice: [{ question: 'Say "hello" C:\\new\\path — Māori 日本語 😀' }], quiz: [{ question: "\\u1234" }] };
function execute(name: string, data: unknown, previous: Record<string, unknown> = {}) {
  return runInNewContext(`(function(){ ${node(name).parameters.jsCode} })()`, {
    $input: { first: () => ({ json: data }), all: () => (data as unknown[]).map(json => ({ json })) },
    $: (label: string) => ({ first: () => ({ json: previous[label] }) }),
  });
}
describe("exported n8n import workflow", () => {
  it("uses authenticated global identity lookup and server-side upsert", () => {
    for (const name of ["Find Lesson", "Create or Update Draft", "Read Stored Lesson"]) {
      expect(node(name).parameters.authentication).toBe("genericCredentialType");
      expect(node(name).credentials.httpBasicAuth.id).toBeTruthy();
    }
    expect(node("Find Lesson").parameters.url).toContain("/oi-boy/v1/lesson-import");
    expect(node("Create or Update Draft").parameters.url).toContain("/oi-boy/v1/lesson-import");
  });
  it("resolves an existing draft and rejects published, ambiguous and cross-module identities", () => {
    const existing = { id: 61, status: "draft", acf: { module: 19 } };
    const previous = { "Resolve Module ID": input };
    expect(execute("Resolve Lesson ID", [existing], previous)[0].json).toMatchObject({ lessonId: 61, operation: "update" });
    for (const identities of [[{ ...existing, status: "publish" }], [existing, existing], [{ ...existing, acf: { module: 20 } }]]) {
      expect(() => execute("Resolve Lesson ID", identities, previous)).toThrow();
    }
  });
  it("serializes once and acknowledges only after a separate matching storage read", () => {
    const prepared = execute("Prepare WordPress Payload", input)[0].json;
    expect(JSON.parse(prepared.payload.acf.practice)).toEqual(input.practice);
    const stored = { id: 61, slug: "example", status: "draft", acf: prepared.payload.acf };
    const previous = { "Prepare WordPress Payload": prepared, "Create or Update Draft": { id: 61 } };
    expect(execute("Validate Stored Exercises", stored, previous)[0].json).toEqual(stored);
    for (const change of [{ acf: { ...stored.acf, practice: '["invalid "quotes""]' } },
      { acf: { ...stored.acf, quiz: "[]" } }, { status: "publish" }, { id: 62 }]) {
      expect(() => execute("Validate Stored Exercises", { ...stored, ...change }, previous)).toThrow();
    }
    expect(workflow.connections["Create or Update Draft"].main[0][0].node).toBe("Read Stored Lesson");
    expect(workflow.connections["Read Stored Lesson"].main[0][0].node).toBe("Validate Stored Exercises");
    expect(workflow.connections["Validate Stored Exercises"].main[0][0].node).toBe("Respond to Webhook");
  });
});

import path from "node:path";

const layers = ["app", "_pages", "widgets", "features", "entities", "shared"];
const sliced = new Set(["_pages", "widgets", "features", "entities"]);

// Resolve both alias and relative imports so ../../ cannot bypass the rules.
/** @type {import("eslint").Rule.RuleModule} */
export const architectureRule = {
  meta: {
    type: "problem",
    schema: [],
    messages: { boundary: "{{reason}}: {{source}}" },
  },
  create(context) {
    const filename = context.filename;
    const marker = `${path.sep}src${path.sep}`;
    const offset = filename.lastIndexOf(marker);
    if (offset < 0) return {};
    const root = filename.slice(0, offset + marker.length);
    const owner = filename.slice(root.length).split(path.sep);
    const layer = owner[0];
    if (![...layers, "server"].includes(layer)) return {};
    const client = context.sourceCode.ast.body.some(node => node.directive === "use client");

    function check(node, literal) {
      const source = literal?.value;
      if (typeof source !== "string") return;
      const report = reason => context.report({ node, messageId: "boundary", data: { reason, source } });
      if (layer !== "server" && (source === "firebase-admin" || source.startsWith("firebase-admin/"))) {
        return report("Firebase Admin belongs in server services");
      }
      if (layer !== "server" && (source === "firebase" || source.startsWith("firebase/")) &&
          !(layer === "features" && owner[1] === "authentication")) {
        return report("Browser Firebase access belongs to authentication");
      }
      if (!source.startsWith("@/") && !source.startsWith(".")) return;
      if (/\.(css|ttf|woff2?|png|jpg|svg)$/.test(source)) return;
      const targetPath = source.startsWith("@/")
        ? path.resolve(root, source.slice(2))
        : path.resolve(path.dirname(filename), source);
      const target = path.relative(root, targetPath).replace(/\.(tsx?|jsx?)$/, "").split(path.sep);
      const targetLayer = target[0];
      if (![...layers, "server"].includes(targetLayer)) return;

      if (client && (targetLayer === "server" || target.at(-1) === "index.server")) {
        return report("Client Components cannot import server modules");
      }
      if (layer === "server") {
        if (!["server", "entities", "shared"].includes(targetLayer) ||
            (targetLayer === "shared" && target[1] === "ui")) {
          return report("Backend services cannot depend on frontend composition or UI");
        }
      } else if (targetLayer === "server") {
        if (!["app", "_pages"].includes(layer)) return report("Only server route/page composition may call backend services");
        return;
      } else {
        if (layers.indexOf(targetLayer) < layers.indexOf(layer)) return report("Imports must point down the FSD layers");
        if (layer === targetLayer && sliced.has(layer) && owner[1] !== target[1]) {
          return report("Sibling slices must be composed in a higher layer");
        }
      }

      const sameOwner = layer === targetLayer && owner[1] === target[1];
      if (sameOwner && sliced.has(layer)) {
        if (target.length === 2 || /^index(?:\.server)?$/.test(target[2])) {
          return report("Use internal relative imports instead of the slice's own public API");
        }
        if (source.startsWith("@/")) return report("Use relative imports within a slice");
      }
      if (!sameOwner && (sliced.has(targetLayer) || targetLayer === "shared")) {
        if (target.length > 2 && !(target.length === 3 && /^index(?:\.server)?$/.test(target[2]))) {
          return report("Import another slice or shared segment through its public API");
        }
      }
    }
    return {
      ImportDeclaration: node => check(node, node.source),
      ExportNamedDeclaration: node => check(node, node.source),
      ExportAllDeclaration: node => check(node, node.source),
      ImportExpression: node => check(node, node.source),
      TSImportType: node => check(node, node.argument),
      CallExpression: node => {
        if (node.callee.type === "Identifier" && node.callee.name === "require") check(node, node.arguments[0]);
      },
    };
  },
};

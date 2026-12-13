import { describe, expect, it } from "vitest";
import { parseSourceInNode, parseSourcesInNodeWithStats } from "./node.js";

const sha = "1".repeat(40);

describe("shared Tree-sitter extraction", () => {
  it("extracts Java package, imports, declarations, annotations, and source ranges", async () => {
    const source = `package sample.api;\nimport sample.model.Order;\n@RestController\npublic class OrderController extends BaseController implements Handler {\n  public Order getOrder(String id) { return service.load(id); }\n}`;
    const parsed = await parseSourceInNode(source, "src/OrderController.java", sha, "java");
    expect(parsed.packageName).toBe("sample.api");
    expect(parsed.imports.map((item) => item.source)).toContain("sample.model.Order");
    expect(parsed.declarations.map((item) => item.name)).toEqual(expect.arrayContaining(["OrderController", "getOrder"]));
    expect(parsed.declarations.find((item) => item.name === "OrderController")?.annotations).toContain("@RestController");
    expect(parsed.declarations.find((item) => item.name === "getOrder")?.startLine).toBe(5);
    expect(parsed.references.map((item) => item.kind)).toContain("CALLS");
  });

  it("extracts TypeScript imports, exports, declarations, and calls", async () => {
    const source = `import type { User } from "./user";\nexport interface Account extends User { id: string }\nexport function load(id: string) { return fetchAccount(id); }`;
    const parsed = await parseSourceInNode(source, "src/account.ts", sha, "typescript");
    expect(parsed.imports).toContainEqual(expect.objectContaining({ source: "./user", typeOnly: true }));
    expect(parsed.declarations.map((item) => item.name)).toEqual(expect.arrayContaining(["Account", "load"]));
    expect(parsed.declarations.find((item) => item.name === "load")?.exported).toBe(true);
    expect(parsed.references).toContainEqual(expect.objectContaining({ kind: "CALLS", name: "fetchAccount" }));
  });

  it("extracts TSX and JSX without treating markup as executable evidence", async () => {
    const parsed = await parseSourceInNode("export function Page() { return <section><Card /></section>; }", "src/page.tsx", sha, "tsx");
    expect(parsed.declarations.map((item) => item.name)).toContain("Page");
    expect(parsed.diagnostics).toEqual([]);
  });

  it("records dynamic imports as unresolved syntax and does not crash on malformed input", async () => {
    const dynamic = await parseSourceInNode("const module = await import(pathFromUser);", "src/load.js", sha, "javascript");
    expect(dynamic.imports).toContainEqual(expect.objectContaining({ dynamic: true, source: "" }));
    const malformed = await parseSourceInNode("export class Broken { method( {", "src/broken.ts", sha, "typescript");
    expect(malformed.diagnostics.length).toBeGreaterThan(0);
  });

  it("bounds deeply nested syntax without exceeding the parser node or source bounds", async () => {
    const source = `${"(".repeat(120_000)}1${")".repeat(120_000)}`;
    const started = performance.now();
    const parsed = await parseSourceInNode(source, "src/deep.ts", sha, "typescript");
    expect(performance.now() - started).toBeLessThan(15_000);
    expect(parsed.nodeCount).toBeLessThanOrEqual(100_001);
    expect(parsed.diagnostics.some((diagnostic) => diagnostic.code === "NODE_LIMIT")).toBe(true);
  });

  it("prioritizes a changed file that sorts last alphabetically before applying the parse cap", async () => {
    const bytes = (text: string) => new TextEncoder().encode(text);
    const files = [
      { path: "src/alpha.ts", bytes: bytes("export const alpha = 1;") },
      { path: "src/middle.ts", bytes: bytes("export const middle = 2;") },
      { path: "src/zulu.ts", bytes: bytes("export const zulu = 3;") }
    ];
    const stats = await parseSourcesInNodeWithStats(files, sha, 2, undefined, ["src/zulu.ts"]);
    expect(stats.candidates).toBe(3);
    expect(stats.skippedByCap).toBe(1);
    expect(stats.parsed.map((file) => file.path)).toEqual(["src/zulu.ts", "src/alpha.ts"]);
  });

  it("keeps symbol IDs stable when line numbers move", async () => {
    const before = await parseSourceInNode("export function read(id: string) { return id; }", "src/read.ts", sha, "typescript");
    const after = await parseSourceInNode("\n\nexport function read(id: string) { return id; }", "src/read.ts", sha, "typescript");
    expect(before.declarations.find((item) => item.name === "read")?.id).toBe(after.declarations.find((item) => item.name === "read")?.id);
    expect(before.declarations.find((item) => item.name === "read")?.startLine).not.toBe(after.declarations.find((item) => item.name === "read")?.startLine);
  });
});

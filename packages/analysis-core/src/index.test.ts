import { describe, expect, it } from "vitest";
import type { GraphEdge } from "@changetrace/contracts";
import { parseSourcesInNode } from "@changetrace/parser-adapters/node";
import { analyzeSnapshots, calculateRisk, compareOpenApi, traceReverseImpact } from "./index";
import { buildSourceGraph } from "./source-graph";
import { validateChangeTraceConfig } from "./config";

const edge = (id: string, from: string, to: string, confidence: GraphEdge["confidence"] = "CONFIRMED"): GraphEdge => ({ id, from, to, type: "DEPENDS_ON", confidence, detector: "test", ruleVersion: "1", evidence: [] });
describe("declarative configuration", () => {
  it("accepts a versioned service map without evaluating repository content", () => {
    const result = validateChangeTraceConfig("version: 1\nservices:\n  orders:\n    roots: [services/orders]\n    language: [java]\nanalysis:\n  maxImpactDepth: 5\n");
    expect(result.errors).toEqual([]);
    expect(result.config?.services?.orders?.roots).toEqual(["services/orders"]);
  });
  it("rejects unsupported versions and traversal paths, and warns on extra keys", () => {
    expect(validateChangeTraceConfig("version: 2").errors).not.toEqual([]);
    expect(validateChangeTraceConfig("version: 1\nignore:\n  paths: [../secret]").errors).not.toEqual([]);
    expect(validateChangeTraceConfig("version: 1\nfuture: true").warnings).toContain("Unknown config key: future");
  });
});
describe("reverse impact", () => {
  it("follows consumer-to-provider edges backwards from a changed provider", () => {
    const paths = traceReverseImpact(["orders"], [edge("a", "billing", "orders"), edge("b", "web", "billing")]);
    expect(paths.map((path) => [path.impactedNodeId, path.depth])).toEqual([["billing", 1], ["web", 2]]);
  });
  it("terminates on cycles and filters possible edges by default", () => {
    const paths = traceReverseImpact(["a"], [edge("ab", "b", "a"), edge("ba", "a", "b"), edge("ca", "c", "a", "POSSIBLE")]);
    expect(paths.map((path) => path.impactedNodeId)).toEqual(["b"]);
  });
  it("caps traversal depth and paths per seed deterministically", () => {
    const edges = [edge("a", "b", "a"), edge("b", "c", "b"), edge("c", "d", "c")];
    expect(traceReverseImpact(["a"], edges, { maxDepth: 2 }).map((path) => path.impactedNodeId)).toEqual(["b", "c"]);
    expect(traceReverseImpact(["a"], edges, { maxPathsPerSeed: 1 })).toHaveLength(1);
  });
});
describe("risk heuristic", () => {
  it("is deterministic, capped and uses explicit insufficient evidence", () => {
    const first = calculateRisk({ highBreakingContracts: 3, confirmedConsumers: 5 });
    expect(first).toEqual(calculateRisk({ highBreakingContracts: 3, confirmedConsumers: 5 }));
    expect(first.index).toBe(56);
    expect(calculateRisk({ insufficientEvidence: true }).recommendation).toBe("INSUFFICIENT_EVIDENCE");
  });
});
describe("OpenAPI comparison", () => {
  const base = `openapi: 3.1.0
paths:
  /orders/{id}:
    get:
      responses:
        '200':
          content:
            application/json:
              schema: { $ref: '#/components/schemas/Order' }
components:
  schemas:
    Order:
      type: object
      properties:
        id: { type: string }
        customerId: { type: string }
`;
  const head = `openapi: 3.1.0
paths:
  /orders/{id}:
    get:
      responses:
        '200':
          content:
            application/json:
              schema: { $ref: '#/components/schemas/Order' }
components:
  schemas:
    Order:
      type: object
      properties:
        id: { type: string }
`;
  it("detects a removed response property through a local schema reference", () => {
    const result = compareOpenApi(base, head, "openapi/orders.yaml", "a".repeat(40), "b".repeat(40));
    expect(result.supported).toBe(true);
    expect(result.findings).toMatchObject([{ ruleId: "OPENAPI-RESPONSE-PROPERTY-REMOVED", severity: "HIGH", confidence: "CONFIRMED", schema: "response 200.customerId" }]);
  });
  it("reports added required request properties and discloses external references", () => {
    const oldDoc = `openapi: 3.0.3
paths:
  /x:
    post:
      requestBody:
        content:
          application/json:
            schema:
              type: object
              properties: { a: { type: string } }
              required: [a]
`;
    const newDoc = `openapi: 3.0.3
paths:
  /x:
    post:
      requestBody:
        content:
          application/json:
            schema:
              type: object
              properties: { a: { type: string }, b: { type: string } }
              required: [a, b]
`;
    const result = compareOpenApi(oldDoc, newDoc, "api.json", "a".repeat(40), "b".repeat(40));
    expect(result.findings[0]?.ruleId).toBe("OPENAPI-REQUEST-PROPERTY-REQUIRED");
    expect(compareOpenApi(base.replace("#/components/schemas/Order", "https://example.test/order.yaml"), head, "api.yaml", "a".repeat(40), "b".repeat(40)).limitations).toContain("External OpenAPI references are not resolved; affected schema comparisons may be incomplete.");
  });
});
describe("snapshot report generation", () => {
  it("binds output to actual SHAs and preserves unknown source analysis", () => {
    const baseSha = "a".repeat(40), headSha = "b".repeat(40);
    const pr = { number: 4, title: "Change order model", state: "open" as const, draft: false, merged: false, htmlUrl: "https://github.com/acme/orders/pull/4", baseSha, headSha, baseRef: "main", headRef: "feature", baseRepository: "acme/orders", headRepository: "acme/orders", isFork: false, updatedAt: "2026-12-05T00:00:00Z" };
    const result = analyzeSnapshots({
      repository: { host: "github.com", owner: "acme", name: "orders", canonicalUrl: "https://github.com/acme/orders" }, pullRequest: pr,
      changedFiles: [{ filename: "src/Order.java", status: "modified", additions: 2, deletions: 1, changes: 3 }],
      base: { sha: baseSha, files: [{ path: "src/Order.java", bytes: new TextEncoder().encode("class Order {}"), sha256: "1" }], skipped: [], stats: { compressedBytes: 10, entries: 1, expandedBytes: 10, selectedBytes: 10, selectedFiles: 1 } },
      head: { sha: headSha, files: [{ path: "src/Order.java", bytes: new TextEncoder().encode("class Order { int id; }"), sha256: "2" }], skipped: [], stats: { compressedBytes: 10, entries: 1, expandedBytes: 10, selectedBytes: 10, selectedFiles: 1 } },
      generatedAt: "2026-12-05T00:00:00.000Z"
    });
    expect(result.pullRequest.baseSha).toBe(baseSha);
    expect(result.pullRequest.headSha).toBe(headSha);
    expect(result.completeness.status).toBe("INSUFFICIENT");
    expect(result.graph.edges).toHaveLength(0);
    expect(result.findings[0]?.confidence).toBe("UNKNOWN");
  });

  it("resolves actual TS local imports and traces direct and transitive impact with evidence", async () => {
    const baseSha = "a".repeat(40), headSha = "b".repeat(40);
    const text = (value: string) => new TextEncoder().encode(value);
    const baseFiles = [
      { path: "src/model.ts", bytes: text("export function getUser(id: string): string { return id; }"), sha256: "1" },
      { path: "src/service.ts", bytes: text("import { getUser } from './model'; export function read(id: string) { return getUser(id); }"), sha256: "2" },
      { path: "src/controller.ts", bytes: text("import { read } from './service'; export function show(id: string) { return read(id); }"), sha256: "3" }
    ];
    const headFiles = [...baseFiles];
    headFiles[0] = { ...baseFiles[0]!, bytes: text("export function getUser(id: string, locale: string): string { return id + locale; }"), sha256: "4" };
    const parsedBase = await parseSourcesInNode(baseFiles, baseSha);
    const parsedHead = await parseSourcesInNode(headFiles, headSha);
    const snapshot = (sha: string, files: typeof baseFiles) => ({ sha, files, skipped: [], stats: { compressedBytes: 1, entries: files.length, expandedBytes: 1, selectedBytes: 1, selectedFiles: files.length } });
    const pr = { number: 1, title: "Update user model", state: "open" as const, draft: false, merged: false, htmlUrl: "https://github.com/acme/app/pull/1", baseSha, headSha, baseRef: "main", headRef: "feature", baseRepository: "acme/app", headRepository: "acme/app", isFork: false, updatedAt: "2026-12-05T00:00:00Z" };
    const report = analyzeSnapshots({ repository: { host: "github.com", owner: "acme", name: "app", canonicalUrl: "https://github.com/acme/app" }, pullRequest: pr, changedFiles: [{ filename: "src/model.ts", status: "modified", additions: 1, deletions: 1, changes: 2 }], base: snapshot(baseSha, baseFiles), head: snapshot(headSha, headFiles), parsedBase, parsedHead, generatedAt: "2026-12-05T00:00:00.000Z" });
    expect(report.changes[0]?.symbolChanges).toContainEqual(expect.objectContaining({ kind: "SIGNATURE_MODIFIED", confidence: "CONFIRMED" }));
    expect(report.graph.edges.filter((item) => item.type === "IMPORTS")).toHaveLength(2);
    expect(report.graph.edges.every((item) => item.evidence.length > 0)).toBe(true);
    expect(report.graph.impactPaths.map((item) => [item.impactedNodeId, item.depth])).toEqual([["FILE:src/service.ts", 1], ["FILE:src/controller.ts", 2]]);
    expect(report.summary.impactedNodes).toBe(2);
    expect(report.engine.parserVersions["web-tree-sitter"]).toBe("0.27.2");
  });

  it("keeps ambiguous module resolution unresolved instead of fabricating an edge", async () => {
    const sha = "c".repeat(40), text = (value: string) => new TextEncoder().encode(value);
    const files = [
      { path: "src/app.ts", bytes: text("import { Widget } from './widget'; export const value = Widget;"), sha256: "1" },
      { path: "src/widget.ts", bytes: text("export const Widget = 1;"), sha256: "2" },
      { path: "src/widget.tsx", bytes: text("export const Widget = () => <div/>;"), sha256: "3" }
    ];
    const parsed = await parseSourcesInNode(files, sha);
    const graph = buildSourceGraph([], parsed, new Set(["src/widget.ts"]));
    expect(graph.edges.filter((item) => item.type === "IMPORTS")).toHaveLength(0);
    expect(graph.unresolvedLocalImports).toBe(1);
  });

  it("resolves explicit Java package imports to a unique declaration file", async () => {
    const sha = "d".repeat(40), text = (value: string) => new TextEncoder().encode(value);
    const files = [
      { path: "src/main/java/sample/model/Order.java", bytes: text("package sample.model; public class Order {}"), sha256: "1" },
      { path: "src/main/java/sample/service/Reader.java", bytes: text("package sample.service; import sample.model.Order; public class Reader { Order get() { return null; } }"), sha256: "2" }
    ];
    const parsed = await parseSourcesInNode(files, sha);
    const graph = buildSourceGraph([], parsed, new Set());
    expect(graph.edges.filter((item) => item.type === "IMPORTS")).toMatchObject([{ from: "FILE:src/main/java/sample/service/Reader.java", to: "FILE:src/main/java/sample/model/Order.java", confidence: "CONFIRMED" }]);
  });
});

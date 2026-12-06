import { describe, expect, it, vi } from "vitest";
import type { GraphEdge } from "@changetrace/contracts";
import { parseSourcesInNode } from "@changetrace/parser-adapters/node";
import { analyzeSnapshots, calculateRisk, compareOpenApi, traceReverseImpact, traceReverseImpactDetailed } from "./index";
import { buildRepositoryBoundaryGraph, buildSourceGraph } from "./source-graph";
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
    expect(traceReverseImpactDetailed(["a"], edges, { maxDepth: 1 })).toMatchObject({ truncated: true, paths: [{ depth: 1 }] });
    expect(traceReverseImpactDetailed(["a"], [edges[0]!], { maxPathsPerSeed: 1 }).truncated).toBe(false);
  });
});
describe("risk heuristic", () => {
  it("is deterministic, capped and uses explicit insufficient evidence", () => {
    const first = calculateRisk({ highBreakingContracts: 3, confirmedConsumers: 5 });
    expect(first).toEqual(calculateRisk({ highBreakingContracts: 3, confirmedConsumers: 5 }));
    expect(first.index).toBe(56);
    expect(calculateRisk({ insufficientEvidence: true }).recommendation).toBe("INSUFFICIENT_EVIDENCE");
    const full = calculateRisk({ highBreakingContracts: 2, probableBreakingContracts: 2, confirmedConsumers: 5, probableConsumers: 5, deepPaths: 1, servicesWithoutTests: 3, servicesWithCandidates: 5, configChanges: 1, unsupportedIntersecting: 2, parserErrorsOnChanges: 1 });
    expect(full.index).toBe(100);
    expect(full.factors).toEqual(expect.arrayContaining([
      { ruleId: "OPENAPI_CONFIRMED_BREAKING", points: 40 }, { ruleId: "OPENAPI_PROBABLE_BREAKING", points: 25 },
      { ruleId: "CONFIRMED_IMPACT", points: 16 }, { ruleId: "PROBABLE_IMPACT", points: 8 }, { ruleId: "DEEP_IMPACT", points: 4 },
      { ruleId: "VERIFICATION_GAP", points: 20 }, { ruleId: "CANDIDATE_WITHOUT_EXECUTION_EVIDENCE", points: 6 },
      { ruleId: "CONFIGURATION_CHANGE", points: 5 }, { ruleId: "UNSUPPORTED_IMPACT_AREA", points: 15 }, { ruleId: "CHANGED_FILE_PARSER_ERROR", points: 10 }
    ]));
    expect(full.caveat).toBe("This score is a deterministic review heuristic, not a calibrated probability of failure or release safety.");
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
  it.each(["3.0.3", "3.1.0"]) ("accepts OpenAPI %s JSON documents in the canonical comparison", (version) => {
    const document = (properties: Record<string, unknown>) => JSON.stringify({
      openapi: version,
      paths: {
        "/x": {
          get: {
            responses: {
              "200": {
                description: "ok",
                content: { "application/json": { schema: { type: "object", properties } } }
              }
            }
          }
        }
      }
    });
    const result = compareOpenApi(document({ id: { type: "string" }, name: { type: "string" } }), document({ id: { type: "string" } }), "openapi.json", "a".repeat(40), "b".repeat(40));
    expect(result.supported).toBe(true);
    expect(result.findings).toContainEqual(expect.objectContaining({ ruleId: "OPENAPI-RESPONSE-PROPERTY-REMOVED", severity: "HIGH" }));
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
  it("reports removed response statuses and narrowed request types, enums and nullability", () => {
    const before = `openapi: 3.1.0\npaths:\n  /orders:\n    post:\n      requestBody:\n        content:\n          application/json:\n            schema:\n              type: object\n              properties:\n                id: { type: string, nullable: true }\n                state: { type: string, enum: [new, paid] }\n              required: [id, state]\n      responses:\n        '200': { description: ok }\n        '201': { description: created }\n`;
    const after = before.replace("id: { type: string, nullable: true }", "id: { type: integer, nullable: false }").replace("enum: [new, paid]", "enum: [paid]").replace("        '201': { description: created }\n", "");
    const result = compareOpenApi(before, after, "openapi.yaml", "a".repeat(40), "b".repeat(40));
    expect(result.findings).toEqual(expect.arrayContaining([
      expect.objectContaining({ ruleId: "OPENAPI-REQUEST-PROPERTY-TYPE-NARROWED", severity: "HIGH", confidence: "CONFIRMED" }),
      expect.objectContaining({ ruleId: "OPENAPI-REQUEST-ENUM-VALUE-REMOVED", severity: "HIGH", confidence: "CONFIRMED" }),
      expect.objectContaining({ ruleId: "OPENAPI-REQUEST-NULLABILITY-NARROWED", severity: "HIGH", confidence: "CONFIRMED" }),
      expect.objectContaining({ ruleId: "OPENAPI-RESPONSE-STATUS-REMOVED", severity: "MEDIUM", confidence: "PROBABLE" })
    ]));
  });
  it("compares OpenAPI 3.1 response nullability and format changes", () => {
    const before = `openapi: 3.1.0\npaths:\n  /orders:\n    get:\n      responses:\n        '200':\n          content:\n            application/json:\n              schema:\n                type: object\n                properties:\n                  optionalText: { type: [string, 'null'] }\n                  date: { type: string, format: date-time }\n                  maybe: { type: string }\n`;
    const after = before.replace("type: [string, 'null']", "type: string").replace("format: date-time", "format: date").replace("maybe: { type: string }", "maybe: { type: [string, 'null'] }");
    const result = compareOpenApi(before, after, "openapi.json", "a".repeat(40), "b".repeat(40));
    expect(result.findings).toEqual(expect.arrayContaining([
      expect.objectContaining({ ruleId: "OPENAPI-RESPONSE-NULLABILITY-NARROWED", severity: "HIGH", confidence: "CONFIRMED" }),
      expect.objectContaining({ ruleId: "OPENAPI-RESPONSE-NULLABILITY-WIDENED", severity: "MEDIUM", confidence: "CONFIRMED" }),
      expect.objectContaining({ ruleId: "OPENAPI-RESPONSE-PROPERTY-FORMAT-CHANGED", severity: "HIGH", confidence: "CONFIRMED" })
    ]));
  });
  it("classifies optional response additions as compatible and enum additions as possible", () => {
    const before = `openapi: 3.1.0
paths:
  /x:
    get:
      responses:
        '200':
          content:
            application/json:
              schema:
                type: object
                properties:
                  state: { type: string, enum: [open] }
`;
    const after = before.replace("enum: [open]", "enum: [open, queued]").replace("state: { type: string, enum: [open, queued] }", "state: { type: string, enum: [open, queued] }\n                  note: { type: string }");
    const result = compareOpenApi(before, after, "api.yaml", "a".repeat(40), "b".repeat(40));
    expect(result.findings).toEqual(expect.arrayContaining([
      expect.objectContaining({ ruleId: "OPENAPI-RESPONSE-PROPERTY-ADDED", severity: "LOW", confidence: "PROBABLE" }),
      expect.objectContaining({ ruleId: "OPENAPI-RESPONSE-ENUM-VALUE-ADDED", severity: "MEDIUM", confidence: "POSSIBLE" })
    ]));
    expect(result.findings.some((finding) => finding.severity === "HIGH")).toBe(false);
  });
  it("classifies a removed response enum value as a confirmed breaking change", () => {
    const before = `openapi: 3.1.0
paths:
  /x:
    get:
      responses:
        '200':
          content:
            application/json:
              schema: { type: object, properties: { state: { type: string, enum: [open, queued] } } }
`;
    const after = before.replace("enum: [open, queued]", "enum: [open]");
    const result = compareOpenApi(before, after, "api.yaml", "a".repeat(40), "b".repeat(40));
    expect(result.findings).toMatchObject([{ ruleId: "OPENAPI-RESPONSE-ENUM-VALUE-REMOVED", severity: "HIGH", confidence: "CONFIRMED" }]);
  });
  it("treats a response field becoming required as a medium caution", () => {
    const before = `openapi: 3.1.0
paths:
  /x:
    get:
      responses:
        '200':
          content:
            application/json:
              schema: { type: object, properties: { id: { type: string } } }
`;
    const after = before.replace("schema: { type: object, properties: { id: { type: string } } }", "schema: { type: object, properties: { id: { type: string } }, required: [id] }");
    const result = compareOpenApi(before, after, "api.yaml", "a".repeat(40), "b".repeat(40));
    expect(result.findings).toMatchObject([{ ruleId: "OPENAPI-RESPONSE-PROPERTY-MADE-REQUIRED", severity: "MEDIUM", confidence: "PROBABLE" }]);
  });
  it("detects an operation-level authentication requirement added to an open operation", () => {
    const before = `openapi: 3.1.0
paths:
  /x:
    get:
      responses: { '200': { description: ok } }
`;
    const after = before.replace("      responses:", "      security: [{ bearerAuth: [] }]\n      responses:");
    const result = compareOpenApi(before, after, "api.yaml", "a".repeat(40), "b".repeat(40));
    expect(result.findings).toMatchObject([{ ruleId: "OPENAPI-SECURITY-REQUIREMENT-TIGHTENED", severity: "HIGH", confidence: "CONFIRMED" }]);
  });
  it("does not call security stricter when an unauthenticated alternative remains", () => {
    const before = `openapi: 3.1.0
paths:
  /x:
    get:
      responses: { '200': { description: ok } }
`;
    const after = before.replace("      responses:", "      security: [{}, { bearerAuth: [] }]\n      responses:");
    const result = compareOpenApi(before, after, "api.yaml", "a".repeat(40), "b".repeat(40));
    expect(result.findings.some((finding) => finding.ruleId === "OPENAPI-SECURITY-REQUIREMENT-TIGHTENED")).toBe(false);
  });
  it("marks cyclic and malformed local references unresolved without fetching external references", () => {
    const cyclic = `openapi: 3.1.0
paths:
  /x:
    get:
      responses:
        '200':
          content:
            application/json:
              schema: { $ref: '#/components/schemas/A' }
components:
  schemas:
    A: { $ref: '#/components/schemas/B' }
    B: { $ref: '#/components/schemas/A' }
`;
    const malformed = cyclic.replace("#/components/schemas/A", "#/components/schemas/~2bad");
    const external = cyclic.replace("#/components/schemas/A", "https://example.test/schema.json");
    const fetchSpy = vi.spyOn(globalThis, "fetch");
    try {
      expect(compareOpenApi(cyclic, cyclic, "api.yaml", "a".repeat(40), "b".repeat(40)).limitations.some((item) => item.includes("cyclic local reference"))).toBe(true);
      expect(compareOpenApi(malformed, malformed, "api.yaml", "a".repeat(40), "b".repeat(40)).limitations.some((item) => item.includes("invalid or missing JSON Pointer"))).toBe(true);
      compareOpenApi(external, external, "api.yaml", "a".repeat(40), "b".repeat(40));
      expect(fetchSpy).not.toHaveBeenCalled();
    } finally { fetchSpy.mockRestore(); }
  });
});
describe("snapshot report generation", () => {
  it("forces insufficient evidence when forty percent of changed files are unsupported despite a resolved path", async () => {
    const baseSha = "9".repeat(40), headSha = "a".repeat(40), text = (value: string) => new TextEncoder().encode(value);
    const sources = [
      { path: "src/core.ts", value: "export const core = 1;" },
      { path: "src/client.ts", value: "import { core } from './core'; export const result = core;" },
      { path: "src/extra.ts", value: "export const extra = true;" }
    ];
    const unsupported = [{ path: "src/legacy.py", value: "print('not parsed')" }, { path: "scripts/task.py", value: "print('also not parsed')" }];
    const baseFiles = [...sources, ...unsupported].map((item, index) => ({ path: item.path, bytes: text(item.value), sha256: `${index}` }));
    const headFiles = baseFiles.map((file, index) => ({ ...file, bytes: text(index === 0 ? "export const core = 2;" : new TextDecoder().decode(file.bytes)), sha256: `head-${index}` }));
    const parsedBase = await parseSourcesInNode(sources.map((item) => ({ path: item.path, bytes: text(item.value) })), baseSha);
    const parsedHead = await parseSourcesInNode(sources.map((item, index) => ({ path: item.path, bytes: headFiles[index]!.bytes })), headSha);
    const stats = { compressedBytes: 1, entries: 5, expandedBytes: 1, selectedBytes: 1, selectedFiles: 5 };
    const pr = { number: 13, title: "Mixed support change", state: "open" as const, draft: false, merged: false, htmlUrl: "https://github.com/acme/app/pull/13", baseSha, headSha, baseRef: "main", headRef: "feature", baseRepository: "acme/app", headRepository: "acme/app", isFork: false, updatedAt: "2026-12-05T00:00:00Z" };
    const report = analyzeSnapshots({ repository: { host: "github.com", owner: "acme", name: "app", canonicalUrl: "https://github.com/acme/app" }, pullRequest: pr, changedFiles: baseFiles.map((file) => ({ filename: file.path, status: "modified", additions: 1, deletions: 1, changes: 2 })), base: { sha: baseSha, files: baseFiles, skipped: [], stats }, head: { sha: headSha, files: headFiles, skipped: [], stats }, parsedBase, parsedHead, generatedAt: "2026-12-05T00:00:00.000Z" });
    expect(report.graph.impactPaths.length).toBeGreaterThan(0);
    expect(report.completeness.unsupportedFiles).toBe(2);
    expect(report.risk.recommendation).toBe("INSUFFICIENT_EVIDENCE");
  });

  it("maps a breaking OpenAPI operation to an exact source call with AST evidence", async () => {
    const baseSha = "a".repeat(40), headSha = "b".repeat(40), text = (value: string) => new TextEncoder().encode(value);
    const specPath = "openapi.yaml", clientPath = "src/OrderClient.ts";
    const oldSpec = `openapi: 3.1.0\npaths:\n  /orders/{id}:\n    get:\n      operationId: getOrder\n      responses:\n        '200': { description: ok }\n`;
    const newSpec = oldSpec.replace("      responses:", "      security: [{ bearerAuth: [] }]\n      responses:");
    const client = "import { getOrder } from './generated/orders'; export function loadOrder() { return getOrder(); }";
    const generatedClient = "export function getOrder() { return {}; }";
    const baseFiles = [{ path: specPath, bytes: text(oldSpec), sha256: "1" }, { path: clientPath, bytes: text(client), sha256: "2" }, { path: "src/generated/orders.ts", bytes: text(generatedClient), sha256: "4" }];
    const headFiles = [{ path: specPath, bytes: text(newSpec), sha256: "3" }, baseFiles[1]!, baseFiles[2]!];
    const parsedBase = await parseSourcesInNode(baseFiles.slice(1).map((file) => ({ path: file.path, bytes: file.bytes })), baseSha);
    const parsedHead = await parseSourcesInNode(headFiles.slice(1).map((file) => ({ path: file.path, bytes: file.bytes })), headSha);
    const stats = { compressedBytes: 1, entries: 3, expandedBytes: 1, selectedBytes: 1, selectedFiles: 3 };
    const pr = { number: 9, title: "Require auth", state: "open" as const, draft: false, merged: false, htmlUrl: "https://github.com/acme/orders/pull/9", baseSha, headSha, baseRef: "main", headRef: "feature", baseRepository: "acme/orders", headRepository: "acme/orders", isFork: false, updatedAt: "2026-12-05T00:00:00Z" };
    const report = analyzeSnapshots({ repository: { host: "github.com", owner: "acme", name: "orders", canonicalUrl: "https://github.com/acme/orders" }, pullRequest: pr, changedFiles: [{ filename: specPath, status: "modified", additions: 1, deletions: 0, changes: 1 }], base: { sha: baseSha, files: baseFiles, skipped: [], stats }, head: { sha: headSha, files: headFiles, skipped: [], stats }, parsedBase, parsedHead, generatedAt: "2026-12-05T00:00:00.000Z" });
    const contract = report.contracts[0];
    expect(contract).toMatchObject({ ruleId: "OPENAPI-SECURITY-REQUIREMENT-TIGHTENED", consumerConfidence: "CONFIRMED" });
    expect(contract?.consumerNodeIds).toEqual([expect.stringMatching(/^FUNCTION:src\/OrderClient\.ts#.*loadOrder/)]);
    expect(report.evidence).toContainEqual(expect.objectContaining({ path: clientPath, snapshotSha: headSha, evidenceKind: "AST_CALL", startLine: 1 }));
    expect(report.evidence).toContainEqual(expect.objectContaining({ path: clientPath, snapshotSha: headSha, evidenceKind: "AST_IMPORT", startLine: 1 }));
    expect(report.graph.edges).toContainEqual(expect.objectContaining({ from: contract?.consumerNodeIds[0], to: "API_OPERATION:GET /orders/{id}", type: "CONSUMES", confidence: "CONFIRMED", detector: "openapi-operationId-client-reference" }));
    expect(report.graph.impactPaths).toContainEqual(expect.objectContaining({ seedNodeId: "API_OPERATION:GET /orders/{id}", impactedNodeId: contract?.consumerNodeIds[0], confidence: "CONFIRMED" }));
    expect(report.findings[0]?.impactedNodeIds).toEqual(contract?.consumerNodeIds);
    expect(report.findings[0]?.impactPathIds.length).toBeGreaterThan(0);
    expect(report.verificationGaps).toContainEqual(expect.objectContaining({ nodeId: `FILE:${clientPath}`, message: expect.stringContaining("No matching test found in the indexed scope") }));
    expect(report.risk.recommendation).toBe("BLOCKED_PENDING_VERIFICATION");
  });

  it("keeps source/spec name-only contract candidates at Possible confidence", async () => {
    const baseSha = "c".repeat(40), headSha = "d".repeat(40), text = (value: string) => new TextEncoder().encode(value);
    const specPath = "services/orders/openapi.yaml", sourcePath = "services/orders/src/OrderClient.ts";
    const oldSpec = `openapi: 3.1.0\npaths:\n  /orders/{id}:\n    get:\n      responses: { '200': { description: ok } }\n`;
    const newSpec = oldSpec.replace("      responses:", "      security: [{ bearerAuth: [] }]\n      responses:");
    const source = "export function loadOrder() { return true; }";
    const baseFiles = [{ path: specPath, bytes: text(oldSpec), sha256: "1" }, { path: sourcePath, bytes: text(source), sha256: "2" }];
    const headFiles = [{ path: specPath, bytes: text(newSpec), sha256: "3" }, baseFiles[1]!];
    const parsedBase = await parseSourcesInNode([{ path: sourcePath, bytes: baseFiles[1]!.bytes }], baseSha);
    const parsedHead = await parseSourcesInNode([{ path: sourcePath, bytes: headFiles[1]!.bytes }], headSha);
    const stats = { compressedBytes: 1, entries: 2, expandedBytes: 1, selectedBytes: 1, selectedFiles: 2 };
    const pr = { number: 10, title: "Require auth", state: "open" as const, draft: false, merged: false, htmlUrl: "https://github.com/acme/orders/pull/10", baseSha, headSha, baseRef: "main", headRef: "feature", baseRepository: "acme/orders", headRepository: "acme/orders", isFork: false, updatedAt: "2026-12-05T00:00:00Z" };
    const report = analyzeSnapshots({ repository: { host: "github.com", owner: "acme", name: "orders", canonicalUrl: "https://github.com/acme/orders" }, pullRequest: pr, changedFiles: [{ filename: specPath, status: "modified", additions: 1, deletions: 0, changes: 1 }], base: { sha: baseSha, files: baseFiles, skipped: [], stats }, head: { sha: headSha, files: headFiles, skipped: [], stats }, parsedBase, parsedHead, generatedAt: "2026-12-05T00:00:00.000Z" });
    expect(report.contracts[0]).toMatchObject({ consumerNodeIds: [`FILE:${sourcePath}`], consumerConfidence: "POSSIBLE" });
    expect(report.contracts[0]?.limitations).toContain("Possible consumer candidates are based only on source/spec path-name similarity; API usage was not confirmed.");
    expect(report.graph.edges).toContainEqual(expect.objectContaining({ type: "CONSUMES", confidence: "POSSIBLE", detector: "contract-path-name-heuristic", limitations: ["Name/path similarity only; API usage was not confirmed."] }));
  });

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

  it("withholds symbol removals when head parsing is incomplete", async () => {
    const baseSha = "1".repeat(40), headSha = "2".repeat(40), path = "src/Thing.ts";
    const files = (sha: string, text: string) => [{ path, bytes: new TextEncoder().encode(text), sha256: sha }];
    const parsedBase = await parseSourcesInNode(files(baseSha, "export function keep() { return 1; }").map(({ path: filePath, bytes }) => ({ path: filePath, bytes })), baseSha);
    const parsedHead = await parseSourcesInNode(files(headSha, "export function broken( {").map(({ path: filePath, bytes }) => ({ path: filePath, bytes })), headSha);
    const stats = { compressedBytes: 1, entries: 1, expandedBytes: 1, selectedBytes: 1, selectedFiles: 1 };
    const pr = { number: 8, title: "Malformed update", state: "open" as const, draft: false, merged: false, htmlUrl: "https://github.com/acme/app/pull/8", baseSha, headSha, baseRef: "main", headRef: "feature", baseRepository: "acme/app", headRepository: "acme/app", isFork: false, updatedAt: "2026-12-05T00:00:00Z" };
    const report = analyzeSnapshots({
      repository: { host: "github.com", owner: "acme", name: "app", canonicalUrl: "https://github.com/acme/app" }, pullRequest: pr,
      changedFiles: [{ filename: path, status: "modified", additions: 1, deletions: 1, changes: 2 }],
      base: { sha: baseSha, files: files(baseSha, "export function keep() { return 1; }"), skipped: [], stats },
      head: { sha: headSha, files: files(headSha, "export function broken( {"), skipped: [], stats }, parsedBase, parsedHead
    });
    expect(report.changes[0]?.symbolChanges).toEqual([]);
    expect(report.changes[0]?.limitations).toContain("Symbol mapping was withheld because a required base/head parse was missing or incomplete.");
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
  it("maps a JUnit-style test to changed Java source through its exact import", async () => {
    const baseSha = "3".repeat(40), headSha = "4".repeat(40), text = (value: string) => new TextEncoder().encode(value);
    const sourcePath = "src/main/java/com/acme/OrderService.java", testPath = "src/test/java/com/acme/OrderServiceTest.java";
    const baseFiles = [
      { path: sourcePath, bytes: text("package com.acme; public class OrderService { public int total() { return 1; } }"), sha256: "1" },
      { path: testPath, bytes: text("package com.acme; import org.junit.jupiter.api.Test; import com.acme.OrderService; class OrderServiceTest { @Test void totals() { new OrderService().total(); } }"), sha256: "2" }
    ];
    const headFiles = [{ ...baseFiles[0]!, bytes: text("package com.acme; public class OrderService { public int total() { return 2; } }") }, baseFiles[1]!];
    const parsedBase = await parseSourcesInNode(baseFiles.map(({ path, bytes }) => ({ path, bytes })), baseSha);
    const parsedHead = await parseSourcesInNode(headFiles.map(({ path, bytes }) => ({ path, bytes })), headSha);
    const snapshot = (sha: string, files: typeof baseFiles) => ({ sha, files, skipped: [], stats: { compressedBytes: 1, entries: files.length, expandedBytes: 1, selectedBytes: 1, selectedFiles: files.length } });
    const report = analyzeSnapshots({
      repository: { host: "github.com", owner: "acme", name: "orders", canonicalUrl: "https://github.com/acme/orders" },
      pullRequest: { number: 1, title: "Adjust total", state: "open", draft: false, merged: false, htmlUrl: "https://github.com/acme/orders/pull/1", baseSha, headSha, baseRef: "main", headRef: "feature", baseRepository: "acme/orders", headRepository: "acme/orders", isFork: false, updatedAt: "2026-12-05T00:00:00Z" },
      changedFiles: [{ filename: sourcePath, status: "modified", additions: 1, deletions: 1, changes: 2 }],
      base: snapshot(baseSha, baseFiles), head: snapshot(headSha, headFiles), parsedBase, parsedHead, generatedAt: "2026-12-05T00:00:00.000Z"
    });
    const candidate = report.candidateTests.find((test) => test.path === testPath);
    expect(candidate).toMatchObject({ framework: "JUnit", confidence: "CONFIRMED" });
    expect(candidate?.association).toContain("Direct static import");
    expect(report.evidence).toContainEqual(expect.objectContaining({ evidenceId: candidate?.evidenceIds[0], path: testPath, snapshotSha: headSha, evidenceKind: "AST_IMPORT", startLine: 1 }));
    expect(report.graph.edges).toContainEqual(expect.objectContaining({ from: `TEST:${testPath}`, to: `FILE:${sourcePath}`, type: "TESTS", confidence: "CONFIRMED", detector: "tree-sitter-test-import" }));
    expect(report.verificationGaps).toHaveLength(0);
  });
  it("maps a Vitest-style test import to changed TypeScript source", async () => {
    const baseSha = "5".repeat(40), headSha = "6".repeat(40), text = (value: string) => new TextEncoder().encode(value);
    const sourcePath = "src/order.ts", testPath = "src/__tests__/order.spec.ts";
    const baseFiles = [
      { path: sourcePath, bytes: text("export function total() { return 1; }"), sha256: "1" },
      { path: testPath, bytes: text("import { describe, it, expect } from 'vitest'; import { total } from '../order'; describe('total', () => { it('works', () => expect(total()).toBe(1)); });"), sha256: "2" }
    ];
    const headFiles = [{ ...baseFiles[0]!, bytes: text("export function total() { return 2; }") }, baseFiles[1]!];
    const parsedBase = await parseSourcesInNode(baseFiles.map(({ path, bytes }) => ({ path, bytes })), baseSha);
    const parsedHead = await parseSourcesInNode(headFiles.map(({ path, bytes }) => ({ path, bytes })), headSha);
    const snapshot = (sha: string, files: typeof baseFiles) => ({ sha, files, skipped: [], stats: { compressedBytes: 1, entries: files.length, expandedBytes: 1, selectedBytes: 1, selectedFiles: files.length } });
    const report = analyzeSnapshots({
      repository: { host: "github.com", owner: "acme", name: "orders", canonicalUrl: "https://github.com/acme/orders" },
      pullRequest: { number: 2, title: "Adjust total", state: "open", draft: false, merged: false, htmlUrl: "https://github.com/acme/orders/pull/2", baseSha, headSha, baseRef: "main", headRef: "feature", baseRepository: "acme/orders", headRepository: "acme/orders", isFork: false, updatedAt: "2026-12-05T00:00:00Z" },
      changedFiles: [{ filename: sourcePath, status: "modified", additions: 1, deletions: 1, changes: 2 }],
      base: snapshot(baseSha, baseFiles), head: snapshot(headSha, headFiles), parsedBase, parsedHead, generatedAt: "2026-12-05T00:00:00.000Z"
    });
    const candidate = report.candidateTests.find((test) => test.path === testPath);
    const importEvidence = report.evidence.find((item) => candidate?.evidenceIds.includes(item.evidenceId) && item.evidenceKind === "AST_IMPORT");
    expect(candidate).toMatchObject({ framework: "Vitest", confidence: "CONFIRMED" });
    expect(candidate?.association).toContain("Direct static import");
    expect(importEvidence).toMatchObject({ path: testPath, snapshotSha: headSha, evidenceKind: "AST_IMPORT" });
    expect(report.graph.edges).toContainEqual(expect.objectContaining({ from: `TEST:${testPath}`, to: `FILE:${sourcePath}`, type: "TESTS", confidence: "CONFIRMED", detector: "tree-sitter-test-import" }));
    expect(report.verificationGaps).toHaveLength(0);
  });
  it("limits missing-test evidence to the indexed snapshot", async () => {
    const baseSha = "7".repeat(40), headSha = "8".repeat(40), sourcePath = "src/orphan.ts";
    const baseFiles = [{ path: sourcePath, bytes: new TextEncoder().encode("export function orphan() { return true; }"), sha256: "1" }];
    const headFiles = [{ ...baseFiles[0]!, bytes: new TextEncoder().encode("export function orphan() { return false; }") }];
    const parsedBase = await parseSourcesInNode(baseFiles.map(({ path, bytes }) => ({ path, bytes })), baseSha);
    const parsedHead = await parseSourcesInNode(headFiles.map(({ path, bytes }) => ({ path, bytes })), headSha);
    const snapshot = (sha: string, files: typeof baseFiles) => ({ sha, files, skipped: [], stats: { compressedBytes: 1, entries: files.length, expandedBytes: 1, selectedBytes: 1, selectedFiles: files.length } });
    const report = analyzeSnapshots({
      repository: { host: "github.com", owner: "acme", name: "orders", canonicalUrl: "https://github.com/acme/orders" },
      pullRequest: { number: 3, title: "Update orphan", state: "open", draft: false, merged: false, htmlUrl: "https://github.com/acme/orders/pull/3", baseSha, headSha, baseRef: "main", headRef: "feature", baseRepository: "acme/orders", headRepository: "acme/orders", isFork: false, updatedAt: "2026-12-05T00:00:00Z" },
      changedFiles: [{ filename: sourcePath, status: "modified", additions: 1, deletions: 1, changes: 2 }],
      base: snapshot(baseSha, baseFiles), head: snapshot(headSha, headFiles), parsedBase, parsedHead, generatedAt: "2026-12-05T00:00:00.000Z"
    });
    expect(report.candidateTests).toHaveLength(0);
    expect(report.verificationGaps).toMatchObject([{ nodeId: `FILE:${sourcePath}`, message: `No matching test found in the indexed scope for ${sourcePath}. This is not proof that no test exists outside the indexed snapshot.` }]);
  });
  it("discovers declared Maven modules and labels directory service groupings as heuristic", () => {
    const sha = "8".repeat(40), bytes = (text: string) => new TextEncoder().encode(text);
    const files = [
      { path: "pom.xml", bytes: bytes("<project>\n  <modules>\n    <module>services/orders</module>\n  </modules>\n</project>"), sha256: "1" },
      { path: "services/orders/src/Order.java", bytes: bytes("class Order {}"), sha256: "2" }
    ];
    const graph = buildRepositoryBoundaryGraph({ sha, files }, { sha, files }, new Set(["services/orders/src/Order.java"]));
    expect(graph.nodes).toContainEqual(expect.objectContaining({ id: "MODULE:services/orders", confidence: "CONFIRMED" }));
    expect(graph.nodes).toContainEqual(expect.objectContaining({ id: "SERVICE:services/orders", confidence: "PROBABLE" }));
    expect(graph.edges).toContainEqual(expect.objectContaining({ detector: "maven-pom-modules", type: "CONTAINS", confidence: "CONFIRMED", evidence: [expect.objectContaining({ startLine: 3, evidenceKind: "MANIFEST" })] }));
    expect(graph.edges.find((edge) => edge.detector === "directory-service-convention")?.limitations).toContain("Directory grouping only; this is not proof of a separately deployable service.");
  });
  it("adds a probable local call edge only for a unique lexical target", async () => {
    const sha = "9".repeat(40), text = (value: string) => new TextEncoder().encode(value);
    const unique = await parseSourcesInNode([{ path: "src/Worker.java", bytes: text("package app; class Worker { int load() { return 1; } int run() { return load(); } }") }], sha);
    const uniqueGraph = buildSourceGraph([], unique, new Set());
    expect(uniqueGraph.edges.filter((item) => item.type === "CALLS")).toMatchObject([{ confidence: "PROBABLE", detector: "tree-sitter-unique-local-call", evidence: [{ evidenceKind: "AST_CALL" }] }]);

    const overloaded = await parseSourcesInNode([{ path: "src/Worker.java", bytes: text("package app; class Worker { int load(int id) { return id; } int load(String id) { return 1; } int run() { return load(getId()); } }") }], sha);
    expect(buildSourceGraph([], overloaded, new Set()).edges.filter((item) => item.type === "CALLS")).toHaveLength(0);
  });
  it("retains base-only import evidence when a consumer removes its import in head", async () => {
    const baseSha = "e".repeat(40), headSha = "f".repeat(40), text = (value: string) => new TextEncoder().encode(value);
    const parsedBase = await parseSourcesInNode([
      { path: "src/model.ts", bytes: text("export const value = 1;") },
      { path: "src/client.ts", bytes: text("import { value } from './model'; export const result = value;") }
    ], baseSha);
    const parsedHead = await parseSourcesInNode([
      { path: "src/model.ts", bytes: text("export const value = 2;") },
      { path: "src/client.ts", bytes: text("export const result = 0;") }
    ], headSha);
    const graph = buildSourceGraph(parsedBase, parsedHead, new Set(["src/model.ts", "src/client.ts"]));
    const edge = graph.edges.find((item) => item.type === "IMPORTS");
    expect(edge?.from).toBe("FILE:src/client.ts");
    expect(edge?.to).toBe("FILE:src/model.ts");
    expect(edge?.evidence.map((item) => item.snapshotSha)).toEqual([baseSha]);
    expect(traceReverseImpact(["FILE:src/model.ts"], buildSourceGraph([], parsedHead, new Set()).edges)).toHaveLength(0);
    const stats = { compressedBytes: 1, entries: 2, expandedBytes: 1, selectedBytes: 1, selectedFiles: 2 };
    const report = analyzeSnapshots({
      repository: { host: "github.com", owner: "acme", name: "app", canonicalUrl: "https://github.com/acme/app" },
      pullRequest: { number: 11, title: "Remove dependency", state: "open", draft: false, merged: false, htmlUrl: "https://github.com/acme/app/pull/11", baseSha, headSha, baseRef: "main", headRef: "feature", baseRepository: "acme/app", headRepository: "acme/app", isFork: false, updatedAt: "2026-12-05T00:00:00Z" },
      changedFiles: [{ filename: "src/model.ts", status: "modified", additions: 1, deletions: 1, changes: 2 }, { filename: "src/client.ts", status: "modified", additions: 1, deletions: 1, changes: 2 }],
      base: { sha: baseSha, files: [{ path: "src/model.ts", bytes: text("export const value = 1;"), sha256: "1" }, { path: "src/client.ts", bytes: text("import { value } from './model'; export const result = value;"), sha256: "2" }], skipped: [], stats },
      head: { sha: headSha, files: [{ path: "src/model.ts", bytes: text("export const value = 2;"), sha256: "3" }, { path: "src/client.ts", bytes: text("export const result = 0;"), sha256: "4" }], skipped: [], stats },
      parsedBase, parsedHead, generatedAt: "2026-12-05T00:00:00.000Z"
    });
    expect(report.graph.edges).toContainEqual(expect.objectContaining({ type: "IMPORTS", evidence: [expect.objectContaining({ snapshotSha: baseSha })] }));
    expect(report.graph.impactPaths).toHaveLength(0);
  });
});

import { describe, expect, it, vi } from "vitest";
import { createHash } from "node:crypto";
import type { GraphEdge } from "@changetrace/contracts";
import { parseSourcesInNode } from "@changetrace/parser-adapters/node";
import { analyzeSnapshots, calculateRisk, compareOpenApi, compareParsedDeclarations, normalizeReportForComparison, traceReverseImpact, traceReverseImpactDetailed } from "./index";
import { buildRepositoryBoundaryGraph, buildSourceGraph, readTsconfigHints } from "./source-graph";
import { validateChangeTraceConfig } from "./config";
import { canonicalParityReport, createParityInput, PARITY_FIXTURE } from "./parity-fixture";

const edge = (id: string, from: string, to: string, confidence: GraphEdge["confidence"] = "CONFIRMED"): GraphEdge => ({ id, from, to, type: "DEPENDS_ON", confidence, detector: "test", ruleVersion: "1", evidence: [] });
describe("explicit configuration override", () => {
  const baseSha = "e".repeat(40), headSha = "f".repeat(40), text = (value: string) => new TextEncoder().encode(value);
  const pr = { number: 21, title: "Override config", state: "open" as const, draft: false, merged: false, htmlUrl: "https://github.com/acme/app/pull/21", baseSha, headSha, baseRef: "main", headRef: "feature", baseRepository: "acme/app", headRepository: "acme/app", isFork: false, updatedAt: "2026-12-09T00:00:00Z" };
  const snapshotConfig = "version: 1\nservices:\n  snapshot:\n    roots: [snapshot-src]\n";
  const files = [
    { path: ".changetrace.yml", bytes: text(snapshotConfig), sha256: "1" },
    { path: "snapshot-src/a.ts", bytes: text("export const a = 1;"), sha256: "2" },
    { path: "override-src/b.ts", bytes: text("export const b = 1;"), sha256: "3" }
  ];
  const input = () => ({
    repository: { host: "github.com" as const, owner: "acme", name: "app", canonicalUrl: "https://github.com/acme/app" }, pullRequest: pr,
    changedFiles: [{ filename: "snapshot-src/a.ts", status: "modified" as const, additions: 1, deletions: 0, changes: 1 }],
    base: { sha: baseSha, files, skipped: [], stats: { compressedBytes: 1, entries: 3, expandedBytes: 1, selectedBytes: 1, selectedFiles: 3 } },
    head: { sha: headSha, files, skipped: [], stats: { compressedBytes: 1, entries: 3, expandedBytes: 1, selectedBytes: 1, selectedFiles: 3 } },
    generatedAt: "2026-12-09T00:00:00.000Z"
  });

  it("replaces the snapshot configuration and discloses its provenance", () => {
    const report = analyzeSnapshots({ ...input(), configOverride: { text: "version: 1\nservices:\n  explicit:\n    roots: [override-src]\n", source: "--config" } });
    expect(report.graph.nodes.map((node) => node.id)).toContain("SERVICE:override-src");
    expect(report.graph.nodes.map((node) => node.id)).not.toContain("SERVICE:snapshot-src");
    expect(report.diagnostics.warnings).toContain("Configuration was supplied by --config; the analyzed snapshot's .changetrace.yml was not authoritative.");
    expect(report.diagnostics.warnings).toContain("Service/module boundaries used the explicit --config override instead of the analyzed snapshot's configuration file.");
  });

  it("keeps the snapshot configuration authoritative without an override", () => {
    const report = analyzeSnapshots(input());
    expect(report.graph.nodes.map((node) => node.id)).toContain("SERVICE:snapshot-src");
    expect(report.diagnostics.warnings).not.toContain("Configuration was supplied by --config; the analyzed snapshot's .changetrace.yml was not authoritative.");
  });

  it("uses the pull-request changed-file list as authoritative when base and head branches diverge", () => {
    const original = input();
    const baseFile = original.head.files.find((file) => file.path === "override-src/b.ts")!;
    const divergentHead = { ...baseFile, bytes: text("export const b = 2;"), sha256: "different-head-content" };
    const report = analyzeSnapshots({
      ...original,
      sourceKind: "github",
      head: { ...original.head, files: original.head.files.map((file) => file.path === divergentHead.path ? divergentHead : file) }
    });
    expect(report.changes.map((change) => change.newPath ?? change.oldPath)).toEqual(["snapshot-src/a.ts"]);
    expect(report.diagnostics.counters.snapshotOnlyDiffs).toBe(1);
    expect(report.diagnostics.warnings).toContain("The supplied base/head snapshots differ on 1 paths outside the authoritative pull-request changed-file list; those paths are not counted as PR changes. The branch may have diverged from the current base.");
  });

  it("ignores oversized overrides and reports the truncation", () => {
    const report = analyzeSnapshots({ ...input(), configOverride: { text: "version: 1\n" + "#".repeat(64 * 1024), source: "--config" } });
    expect(report.graph.nodes.map((node) => node.id)).toContain("SERVICE:snapshot-src");
    expect(report.diagnostics.warnings).toContain("--config: configuration override exceeded the 64 KiB bound and was ignored.");
  });
});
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
    const fanIn = Array.from({ length: 5 }, (_, index) => edge(`e${index}`, `consumer${index}`, "shared"));
    const bounded = traceReverseImpactDetailed(["shared"], fanIn, { maxTotalPaths: 2 });
    expect(bounded.paths).toHaveLength(2);
    expect(bounded.truncated).toBe(true);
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

  it("matches the LLD 13.1 per-factor caps, coverage subtraction gate and four recommendations", () => {
    const capped = calculateRisk({ highBreakingContracts: 5, probableBreakingContracts: 5, confirmedConsumers: 10, probableConsumers: 10, deepPaths: 1, servicesWithoutTests: 5, servicesWithCandidates: 5, configChanges: 5, unsupportedIntersecting: 5, parserErrorsOnChanges: 1 });
    expect(capped.index).toBe(100);
    expect(capped.factors).toEqual(expect.arrayContaining([
      { ruleId: "OPENAPI_CONFIRMED_BREAKING", points: 40 }, { ruleId: "OPENAPI_PROBABLE_BREAKING", points: 25 },
      { ruleId: "CONFIRMED_IMPACT", points: 16 }, { ruleId: "PROBABLE_IMPACT", points: 8 }, { ruleId: "DEEP_IMPACT", points: 4 },
      { ruleId: "VERIFICATION_GAP", points: 20 }, { ruleId: "CANDIDATE_WITHOUT_EXECUTION_EVIDENCE", points: 6 },
      { ruleId: "CONFIGURATION_CHANGE", points: 15 }, { ruleId: "UNSUPPORTED_IMPACT_AREA", points: 15 }, { ruleId: "CHANGED_FILE_PARSER_ERROR", points: 10 }
    ]));
    const noCoverage = calculateRisk({ probableBreakingContracts: 1 });
    expect(noCoverage.factors).toEqual([{ ruleId: "OPENAPI_PROBABLE_BREAKING", points: 15 }]);
    expect(noCoverage.recommendation).toBe("READY_FOR_VERIFICATION");
    const floor = calculateRisk({ verifiedCoverageHits: 50 });
    expect(floor.index).toBe(0);
    expect(floor.factors).toEqual([{ ruleId: "VERIFIED_CHANGED_LINE_COVERAGE", points: -10 }]);
    expect(calculateRisk({ insufficientEvidence: true }).recommendation).toBe("INSUFFICIENT_EVIDENCE");
    expect(calculateRisk({ highBreakingContracts: 1, confirmedConsumers: 1, servicesWithoutTests: 1 }).recommendation).toBe("BLOCKED_PENDING_VERIFICATION");
    expect(calculateRisk({ highBreakingContracts: 1 }).recommendation).toBe("CAUTION");
    expect(calculateRisk({ configChanges: 1 }).recommendation).toBe("CAUTION");
    expect(calculateRisk({ confirmedConsumers: 5, probableConsumers: 2, servicesWithoutTests: 2 }).recommendation).toBe("CAUTION");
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
describe("OpenAPI parameter, range and response rules (Stage 4.1/4.2)", () => {
  it("classifies added and made-required parameters, serialization changes and narrowed media types", () => {
    const before = `openapi: 3.1.0
paths:
  /orders/{id}:
    get:
      parameters:
        - { name: id, in: path, required: true, style: simple, explode: false, schema: { type: string } }
        - { name: locale, in: query, required: false, style: form, explode: true, schema: { type: string } }
      responses:
        '200': { description: ok }
    post:
      requestBody:
        required: false
        content:
          application/json:
            schema: { type: object, properties: { a: { type: string } } }
          application/xml:
            schema: { type: object }
      responses:
        '200': { description: ok }
`;
    const after = before
      .replace("        - { name: locale, in: query, required: false, style: form, explode: true, schema: { type: string } }", "        - { name: locale, in: query, required: true, style: form, explode: false, schema: { type: string } }\n        - { name: page, in: query, required: true, schema: { type: integer } }")
      .replace("          application/xml:\n            schema: { type: object }\n", "")
      .replace("        required: false", "        required: true");
    const result = compareOpenApi(before, after, "openapi.yaml", "a".repeat(40), "b".repeat(40));
    expect(result.supported).toBe(true);
    expect(result.findings).toEqual(expect.arrayContaining([
      expect.objectContaining({ ruleId: "OPENAPI-PARAMETER-MADE-REQUIRED", severity: "HIGH", confidence: "CONFIRMED" }),
      expect.objectContaining({ ruleId: "OPENAPI-PARAMETER-REQUIRED-ADDED", severity: "HIGH", confidence: "CONFIRMED" }),
      expect.objectContaining({ ruleId: "OPENAPI-PARAMETER-SERIALIZATION-CHANGED", severity: "MEDIUM", confidence: "CONFIRMED" }),
      expect.objectContaining({ ruleId: "OPENAPI-REQUEST-MEDIA-TYPE-NARROWED", severity: "HIGH", confidence: "CONFIRMED" }),
      expect.objectContaining({ ruleId: "OPENAPI-REQUEST-BODY-MADE-REQUIRED", severity: "HIGH", confidence: "CONFIRMED" })
    ]));
  });

  it("narrows ranges, patterns and formats and classifies response status additions and removals", () => {
    const before = `openapi: 3.1.0
paths:
  /orders:
    post:
      parameters:
        - name: page
          in: query
          schema: { type: integer, minimum: 0, format: int32 }
        - name: code
          in: query
          schema: { type: string, pattern: '^[a-z]+', format: uuid }
      requestBody:
        content:
          application/json:
            schema:
              type: object
              properties:
                amount:
                  type: number
                  minimum: 0
                  maximum: 100
                currency:
                  type: string
                  pattern: '^[A-Z]{3}'
      responses:
        '200': { description: ok }
        '404': { description: missing }
`;
    const after = before
      .replace("schema: { type: integer, minimum: 0, format: int32 }", "schema: { type: integer, minimum: 1, format: int64 }")
      .replace("schema: { type: string, pattern: '^[a-z]+', format: uuid }", "schema: { type: string, pattern: '^[a-z]{3}', format: email }")
      .replace("maximum: 100", "maximum: 50")
      .replace("pattern: '^[A-Z]{3}'", "pattern: '^[A-Z]{4}'")
      .replace("        '404': { description: missing }\n", "")
      .replace("        '200': { description: ok }", "        '200': { description: ok }\n        '202': { description: accepted }");
    const result = compareOpenApi(before, after, "openapi.yaml", "a".repeat(40), "b".repeat(40));
    expect(result.findings).toEqual(expect.arrayContaining([
      expect.objectContaining({ ruleId: "OPENAPI-PARAMETER-CONSTRAINT-NARROWED", severity: "HIGH", confidence: "CONFIRMED" }),
      expect.objectContaining({ ruleId: "OPENAPI-PARAMETER-FORMAT-CHANGED", severity: "HIGH", confidence: "CONFIRMED" }),
      expect.objectContaining({ ruleId: "OPENAPI-PARAMETER-PATTERN-NARROWED", severity: "HIGH", confidence: "CONFIRMED" }),
      expect.objectContaining({ ruleId: "OPENAPI-REQUEST-RANGE-NARROWED", severity: "HIGH", confidence: "CONFIRMED" }),
      expect.objectContaining({ ruleId: "OPENAPI-REQUEST-PATTERN-NARROWED", severity: "HIGH", confidence: "CONFIRMED" }),
      expect.objectContaining({ ruleId: "OPENAPI-RESPONSE-STATUS-REMOVED", severity: "MEDIUM", confidence: "PROBABLE" }),
      expect.objectContaining({ ruleId: "OPENAPI-RESPONSE-STATUS-ADDED", severity: "LOW", confidence: "POSSIBLE" })
    ]));
  });
});

describe("OpenAPI discovery and consumer precedence (Stage 4.3/4.4)", () => {
  const specV1 = `openapi: 3.1.0\npaths:\n  /orders/{id}:\n    get:\n      responses:\n        '200': { description: ok }\n`;
  const specV2 = specV1.replace("      responses:", "      security: [{ bearerAuth: [] }]\n      responses:");
  const text = (value: string) => new TextEncoder().encode(value);
  const analyze = async (options: { base: Record<string, string>; head: Record<string, string>; changed: string[]; parsedPaths: string[] }) => {
    const baseSha = "a".repeat(40), headSha = "b".repeat(40);
    const baseFiles = Object.entries(options.base).map(([path, value], index) => ({ path, bytes: text(value), sha256: `base-${index}` }));
    const headFiles = Object.entries(options.head).map(([path, value], index) => ({ path, bytes: text(value), sha256: `head-${index}` }));
    const parse = (files: Array<{ path: string; bytes: Uint8Array }>, sha: string) => parseSourcesInNode(files.filter((file) => options.parsedPaths.includes(file.path)).map(({ path, bytes }) => ({ path, bytes })), sha);
    const parsedBase = await parse(baseFiles, baseSha), parsedHead = await parse(headFiles, headSha);
    const stats = { compressedBytes: 1, entries: headFiles.length, expandedBytes: 1, selectedBytes: 1, selectedFiles: headFiles.length };
    return analyzeSnapshots({
      repository: { host: "github.com", owner: "acme", name: "orders", canonicalUrl: "https://github.com/acme/orders" },
      pullRequest: { number: 21, title: "Contract rules", state: "open", draft: false, merged: false, htmlUrl: "https://github.com/acme/orders/pull/21", baseSha, headSha, baseRef: "main", headRef: "feature", baseRepository: "acme/orders", headRepository: "acme/orders", isFork: false, updatedAt: "2026-12-05T00:00:00Z" },
      changedFiles: options.changed.map((filename) => ({ filename, status: "modified" as const, additions: 1, deletions: 0, changes: 1 })),
      base: { sha: baseSha, files: baseFiles, skipped: [], stats },
      head: { sha: headSha, files: headFiles, skipped: [], stats }, parsedBase, parsedHead, generatedAt: "2026-12-05T00:00:00.000Z"
    });
  };

  it("discovers a standard OpenAPI path that is absent from the changed-file list", async () => {
    const report = await analyze({
      base: { "api/openapi.yaml": specV1, "src/a.ts": "export const a = 1;" },
      head: { "api/openapi.yaml": specV2, "src/a.ts": "export const a = 2;" },
      changed: ["src/a.ts"], parsedPaths: ["src/a.ts"]
    });
    expect(report.contracts).toContainEqual(expect.objectContaining({ ruleId: "OPENAPI-SECURITY-REQUIREMENT-TIGHTENED", consumerConfidence: "UNKNOWN" }));
    expect(report.contracts[0]?.limitations).toContain("No consumer found in the indexed supported scope.");
  });

  it("discovers a spec referenced from a build config and warns about invalid standard-path documents", async () => {
    const specPath = "documentation/interface.yaml";
    const report = await analyze({
      base: { [specPath]: specV1, "package.json": '{"name":"orders","scripts":{"docgen":"node docgen.js"}}', "openapi.yaml": "openapi: 2.0\ninfo: { title: legacy }\n" },
      head: { [specPath]: specV2, "package.json": '{"name":"orders","scripts":{"docgen":"node docgen.js"},"openapi":"documentation/interface.yaml"}', "openapi.yaml": "openapi: 2.0\ninfo: { title: legacy }\n" },
      changed: ["package.json"], parsedPaths: []
    });
    expect(report.contracts).toContainEqual(expect.objectContaining({ ruleId: "OPENAPI-SECURITY-REQUIREMENT-TIGHTENED" }));
    expect(report.diagnostics.warnings).toContain('OpenAPI spec "openapi.yaml" at a standard path is not a supported OpenAPI 3.0/3.1 document; its contract coverage was not analyzed.');
  });

  it("applies .changetrace.yml apiSpecs precedence and discloses configured specs that cannot be analyzed", async () => {
    const config = "version: 1\napiSpecs: [contracts/orders.txt, contracts/missing.yaml, contracts/legacy.yaml]\n";
    const report = await analyze({
      base: { "contracts/orders.txt": specV1, "contracts/legacy.yaml": "swagger: '2.0'\n", ".changetrace.yml": config },
      head: { "contracts/orders.txt": specV2, "contracts/legacy.yaml": "swagger: '2.0'\n", ".changetrace.yml": config },
      changed: ["contracts/orders.txt", ".changetrace.yml"], parsedPaths: []
    });
    expect(report.contracts).toContainEqual(expect.objectContaining({ ruleId: "OPENAPI-SECURITY-REQUIREMENT-TIGHTENED" }));
    expect(report.diagnostics.warnings).toContain('Configured OpenAPI spec "contracts/missing.yaml" was not found in the indexed snapshots.');
    expect(report.diagnostics.warnings).toContain('Configured OpenAPI spec "contracts/legacy.yaml" is not an OpenAPI 3.0/3.1 document.');
  });

  it("lets an explicit .changetrace.yml consumer mapping beat the source-name heuristic", async () => {
    const config = "version: 1\nservices:\n  web:\n    roots: [frontend]\nconsumes:\n  - service: web\n    operation: GET /orders/{id}\n";
    const report = await analyze({
      base: { "api/openapi.yaml": specV1, "frontend/component.ts": "export const component = true;", ".changetrace.yml": config },
      head: { "api/openapi.yaml": specV2, "frontend/component.ts": "export const component = true;", ".changetrace.yml": config },
      changed: ["api/openapi.yaml"], parsedPaths: ["frontend/component.ts"]
    });
    expect(report.contracts[0]).toMatchObject({ consumerConfidence: "CONFIRMED", consumerNodeIds: ["FILE:frontend/component.ts"] });
    expect(report.graph.edges).toContainEqual(expect.objectContaining({ type: "CONSUMES", confidence: "CONFIRMED", detector: "config-declared-consumer" }));
    expect(report.graph.impactPaths).toContainEqual(expect.objectContaining({ seedNodeId: "API_OPERATION:api/openapi.yaml:GET /orders/{id}", impactedNodeId: "FILE:frontend/component.ts", confidence: "CONFIRMED" }));
  });

  it("scopes operation node IDs and findings by spec path when two specs declare the same operation", async () => {
    const first = "api/openapi.yaml", second = "web/openapi.yaml";
    const report = await analyze({ base: { [first]: specV1, [second]: specV1 }, head: { [first]: specV2, [second]: specV2 }, changed: [first, second], parsedPaths: [] });
    const findings = report.contracts.filter((contract) => contract.ruleId === "OPENAPI-SECURITY-REQUIREMENT-TIGHTENED");
    expect(findings).toHaveLength(2);
    expect(new Set(findings.map((contract) => contract.id)).size).toBe(2);
    expect(findings.map((contract) => contract.specPath).sort()).toEqual([first, second]);
    expect(report.graph.nodes.filter((node) => node.type === "API_OPERATION").map((node) => node.id).sort()).toEqual([
      `API_OPERATION:${first}:GET /orders/{id}`,
      `API_OPERATION:${second}:GET /orders/{id}`
    ]);
    for (const finding of report.findings.filter((item) => item.ruleId === "OPENAPI-SECURITY-REQUIREMENT-TIGHTENED")) {
      const contract = findings.find((item) => item.id === finding.relatedContractIds[0]);
      expect(finding.changedNodeIds).toEqual([`FILE:${contract?.specPath}`, `API_OPERATION:${contract?.specPath}:GET /orders/{id}`]);
    }
  });

  it("maps consumers through endpoint literals and dependency declarations before falling back to names", async () => {
    const literalSource = 'export const base = "/orders/{id}";';
    const literal = await analyze({
      base: { "api/openapi.yaml": specV1, "src/endpoint.ts": literalSource },
      head: { "api/openapi.yaml": specV2, "src/endpoint.ts": literalSource },
      changed: ["api/openapi.yaml"], parsedPaths: ["src/endpoint.ts"]
    });
    expect(literal.contracts[0]).toMatchObject({ consumerConfidence: "PROBABLE", consumerNodeIds: ["FILE:src/endpoint.ts"] });
    expect(literal.contracts[0]?.limitations).toContain("A route string literal was found, but a specific API call was not confirmed.");
    expect(literal.graph.edges).toContainEqual(expect.objectContaining({ type: "CONSUMES", confidence: "PROBABLE", detector: "contract-endpoint-literal" }));

    const dependencySource = 'import { OrdersApi } from "@acme/orders-client";\nexport const api = OrdersApi;';
    const dependency = await analyze({
      base: { "services/orders/openapi.yaml": specV1, "src/client.ts": dependencySource },
      head: { "services/orders/openapi.yaml": specV2, "src/client.ts": dependencySource },
      changed: ["services/orders/openapi.yaml"], parsedPaths: ["src/client.ts"]
    });
    expect(dependency.contracts[0]).toMatchObject({ consumerConfidence: "PROBABLE", consumerNodeIds: ["FILE:src/client.ts"] });
    expect(dependency.contracts[0]?.limitations).toContain("Dependency/import name matches the provider token; API usage was not confirmed.");
    expect(dependency.graph.edges).toContainEqual(expect.objectContaining({ type: "CONSUMES", confidence: "PROBABLE", detector: "contract-dependency-declaration" }));
  });

  it("reports no confirmed consumer without inventing one", async () => {
    const report = await analyze({
      base: { "api/openapi.yaml": specV1, "src/util.ts": "export const util = 1;" },
      head: { "api/openapi.yaml": specV2, "src/util.ts": "export const util = 1;" },
      changed: ["api/openapi.yaml"], parsedPaths: ["src/util.ts"]
    });
    expect(report.contracts[0]).toMatchObject({ consumerConfidence: "UNKNOWN", consumerNodeIds: [] });
    expect(report.contracts[0]?.limitations).toContain("No consumer found in the indexed supported scope.");
    expect(report.graph.edges.filter((edge) => edge.type === "CONSUMES")).toEqual([]);
  });
});

describe("OpenAPI degradation fixtures (Stage 4.5)", () => {
  const sha = (char: string) => char.repeat(40);
  it("reports invalid YAML and version mismatches as unsupported with no fabricated findings", () => {
    const valid = `openapi: 3.1.0\npaths:\n  /orders:\n    get:\n      operationId: getOrders\n      responses:\n        '200': { description: ok }\n`;
    const invalidYaml = valid.replace("      responses:", "      responses: [unterminated");
    const versionMismatch = valid.replace("openapi: 3.1.0", "openapi: 2.0.0");
    for (const head of [invalidYaml, versionMismatch]) {
      const result = compareOpenApi(valid, head, "openapi.yaml", sha("a"), sha("b"));
      expect(result.supported).toBe(false);
      expect(result.findings).toEqual([]);
      expect(result.limitations).toEqual(["OpenAPI document could not be parsed or did not declare OpenAPI 3.0/3.1."]);
    }
  });

  it("discloses duplicate operationIds and withholds ambiguous generated-client mapping", () => {
    const before = `openapi: 3.1.0
paths:
  /orders:
    get:
      operationId: listOrders
      responses: { '200': { description: ok } }
  /invoices:
    get:
      operationId: listOrders
      responses: { '200': { description: ok } }
`;
    const after = before.replaceAll("      responses: { '200': { description: ok } }", "      security: [{ bearerAuth: [] }]\n      responses: { '200': { description: ok } }");
    const result = compareOpenApi(before, after, "openapi.yaml", sha("a"), sha("b"));
    expect(result.supported).toBe(true);
    expect(result.findings.length).toBeGreaterThan(0);
    expect(result.findings.every((finding) => finding.operationId === undefined)).toBe(true);
    expect(result.limitations).toContain('Duplicate operationId "listOrders" is ambiguous; generated-client consumer mapping was not applied for it.');
  });

  it("keeps a cyclic local reference disclosed instead of producing a compatibility claim", () => {
    const cyclic = `openapi: 3.1.0
paths:
  /orders:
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
    const result = compareOpenApi(cyclic, cyclic, "openapi.yaml", sha("a"), sha("b"));
    expect(result.supported).toBe(true);
    expect(result.findings).toEqual([]);
    expect(result.limitations.some((limitation) => limitation.includes("cyclic local reference"))).toBe(true);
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
    expect(report.graph.edges).toContainEqual(expect.objectContaining({ from: contract?.consumerNodeIds[0], to: "API_OPERATION:openapi.yaml:GET /orders/{id}", type: "CONSUMES", confidence: "CONFIRMED", detector: "openapi-operationId-client-reference" }));
    expect(report.graph.impactPaths).toContainEqual(expect.objectContaining({ seedNodeId: "API_OPERATION:openapi.yaml:GET /orders/{id}", impactedNodeId: contract?.consumerNodeIds[0], confidence: "CONFIRMED" }));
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
    expect(report.changes[0]?.symbolChanges).toEqual([expect.objectContaining({ kind: "SYMBOL_MAPPING_UNRESOLVED", confidence: "UNKNOWN", name: path })]);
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
    expect(report.changes[0]?.symbolChanges).toContainEqual(expect.objectContaining({ kind: "SIGNATURE_CHANGED", confidence: "CONFIRMED" }));
    expect(report.graph.edges.filter((item) => item.type === "IMPORTS")).toHaveLength(2);
    expect(report.graph.edges.every((item) => item.evidence.length > 0)).toBe(true);
    expect(report.graph.impactPaths.map((item) => [item.impactedNodeId, item.depth])).toEqual([
      ["FILE:src/service.ts", 1],
      ["FUNCTION:src/service.ts#read((id: string))", 1],
      ["FILE:src/controller.ts", 2],
      ["FUNCTION:src/controller.ts#show((id: string))", 2]
    ]);
    expect(report.summary.impactedNodes).toBe(4);
    expect(report.engine.parserVersions["web-tree-sitter"]).toBe("0.27.2");
  });

  it("classifies every LLD §9.3 symbol status from parser facts (Stage 3.6)", async () => {
    const sha = "3".repeat(40), text = (value: string) => new TextEncoder().encode(value);
    const parse = async (source: string) => (await parseSourcesInNode([{ path: "src/Thing.java", bytes: text(source) }], sha))[0]!;
    const changes = async (before: string, after: string) => compareParsedDeclarations((await parse(before)).declarations, (await parse(after)).declarations);

    expect((await changes("package app; class Thing { int keep; }", "package app; class Thing { }")).map((item) => item.kind)).toContain("SYMBOL_REMOVED");
    expect((await changes("package app; class Thing { }", "package app; class Thing { int added; }")).map((item) => item.kind)).toContain("SYMBOL_ADDED");
    expect((await changes("package app; class Thing { int load(int a) { return a; } }", "package app; class Thing { int load(int a, int b) { return a + b; } }")).map((item) => item.kind)).toContain("SIGNATURE_CHANGED");
    expect((await changes("package app; class Thing { public int load(int a) { return a; } }", "package app; class Thing { private int load(int a) { return a; } }")).map((item) => item.kind)).toContain("VISIBILITY_CHANGED");
    expect((await changes('package app; class Thing { public String load(int a) { return "x"; } }', 'package app; class Thing { public int load(int a) { return "x"; } }')).map((item) => item.kind)).toContain("TYPE_CHANGED");
    expect((await changes("package app; class Thing { public int load(int a) { return a; } }", "package app; class Thing { @Deprecated public int load(int a) { return a; } }")).map((item) => item.kind)).toContain("ANNOTATION_CHANGED");
    expect((await changes("package app; class Thing { public int load(int a) { return a; } }", "package app; class Thing { public int load(int a) { return a + 1; } }")).map((item) => item.kind)).toContain("BODY_CHANGED");
    expect((await changes("package app; public class Thing { }", "package app; public final class Thing { }")).map((item) => item.kind)).toContain("DECLARATION_CHANGED");

    // Formatting-only edits within the body must not become semantic changes.
    expect(await changes("package app; class Thing { public int load(int a) { return a; } }", "package app; class Thing {\n  public int load(int a) {\n\n    return a;\n  }\n}")).toEqual([]);

    // Several unmatched overloads cannot be paired without fabricating identity.
    const ambiguous = await changes("package app; class Thing { int load(int a) { return a; } int load(String a) { return 1; } }", "package app; class Thing { int load(long a) { return 1; } int load(double a) { return 2; } }");
    expect(ambiguous.map((item) => item.kind)).toContain("UNKNOWN_SYMBOL_DIFF");
    expect(ambiguous.filter((item) => item.kind === "SYMBOL_REMOVED")).toHaveLength(2);
    expect(ambiguous.filter((item) => item.kind === "SYMBOL_ADDED")).toHaveLength(2);
  });

  it("seeds deleted symbols and deleted files against the baseline graph with base evidence (Stage 3.7)", async () => {
    const baseSha = "4".repeat(40), headSha = "5".repeat(40), text = (value: string) => new TextEncoder().encode(value);
    const model = "src/model.ts", service = "src/service.ts", legacy = "src/legacy.ts", app = "src/app.ts";
    const baseFiles = [
      { path: model, bytes: text("export function gone() { return 1; }"), sha256: "1" },
      { path: service, bytes: text('import { gone } from "./model"; export function use() { return gone(); }'), sha256: "2" },
      { path: legacy, bytes: text("export function legacy() { return 1; }"), sha256: "3" },
      { path: app, bytes: text('import { legacy } from "./legacy"; export function run() { return legacy(); }'), sha256: "4" }
    ];
    const headFiles = [
      { path: model, bytes: text("export function kept() { return 2; }"), sha256: "5" },
      baseFiles[1]!,
      baseFiles[3]!
    ];
    const parsedBase = await parseSourcesInNode(baseFiles, baseSha);
    const parsedHead = await parseSourcesInNode(headFiles, headSha);
    const snapshot = (sha: string, files: typeof baseFiles) => ({ sha, files, skipped: [], stats: { compressedBytes: 1, entries: files.length, expandedBytes: 1, selectedBytes: 1, selectedFiles: files.length } });
    const pr = { number: 9, title: "Remove legacy surface", state: "open" as const, draft: false, merged: false, htmlUrl: "https://github.com/acme/app/pull/9", baseSha, headSha, baseRef: "main", headRef: "feature", baseRepository: "acme/app", headRepository: "acme/app", isFork: false, updatedAt: "2026-12-05T00:00:00Z" };
    const report = analyzeSnapshots({
      repository: { host: "github.com", owner: "acme", name: "app", canonicalUrl: "https://github.com/acme/app" }, pullRequest: pr,
      changedFiles: [
        { filename: model, status: "modified", additions: 1, deletions: 1, changes: 2 },
        { filename: legacy, status: "removed", additions: 0, deletions: 1, changes: 1 }
      ],
      base: snapshot(baseSha, baseFiles), head: snapshot(headSha, headFiles), parsedBase, parsedHead, generatedAt: "2026-12-05T00:00:00.000Z"
    });
    const baseEvidence = (edgeIds: readonly string[]) => report.graph.edges.filter((edge) => edgeIds.includes(edge.id)).flatMap((edge) => edge.evidence);
    const symbolPath = report.graph.impactPaths.find((path) => path.seedNodeId.includes(`${model}#gone`) && path.impactedNodeId.includes(`${service}#use`));
    expect(symbolPath).toBeDefined();
    expect(symbolPath?.confidence).toBe("PROBABLE");
    expect(baseEvidence(symbolPath!.edgeIds).every((item) => item.snapshotSha === baseSha && item.evidenceKind === "AST_CALL")).toBe(true);
    const filePath = report.graph.impactPaths.find((path) => path.seedNodeId === `FILE:${legacy}` && path.impactedNodeId === `FILE:${app}`);
    expect(filePath).toMatchObject({ confidence: "CONFIRMED" });
    expect(baseEvidence(filePath!.edgeIds).every((item) => item.snapshotSha === baseSha && item.evidenceKind === "AST_IMPORT")).toBe(true);
    expect(report.evidence).toContainEqual(expect.objectContaining({ evidenceKind: "AST_CALL", snapshotSha: baseSha, path: service }));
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
  it("follows re-export chains and nested index files when resolving imports and calls (Stage 3.5)", async () => {
    const sha = "b".repeat(40), text = (value: string) => new TextEncoder().encode(value);
    const files = [
      { path: "src/index.ts", bytes: text('export { sum } from "./lib";'), sha256: "1" },
      { path: "src/lib/index.ts", bytes: text('export { sum } from "./math";'), sha256: "2" },
      { path: "src/lib/math.ts", bytes: text("export function sum(a: number, b: number) { return a + b; }"), sha256: "3" },
      { path: "src/app.ts", bytes: text('import { sum } from "./index"; export function run() { return sum(1, 2); }'), sha256: "4" }
    ];
    const parsed = await parseSourcesInNode(files, sha);
    const graph = buildSourceGraph([], parsed, new Set());
    expect(graph.unresolvedLocalImports).toBe(0);
    expect(graph.edges.filter((item) => item.type === "IMPORTS").map((item) => [item.from, item.to])).toEqual([
      ["FILE:src/app.ts", "FILE:src/index.ts"],
      ["FILE:src/index.ts", "FILE:src/lib/index.ts"],
      ["FILE:src/lib/index.ts", "FILE:src/lib/math.ts"]
    ]);
    const call = graph.edges.find((item) => item.type === "CALLS");
    expect(call).toMatchObject({ confidence: "PROBABLE", detector: "tree-sitter-unique-local-call" });
    expect(call?.from).toContain("src/app.ts#run");
    expect(call?.to).toContain("src/lib/math.ts#sum");
  });
  it("resolves tsconfig paths aliases, including index fallback, without implying compiler semantics (Stage 3.5)", async () => {
    const sha = "c".repeat(40), text = (value: string) => new TextEncoder().encode(value);
    const files = [
      { path: "tsconfig.json", bytes: text('{\n  // bounded hint\n  "compilerOptions": {\n    "baseUrl": ".",\n    "paths": {\n      "@/*": ["src/*"],\n      "@lib/*": ["src/lib/*"],\n    },\n  },\n}\n'), sha256: "1" },
      { path: "src/lib/math.ts", bytes: text("export function sum(a: number, b: number) { return a + b; }"), sha256: "2" },
      { path: "src/lib/index.ts", bytes: text('export { sum } from "./math";'), sha256: "3" },
      { path: "src/util/index.ts", bytes: text("export function util() { return 1; }"), sha256: "4" },
      { path: "src/main.ts", bytes: text('import { sum } from "@lib/math"; import { util } from "@/util"; export function load() { return sum(util(), 2); }'), sha256: "5" }
    ];
    const parsed = await parseSourcesInNode(files, sha);
    const graph = buildSourceGraph([], parsed, new Set(), new Map([[sha, readTsconfigHints(files)]]));
    expect(graph.unresolvedLocalImports).toBe(0);
    const imports = graph.edges.filter((item) => item.type === "IMPORTS");
    expect(imports).toContainEqual(expect.objectContaining({ from: "FILE:src/main.ts", to: "FILE:src/lib/math.ts", detector: "tree-sitter-tsconfig-path-import", confidence: "CONFIRMED" }));
    expect(imports).toContainEqual(expect.objectContaining({ from: "FILE:src/main.ts", to: "FILE:src/util/index.ts", detector: "tree-sitter-tsconfig-path-import" }));
    const calls = graph.edges.filter((item) => item.type === "CALLS" && item.from.includes("src/main.ts#load"));
    expect(calls).toHaveLength(2);
    expect(calls.every((item) => item.confidence === "PROBABLE")).toBe(true);
    expect(calls.map((item) => item.to).sort()).toEqual([
      expect.stringContaining("src/lib/math.ts#sum"),
      expect.stringContaining("src/util/index.ts#util")
    ]);
  });
  it("resolves Java static and qualified type imports while keeping qualified receiver calls UNKNOWN (Stage 3.5)", async () => {
    const sha = "f".repeat(40), text = (value: string) => new TextEncoder().encode(value);
    const appPath = "src/main/java/com/acme/App.java";
    const files = [
      { path: "src/main/java/com/acme/util/Strings.java", bytes: text("package com.acme.util; public class Strings { public static String trim(String value) { return value; } }"), sha256: "1" },
      { path: "src/main/java/com/acme/util/Constants.java", bytes: text("package com.acme.util; public class Constants { public static class Holder { public static int size() { return 1; } } }"), sha256: "2" },
      { path: appPath, bytes: text("package com.acme; import static com.acme.util.Strings.trim; import com.acme.util.Constants.Holder; public class App { public String run(String value) { return trim(value); } public int size() { return Holder.size(); } }"), sha256: "3" }
    ];
    const parsed = await parseSourcesInNode(files, sha);
    const app = parsed.find((file) => file.path === appPath)!;
    expect(app.imports).toContainEqual(expect.objectContaining({ source: "com.acme.util.Strings.trim", bindings: ["trim"], staticImport: true }));
    expect(app.imports).toContainEqual(expect.objectContaining({ source: "com.acme.util.Constants.Holder", bindings: ["Holder"] }));
    const graph = buildSourceGraph([], parsed, new Set());
    const imports = graph.edges.filter((item) => item.type === "IMPORTS");
    expect(imports).toContainEqual(expect.objectContaining({ from: `FILE:${appPath}`, to: "FILE:src/main/java/com/acme/util/Strings.java", detector: "tree-sitter-java-import", limitations: ["Java static import resolved to the declaring type's file; the imported member itself is not resolved separately."] }));
    expect(imports).toContainEqual(expect.objectContaining({ from: `FILE:${appPath}`, to: "FILE:src/main/java/com/acme/util/Constants.java", detector: "tree-sitter-java-import" }));
    const call = graph.edges.find((item) => item.type === "CALLS");
    expect(call).toMatchObject({ confidence: "PROBABLE" });
    expect(call?.from).toContain("App.java#com.acme.App.run");
    expect(call?.to).toContain("Strings.java#com.acme.util.Strings.trim");
    expect(graph.edges.some((item) => item.type === "UNRESOLVED" && item.limitations?.[0]?.includes("Runtime receiver `Holder`"))).toBe(true);
  });
  it("keeps unmatched tsconfig path aliases UNKNOWN instead of fabricating an import target (Stage 3.5)", async () => {
    const sha = "1".repeat(40), text = (value: string) => new TextEncoder().encode(value);
    const files = [
      { path: "tsconfig.json", bytes: text('{"compilerOptions":{"baseUrl":".","paths":{"@/*":["src/*"]}}}'), sha256: "1" },
      { path: "src/main.ts", bytes: text('import { missing } from "@/nope/missing"; export function load() { return missing(); }'), sha256: "2" }
    ];
    const parsed = await parseSourcesInNode(files, sha);
    const graph = buildSourceGraph([], parsed, new Set(), new Map([[sha, readTsconfigHints(files)]]));
    expect(graph.edges.filter((item) => item.type === "IMPORTS")).toHaveLength(0);
    expect(graph.unresolvedLocalImports).toBe(0);
    const unresolved = graph.edges.filter((item) => item.type === "UNRESOLVED");
    expect(unresolved).toContainEqual(expect.objectContaining({ confidence: "UNKNOWN", detector: "bounded-static-resolution" }));
    expect(unresolved.some((item) => item.limitations?.[0]?.includes('tsconfig paths alias matched "@/nope/missing" but no indexed file resolved'))).toBe(true);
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
  it("emits candidate-set UNKNOWN evidence for overloads and unresolved runtime receivers with no sole Confirmed target (CT-025)", async () => {
    const sha = "a".repeat(40), text = (value: string) => new TextEncoder().encode(value);
    const source = [
      "package app;",
      "class Worker {",
      "  int load(int id) { return id; }",
      "  int load(String id) { return 1; }",
      "  int run() { return load(1); }",
      "  int call(Service service) { return service.load(1); }",
      "}",
      ""
    ].join("\n");
    const parsed = await parseSourcesInNode([{ path: "src/Worker.java", bytes: text(source) }], sha);
    const graph = buildSourceGraph([], parsed, new Set());
    // No call edge of any confidence may name a sole target.
    expect(graph.edges.filter((item) => item.type === "CALLS")).toHaveLength(0);
    const unresolved = graph.edges.filter((item) => item.type === "UNRESOLVED" && item.confidence === "UNKNOWN");
    const bareOverload = unresolved.find((edge) => edge.evidence.some((item) => item.startLine === 5));
    expect(bareOverload).toMatchObject({ confidence: "UNKNOWN", detector: "bounded-static-resolution" });
    expect(bareOverload?.limitations).toContain("2 in-snapshot targets matched; destination remains unresolved.");
    expect(bareOverload?.evidence[0]).toMatchObject({ evidenceKind: "AST_CALL", path: "src/Worker.java", startLine: 5, snapshotSha: sha });
    const receiverCall = unresolved.find((edge) => edge.evidence.some((item) => item.startLine === 6));
    expect(receiverCall?.limitations?.[0]).toContain("Runtime receiver `service`");
    expect(receiverCall?.limitations?.[0]).toContain("2 same-name callable declaration(s) remain the candidate set");
    expect(receiverCall?.limitations?.[0]).toContain("no Confirmed call target was created");
    expect(receiverCall?.evidence[0]).toMatchObject({ evidenceKind: "AST_CALL", startLine: 6 });
    expect(graph.nodes.filter((node) => node.type === "UNRESOLVED").every((node) => node.confidence === "UNKNOWN")).toBe(true);
    expect(graph.nodes.filter((node) => node.type === "UNRESOLVED")).toHaveLength(2);
  });
  it("declares both child modules from a two-module pom with per-line source provenance (CT-028)", () => {
    const sha = "b".repeat(40), bytes = (value: string) => new TextEncoder().encode(value);
    const files = [
      { path: "pom.xml", bytes: bytes("<project>\n  <modules>\n    <module>modules/api</module>\n    <module>modules/worker</module>\n  </modules>\n</project>\n"), sha256: "1" },
      { path: "modules/api/src/Api.java", bytes: bytes("class Api {}"), sha256: "2" },
      { path: "modules/worker/src/Job.java", bytes: bytes("class Job {}"), sha256: "3" }
    ];
    const graph = buildRepositoryBoundaryGraph({ sha, files }, { sha, files }, new Set(["modules/worker/src/Job.java"]));
    expect(graph.nodes).toContainEqual(expect.objectContaining({ id: "MODULE:.", confidence: "CONFIRMED" }));
    expect(graph.nodes).toContainEqual(expect.objectContaining({ id: "MODULE:modules/api", label: "api", confidence: "CONFIRMED" }));
    expect(graph.nodes).toContainEqual(expect.objectContaining({ id: "MODULE:modules/worker", label: "worker", confidence: "CONFIRMED" }));
    const moduleEdges = graph.edges.filter((edge) => edge.detector === "maven-pom-modules");
    expect(moduleEdges).toHaveLength(2);
    expect(moduleEdges.find((edge) => edge.to === "MODULE:modules/api")?.evidence).toMatchObject([{ evidenceKind: "MANIFEST", path: "pom.xml", startLine: 3 }]);
    expect(moduleEdges.find((edge) => edge.to === "MODULE:modules/worker")?.evidence).toMatchObject([{ evidenceKind: "MANIFEST", path: "pom.xml", startLine: 4 }]);
    expect(graph.edges).toContainEqual(expect.objectContaining({ from: "MODULE:modules/api", to: "FILE:modules/api/src/Api.java", type: "CONTAINS", confidence: "CONFIRMED" }));
    expect(graph.edges).toContainEqual(expect.objectContaining({ from: "MODULE:modules/worker", to: "FILE:modules/worker/src/Job.java", type: "CONTAINS", confidence: "CONFIRMED" }));
  });
  it("lets explicit .changetrace.yml service mapping win over the directory heuristic with manifest evidence (Stage 3.3)", () => {
    const sha = "c".repeat(40), bytes = (value: string) => new TextEncoder().encode(value);
    const files = [
      { path: ".changetrace.yml", bytes: bytes("version: 1\nservices:\n  billing:\n    roots: [\"services/billing\"]\n  ghost:\n    roots: [\"libs/ghost\"]\n"), sha256: "1" },
      { path: "services/billing/src/Bill.java", bytes: bytes("class Bill {}"), sha256: "2" },
      { path: "services/orders/src/Order.java", bytes: bytes("class Order {}"), sha256: "3" }
    ];
    const graph = buildRepositoryBoundaryGraph({ sha, files }, { sha, files }, new Set());
    expect(graph.nodes.filter((node) => node.type === "SERVICE" && node.path === "services/billing")).toHaveLength(1);
    expect(graph.nodes).toContainEqual(expect.objectContaining({ id: "SERVICE:services/billing", label: "billing", detectionMethod: "explicit-config", confidence: "CONFIRMED" }));
    expect(graph.nodes).toContainEqual(expect.objectContaining({ id: "SERVICE:services/orders", label: "orders", detectionMethod: "directory-heuristic", confidence: "PROBABLE" }));
    expect(graph.edges).toContainEqual(expect.objectContaining({ from: "SERVICE:services/billing", to: "FILE:services/billing/src/Bill.java", detector: "changetrace-config-services", confidence: "CONFIRMED", evidence: [expect.objectContaining({ path: ".changetrace.yml", evidenceKind: "MANIFEST", startLine: 3 })] }));
    expect(graph.edges.filter((edge) => edge.from === "SERVICE:services/billing" && edge.detector === "directory-service-convention")).toHaveLength(0);
    expect(graph.warnings).toContain("Configured service root \"libs/ghost\" (ghost) matched no files in the analyzed snapshot.");
  });
  it("declares docker-compose services with detectionMethod and build-context containment, yielding the heuristic (Stage 3.3)", () => {
    const sha = "d".repeat(40), bytes = (value: string) => new TextEncoder().encode(value);
    const files = [
      { path: "docker-compose.yml", bytes: bytes("services:\n  api:\n    build: ./services/api\n  worker:\n    image: worker:1\n"), sha256: "1" },
      { path: "services/api/src/Api.ts", bytes: bytes("export const api = 1;"), sha256: "2" }
    ];
    const graph = buildRepositoryBoundaryGraph({ sha, files }, { sha, files }, new Set());
    expect(graph.nodes).toContainEqual(expect.objectContaining({ id: "SERVICE:services/api", label: "api", detectionMethod: "docker-compose", confidence: "CONFIRMED" }));
    expect(graph.nodes).toContainEqual(expect.objectContaining({ id: "SERVICE:worker", label: "worker", detectionMethod: "docker-compose", confidence: "CONFIRMED" }));
    expect(graph.nodes.filter((node) => node.id === "SERVICE:services/api")).toHaveLength(1);
    const containment = graph.edges.find((edge) => edge.from === "SERVICE:services/api");
    expect(containment).toMatchObject({ to: "FILE:services/api/src/Api.ts", detector: "docker-compose-services", confidence: "PROBABLE", evidence: [expect.objectContaining({ path: "docker-compose.yml", evidenceKind: "MANIFEST", startLine: 2 })] });
    expect(containment?.limitations?.[0]).toContain("no build, image or runtime inspection was performed");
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

describe("coverage revision gating and unresolved graph evidence", () => {
  const text = (value: string) => new TextEncoder().encode(value);
  const stats = { compressedBytes: 1, entries: 1, expandedBytes: 1, selectedBytes: 1, selectedFiles: 1 };
  const pr = (baseSha: string, headSha: string) => ({ number: 12, title: "Update service", state: "open" as const, draft: false, merged: false, htmlUrl: "https://github.com/acme/app/pull/12", baseSha, headSha, baseRef: "main", headRef: "feature", baseRepository: "acme/app", headRepository: "acme/app", isFork: false, updatedAt: "2026-12-06T00:00:00Z" });
  const repository = { host: "github.com" as const, owner: "acme", name: "app", canonicalUrl: "https://github.com/acme/app" };

  it("counts coverage line hits only for an exact head-SHA revision and excludes stale or unknown reports from risk (CT-042)", async () => {
    const baseSha = "a".repeat(40), headSha = "e".repeat(40);
    // CT-042 fixture: the report declares the BASE revision, not the head, and must not verify head coverage.
    const staleSha = baseSha;
    const source = "export function run() {\n  return 1;\n}\n";
    // The added line must be the first line after the hunk header so the naive hunk parser assigns it line 4.
    const patch = "@@ -1,3 +1,4 @@\n+  const extra = 1;\n export function run() {\n   return 1;\n }";
    const lcov = (revision: string) => text(`TN:\nSF:src/service.ts\nDA:1,1\nDA:4,3\n${revision}`);
    const parsedBase = await parseSourcesInNode([{ path: "src/service.ts", bytes: text(source) }], baseSha);
    const parsedHead = await parseSourcesInNode([{ path: "src/service.ts", bytes: text(source) }], headSha);
    const report = analyzeSnapshots({
      repository, pullRequest: pr(baseSha, headSha),
      changedFiles: [{ filename: "src/service.ts", status: "modified", additions: 1, deletions: 0, changes: 1, patch }],
      base: { sha: baseSha, files: [{ path: "src/service.ts", bytes: text(source), sha256: "0" }], skipped: [], stats },
      head: {
        sha: headSha, skipped: [], stats,
        files: [
          { path: "src/service.ts", bytes: text(source), sha256: "1" },
          { path: "reports/lcov.info", bytes: lcov(`head_sha: ${headSha}`), sha256: "1".repeat(64) },
          { path: "coverage/lcov.info", bytes: lcov(`commit_sha: ${staleSha}`), sha256: "2".repeat(64) },
          { path: "vendor/lcov.info", bytes: text("TN:\nSF:src/service.ts\nDA:4,3\n"), sha256: "3".repeat(64) }
        ]
      },
      parsedBase, parsedHead, generatedAt: "2026-12-06T00:00:00.000Z"
    });
    const byPath = new Map(report.coverageEvidence.map((item) => [item.reportPath, item]));
    expect([...byPath.keys()].sort()).toEqual(["coverage/lcov.info", "reports/lcov.info", "vendor/lcov.info"]);
    const current = byPath.get("reports/lcov.info")!;
    expect(current.revisionStatus).toBe("CURRENT");
    expect(current.revisionSha).toBe(headSha);
    expect(current.hitLines).toBe(1);
    expect(current.changedFiles).toEqual(["src/service.ts"]);
    expect(current.reportSha256).toBe("1".repeat(64));
    expect(current.evidenceIds).toEqual([`ev:coverage:${headSha.slice(0, 12)}:reports/lcov.info`]);
    expect(current.limitation).toBe("Matching report revision; line hits identify changed executable lines only and do not establish assertion quality or test success.");
    const stale = byPath.get("coverage/lcov.info")!;
    expect(stale.revisionStatus).toBe("STALE");
    expect(stale.revisionSha).toBe(staleSha);
    expect(stale.hitLines).toBe(0);
    expect(stale.limitation).toBe("Coverage revision does not match the analyzed head SHA and was excluded from risk evidence.");
    const unknown = byPath.get("vendor/lcov.info")!;
    expect(unknown.revisionStatus).toBe("UNKNOWN");
    expect(unknown.revisionSha).toBeUndefined();
    expect(unknown.hitLines).toBe(0);
    expect(unknown.limitation).toBe("Coverage report does not declare a recognizable repository revision; line hits were not treated as current evidence.");
    expect(report.evidence).toContainEqual(expect.objectContaining({ evidenceId: `ev:coverage:${headSha.slice(0, 12)}:reports/lcov.info`, evidenceKind: "COVERAGE_FILE", snapshotSha: headSha }));
    // Only CURRENT hits reach the deterministic risk heuristic: one changed line x3 points, capped.
    expect(report.risk.factors).toContainEqual({ ruleId: "VERIFIED_CHANGED_LINE_COVERAGE", points: -3 });
  });

  it("omits the verified-coverage risk factor when every coverage report is stale or unknown", async () => {
    const baseSha = "a".repeat(40), headSha = "e".repeat(40);
    const staleSha = baseSha;
    const source = "export function run() {\n  return 1;\n}\n";
    const parsedBase = await parseSourcesInNode([{ path: "src/service.ts", bytes: text(source) }], baseSha);
    const parsedHead = await parseSourcesInNode([{ path: "src/service.ts", bytes: text(source) }], headSha);
    const report = analyzeSnapshots({
      repository, pullRequest: pr(baseSha, headSha),
      changedFiles: [{ filename: "src/service.ts", status: "modified", additions: 1, deletions: 0, changes: 1, patch: "@@ -1 +1,2 @@\n export function run() {\n+  const extra = 1;\n   return 1;\n }" }],
      base: { sha: baseSha, files: [{ path: "src/service.ts", bytes: text(source), sha256: "0" }], skipped: [], stats },
      head: {
        sha: headSha, skipped: [], stats,
        files: [
          { path: "src/service.ts", bytes: text(source), sha256: "1" },
          { path: "coverage/lcov.info", bytes: text(`TN:\nSF:src/service.ts\nDA:4,3\ncommit_sha: ${staleSha}\n`), sha256: "2".repeat(64) }
        ]
      },
      parsedBase, parsedHead, generatedAt: "2026-12-06T00:00:00.000Z"
    });
    expect(report.coverageEvidence).toHaveLength(1);
    expect(report.coverageEvidence[0]?.revisionStatus).toBe("STALE");
    expect(report.coverageEvidence[0]?.hitLines).toBe(0);
    expect(report.risk.factors.some((factor) => factor.ruleId === "VERIFIED_CHANGED_LINE_COVERAGE")).toBe(false);
  });

  it("keeps a report declaring an unrelated third revision out of head evidence (CT-042)", async () => {
    const baseSha = "a".repeat(40), headSha = "e".repeat(40), foreignSha = "f".repeat(40);
    const source = "export function run() {\n  return 1;\n}\n";
    const parsedBase = await parseSourcesInNode([{ path: "src/service.ts", bytes: text(source) }], baseSha);
    const parsedHead = await parseSourcesInNode([{ path: "src/service.ts", bytes: text(source) }], headSha);
    const report = analyzeSnapshots({
      repository, pullRequest: pr(baseSha, headSha),
      changedFiles: [{ filename: "src/service.ts", status: "modified", additions: 1, deletions: 0, changes: 1, patch: "@@ -1,3 +1,4 @@\n+  const extra = 1;\n export function run() {\n   return 1;\n }" }],
      base: { sha: baseSha, files: [{ path: "src/service.ts", bytes: text(source), sha256: "0" }], skipped: [], stats },
      head: {
        sha: headSha, skipped: [], stats,
        files: [
          { path: "src/service.ts", bytes: text(source), sha256: "1" },
          { path: "other/lcov.info", bytes: text(`TN:\nSF:src/service.ts\nDA:4,3\nrevision: ${foreignSha}\n`), sha256: "2".repeat(64) }
        ]
      },
      parsedBase, parsedHead, generatedAt: "2026-12-09T00:00:00.000Z"
    });
    expect(report.coverageEvidence).toHaveLength(1);
    expect(report.coverageEvidence[0]).toMatchObject({ revisionStatus: "STALE", revisionSha: foreignSha, hitLines: 0 });
    expect(report.risk.factors.some((factor) => factor.ruleId === "VERIFIED_CHANGED_LINE_COVERAGE")).toBe(false);
  });

  it("credits a coverage report declared current by config and discloses a missing declared path (FR-017)", async () => {
    const baseSha = "a".repeat(40), headSha = "e".repeat(40);
    const source = "export function run() {\n  return 1;\n}\n";
    const config = "version: 1\ncoverage:\n  currentReports:\n    - coverage/lcov.info\n    - coverage/missing.info\n";
    const parsedBase = await parseSourcesInNode([{ path: "src/service.ts", bytes: text(source) }], baseSha);
    const parsedHead = await parseSourcesInNode([{ path: "src/service.ts", bytes: text(source) }], headSha);
    const report = analyzeSnapshots({
      repository, pullRequest: pr(baseSha, headSha),
      changedFiles: [{ filename: "src/service.ts", status: "modified", additions: 1, deletions: 0, changes: 1, patch: "@@ -1,3 +1,4 @@\n+  const extra = 1;\n export function run() {\n   return 1;\n }" }],
      base: { sha: baseSha, files: [{ path: "src/service.ts", bytes: text(source), sha256: "0" }, { path: ".changetrace.yml", bytes: text(config), sha256: "c" }], skipped: [], stats },
      head: {
        sha: headSha, skipped: [], stats,
        files: [
          { path: "src/service.ts", bytes: text(source), sha256: "1" },
          { path: ".changetrace.yml", bytes: text(config), sha256: "c" },
          { path: "coverage/lcov.info", bytes: text("TN:\nSF:src/service.ts\nDA:1,5\n"), sha256: "2".repeat(64) }
        ]
      },
      parsedBase, parsedHead, generatedAt: "2026-12-09T00:00:00.000Z"
    });
    expect(report.coverageEvidence).toHaveLength(1);
    expect(report.coverageEvidence[0]).toMatchObject({ revisionStatus: "CURRENT", hitLines: 1 });
    expect(report.coverageEvidence[0]?.revisionSha).toBeUndefined();
    expect(report.coverageEvidence[0]?.limitation).toContain("declared current by .changetrace.yml");
    expect(report.diagnostics.warnings.some((warning) => warning.includes("coverage/missing.info") && warning.includes("not found in the head snapshot"))).toBe(true);
    expect(report.risk.factors).toContainEqual({ ruleId: "VERIFIED_CHANGED_LINE_COVERAGE", points: -3 });
  });

  it("ranks recommended tests by direct symbol, service mapping, path convention and lexical order (FR-017)", async () => {
    const baseSha = "a".repeat(40), headSha = "e".repeat(40);
    const files = [
      { path: "src/service.ts", bytes: text("export function run() { return 1; }\n"), sha256: "1" },
      { path: "src/service.test.ts", bytes: text("import { run } from './service';\nrun();\n"), sha256: "2" },
      { path: "src/helper.test.ts", bytes: text("export const helper = 1;\n"), sha256: "3" },
      { path: "test/service.test.ts", bytes: text("export const convention = 1;\n"), sha256: "4" }
    ];
    const parsedBase = await parseSourcesInNode(files, baseSha);
    const parsedHead = await parseSourcesInNode(files, headSha);
    const snapshot = (sha: string) => ({ sha, files, skipped: [], stats: { ...stats, entries: files.length, selectedFiles: files.length } });
    const report = analyzeSnapshots({
      repository, pullRequest: pr(baseSha, headSha),
      changedFiles: [{ filename: "src/service.ts", status: "modified", additions: 1, deletions: 1, changes: 2, patch: "@@ -1 +1 @@\n-export function run() { return 0; }\n+export function run() { return 1; }" }],
      base: snapshot(baseSha), head: snapshot(headSha), parsedBase, parsedHead, generatedAt: "2026-12-09T00:00:00.000Z"
    });
    expect(report.recommendedTests.map((test) => ({ path: test.path, reason: test.reason, rank: test.rank }))).toEqual([
      { path: "src/service.test.ts", reason: "DIRECT_SYMBOL_REFERENCE", rank: 1 },
      { path: "src/helper.test.ts", reason: "SERVICE_MAPPING", rank: 2 },
      { path: "test/service.test.ts", reason: "PATH_CONVENTION", rank: 3 }
    ]);
    expect(report.candidateTests.map((test) => test.path)).toEqual(["src/helper.test.ts", "src/service.test.ts", "test/service.test.ts"]);
    expect(report.testsExecuted).toEqual([]);
  });

  it("discovers changed Java test files without mistaking an ordinary source name ending in lowercase 'it'", async () => {
    const baseSha = "a".repeat(40), headSha = "e".repeat(40);
    const files = [
      { path: "src/main/java/org/example/PetController.java", bytes: text("package org.example; public class PetController {}\n"), sha256: "1" },
      { path: "src/main/java/org/example/Visit.java", bytes: text("package org.example; public class Visit {}\n"), sha256: "2" },
      { path: "src/main/java/org/example/Visit.ts", bytes: text("export class Visit {}\n"), sha256: "4" },
      { path: "src/test/java/org/example/PetControllerTests.java", bytes: text("package org.example; public class PetControllerTests {}\n"), sha256: "3" }
    ];
    const parsedBase = await parseSourcesInNode(files, baseSha);
    const parsedHead = await parseSourcesInNode(files, headSha);
    const snapshot = (sha: string) => ({ sha, files, skipped: [], stats: { ...stats, entries: files.length, selectedFiles: files.length } });
    const report = analyzeSnapshots({
      repository, pullRequest: pr(baseSha, headSha),
      changedFiles: [
        { filename: "src/main/java/org/example/PetController.java", status: "modified", additions: 1, deletions: 1, changes: 2, patch: "@@ -1 +1 @@\n-package org.example; public class PetController {}\n+package org.example; public class PetController { public void handle() {} }\n" },
        { filename: "src/test/java/org/example/PetControllerTests.java", status: "modified", additions: 1, deletions: 1, changes: 2, patch: "@@ -1 +1 @@\n-package org.example; public class PetControllerTests {}\n+package org.example; public class PetControllerTests { @Test void findsOwner() {} }\n" }
      ],
      base: snapshot(baseSha), head: snapshot(headSha), parsedBase, parsedHead, generatedAt: "2026-12-16T00:00:00.000Z"
    });
    expect(report.candidateTests.map((test) => test.path)).toEqual(["src/test/java/org/example/PetControllerTests.java"]);
    expect(report.candidateTests[0]?.confidence).toBe("PROBABLE");
    expect(report.evidence).toContainEqual(expect.objectContaining({ evidenceKind: "CHANGE_METADATA", path: "src/test/java/org/example/PetControllerTests.java" }));
  });

  it("classifies a root-level test.js file as a changed test and resolves its changed-source import", async () => {
    const baseSha = "b".repeat(40), headSha = "f".repeat(40);
    const files = [
      { path: "src/slugify.js", bytes: text("export function slugify(value) { return value; }\n"), sha256: "1" },
      { path: "test.js", bytes: text("import { slugify } from './src/slugify.js'; slugify('value');\n"), sha256: "2" }
    ];
    const parsedBase = await parseSourcesInNode(files, baseSha);
    const parsedHead = await parseSourcesInNode(files, headSha);
    const snapshot = (sha: string) => ({ sha, files, skipped: [], stats: { ...stats, entries: files.length, selectedFiles: files.length } });
    const report = analyzeSnapshots({
      repository, pullRequest: pr(baseSha, headSha),
      changedFiles: [
        { filename: "src/slugify.js", status: "modified", additions: 1, deletions: 1, changes: 2, patch: "@@ -1 +1 @@\n-export function slugify(value) { return value; }\n+export function slugify(value) { return value.trim(); }\n" },
        { filename: "test.js", status: "modified", additions: 1, deletions: 1, changes: 2, patch: "@@ -1 +1 @@\n-import { slugify } from './src/slugify.js'; slugify('value');\n+import { slugify } from './src/slugify.js'; slugify(' value ');\n" }
      ],
      base: snapshot(baseSha), head: snapshot(headSha), parsedBase, parsedHead, generatedAt: "2026-12-16T00:00:00.000Z"
    });
    expect(report.changes.find((change) => change.newPath === "test.js")?.category).toBe("TEST");
    expect(report.candidateTests.map((test) => test.path)).toEqual(["test.js"]);
    expect(report.candidateTests[0]?.association).toContain("Direct static import");
  });

  it("emits explicit UNKNOWN unresolved-import edges with evidence instead of fabricating a relationship", async () => {
    const baseSha = "c".repeat(40), headSha = "d".repeat(40);
    const files = [
      { path: "src/app.ts", bytes: text("import { Widget } from './widget';\nexport const value = Widget;\n"), sha256: "1" },
      { path: "src/widget.ts", bytes: text("export const Widget = 1;\n"), sha256: "2" },
      { path: "src/widget.tsx", bytes: text("export const Widget = () => <div/>;\n"), sha256: "3" }
    ];
    const parsedBase = await parseSourcesInNode(files, baseSha);
    const parsedHead = await parseSourcesInNode(files, headSha);
    const snapshot = (sha: string) => ({ sha, files, skipped: [], stats: { ...stats, entries: files.length, selectedFiles: files.length } });
    const report = analyzeSnapshots({
      repository, pullRequest: pr(baseSha, headSha),
      changedFiles: [{ filename: "src/widget.ts", status: "modified", additions: 1, deletions: 1, changes: 2, patch: "@@ -1 +1 @@\n-export const Widget = 1;\n+export const Widget = 2;" }],
      base: snapshot(baseSha), head: snapshot(headSha), parsedBase, parsedHead, generatedAt: "2026-12-06T00:00:00.000Z"
    });
    const unresolved = report.graph.edges.filter((item) => item.type === "UNRESOLVED");
    expect(unresolved).toHaveLength(1);
    expect(unresolved[0]).toMatchObject({ from: "FILE:src/app.ts", confidence: "UNKNOWN", detector: "bounded-static-resolution", ruleVersion: "1.0" });
    expect(unresolved[0]!.to.startsWith("UNRESOLVED:")).toBe(true);
    expect(unresolved[0]!.evidence.map((item) => item.snapshotSha)).toEqual([baseSha, headSha]);
    expect(unresolved[0]!.evidence[0]).toMatchObject({ evidenceKind: "AST_IMPORT", path: "src/app.ts" });
    expect([baseSha, headSha]).toContain(unresolved[0]!.evidence[0]!.snapshotSha);
    expect(unresolved[0]!.limitations?.[0]).toContain("in-snapshot targets matched");
    // The ambiguous './widget' import must not become a fabricated IMPORTS edge.
    expect(report.graph.edges.filter((item) => item.type === "IMPORTS" && item.from === "FILE:src/app.ts")).toHaveLength(0);
    // Impact paths must never route through an unresolved node.
    expect(report.graph.impactPaths.some((item) => item.impactedNodeId.startsWith("UNRESOLVED:") || item.seedNodeId.startsWith("UNRESOLVED:"))).toBe(false);
    expect(report.evidence).toContainEqual(expect.objectContaining({ evidenceId: expect.stringContaining(":unresolved"), evidenceKind: "AST_IMPORT" }));
  });
});

describe("rename, binary, migration and file-cap classification", () => {
  const text = (value: string) => new TextEncoder().encode(value);
  const stats = { compressedBytes: 1, entries: 1, expandedBytes: 1, selectedBytes: 1, selectedFiles: 1 };
  const pr = (baseSha: string, headSha: string) => ({ number: 21, title: "Reorganize files", state: "open" as const, draft: false, merged: false, htmlUrl: "https://github.com/acme/app/pull/21", baseSha, headSha, baseRef: "main", headRef: "feature", baseRepository: "acme/app", headRepository: "acme/app", isFork: false, updatedAt: "2026-12-07T00:00:00Z" });
  const repository = { host: "github.com" as const, owner: "acme", name: "app", canonicalUrl: "https://github.com/acme/app" };

  it("confirms an exact-content rename and downgrades an altered move to Possible (CT-019)", () => {
    const baseSha = "a".repeat(40), headSha = "b".repeat(40);
    const shared = "export const widget = 1;";
    const baseFiles = [
      { path: "src/Widget.ts", bytes: text(shared), sha256: "exact" },
      { path: "src/legacy/mover.ts", bytes: text("export const mover = 1;"), sha256: "before" }
    ];
    const headFiles = [
      { path: "src/widget.ts", bytes: text(shared), sha256: "exact" },
      { path: "src/mover.ts", bytes: text("export const mover = 2;"), sha256: "after" }
    ];
    const report = analyzeSnapshots({
      repository, pullRequest: pr(baseSha, headSha),
      changedFiles: [
        { filename: "src/widget.ts", status: "renamed", previous_filename: "src/Widget.ts", additions: 0, deletions: 0, changes: 0 },
        { filename: "src/mover.ts", status: "renamed", previous_filename: "src/legacy/mover.ts", additions: 1, deletions: 1, changes: 2 }
      ],
      base: { sha: baseSha, files: baseFiles, skipped: [], stats },
      head: { sha: headSha, files: headFiles, skipped: [], stats },
      generatedAt: "2026-12-07T00:00:00.000Z"
    });
    expect(report.summary.changedFiles).toBe(2);
    expect(report.changes.some((change) => change.status === "DELETED")).toBe(false);
    expect(report.changes.some((change) => change.status === "ADDED")).toBe(false);
    const exact = report.changes.find((change) => change.newPath === "src/widget.ts");
    expect(exact).toMatchObject({ status: "RENAMED", oldPath: "src/Widget.ts", newPath: "src/widget.ts", confidence: "CONFIRMED" });
    const altered = report.changes.find((change) => change.newPath === "src/mover.ts");
    expect(altered).toMatchObject({ status: "MOVED", oldPath: "src/legacy/mover.ts", newPath: "src/mover.ts", confidence: "POSSIBLE" });
  });

  it("classifies added and deleted files together in one snapshot pair (CT-018)", () => {
    const baseSha = "3".repeat(40), headSha = "4".repeat(40);
    const report = analyzeSnapshots({
      repository, pullRequest: pr(baseSha, headSha),
      changedFiles: [
        { filename: "src/new.ts", status: "added", additions: 3, deletions: 0, changes: 3 },
        { filename: "src/old.ts", status: "removed", additions: 0, deletions: 2, changes: 2 },
        { filename: "src/core.ts", status: "modified", additions: 1, deletions: 1, changes: 2 }
      ],
      base: { sha: baseSha, files: [
        { path: "src/old.ts", bytes: text("export const old = 1;"), sha256: "o1" },
        { path: "src/core.ts", bytes: text("export const core = 1;"), sha256: "c1" }
      ], skipped: [], stats },
      head: { sha: headSha, files: [
        { path: "src/new.ts", bytes: text("export const added = true;"), sha256: "n1" },
        { path: "src/core.ts", bytes: text("export const core = 2;"), sha256: "c2" }
      ], skipped: [], stats },
      generatedAt: "2026-12-07T00:00:00.000Z"
    });
    expect(report.summary.changedFiles).toBe(3);
    expect(report.changes.find((change) => change.newPath === "src/new.ts")).toMatchObject({ status: "ADDED", additions: 3, deletions: 0 });
    expect(report.changes.find((change) => change.oldPath === "src/old.ts")).toMatchObject({ status: "DELETED", oldPath: "src/old.ts", deletions: 2 });
    expect(report.changes.find((change) => change.newPath === "src/core.ts")).toMatchObject({ status: "MODIFIED" });
    expect(report.changes.filter((change) => change.status === "ADDED")).toHaveLength(1);
    expect(report.changes.filter((change) => change.status === "DELETED")).toHaveLength(1);
  });

  it("handles unknown and incomplete GitHub file statuses without inferring missing-content deletion", async () => {
    const baseSha = "5".repeat(40), headSha = "6".repeat(40);
    const same = text("export const same = 1;");
    const changed = (filename: string, status: string) => ({ filename, status, additions: 0, deletions: 0, changes: 0 });
    const parsedBase = await parseSourcesInNode([
      { path: "src/removed.ts", bytes: same },
      { path: "src/unknown-existing.ts", bytes: same },
      { path: "src/unknown-deleted.ts", bytes: same }
    ], baseSha);
    const parsedHead = await parseSourcesInNode([
      { path: "src/renamed.ts", bytes: same },
      { path: "src/unknown-existing.ts", bytes: same },
      { path: "src/unknown-added.ts", bytes: same }
    ], headSha);
    const report = analyzeSnapshots({
      repository, pullRequest: pr(baseSha, headSha), sourceKind: "github",
      changedFiles: [
        changed("src/renamed.ts", "renamed"),
        changed("src/removed.ts", "removed"),
        changed("src/unknown-existing.ts", "copied"),
        changed("src/unknown-added.ts", "copied"),
        changed("src/unknown-deleted.ts", "copied")
      ],
      base: { sha: baseSha, files: [
        { path: "src/removed.ts", bytes: same, sha256: "removed-base" },
        { path: "src/unknown-existing.ts", bytes: same, sha256: "same-base" },
        { path: "src/unknown-deleted.ts", bytes: same, sha256: "deleted-base" }
      ], skipped: [], stats },
      head: { sha: headSha, files: [
        { path: "src/renamed.ts", bytes: same, sha256: "renamed-head" },
        { path: "src/unknown-existing.ts", bytes: same, sha256: "same-head" },
        { path: "src/unknown-added.ts", bytes: same, sha256: "added-head" }
      ], skipped: [{ path: "src/removed.ts", reason: "source_file_too_large" }], stats },
      parsedBase, parsedHead,
      generatedAt: "2026-12-07T00:00:00.000Z"
    });
    expect(report.changes.find((change) => change.newPath === "src/renamed.ts")).toMatchObject({ status: "RENAMED", confidence: "POSSIBLE" });
    const unavailable = report.changes.find((change) => change.newPath === "src/removed.ts");
    expect(unavailable?.status).toBe("MODIFIED");
    expect(unavailable?.limitations.join(" ")).toContain("symbol mapping is withheld instead of assuming removal");
    expect(report.changes.find((change) => change.newPath === "src/unknown-existing.ts")?.status).toBe("MODIFIED");
    expect(report.changes.find((change) => change.newPath === "src/unknown-added.ts")?.status).toBe("ADDED");
    expect(report.changes.find((change) => change.oldPath === "src/unknown-deleted.ts")?.status).toBe("DELETED");
  });

  it("maps parsed add/delete snapshots and discloses changed files missing from both snapshots", async () => {
    const baseSha = "7".repeat(40), headSha = "8".repeat(40);
    const removedText = "export const removed = true;", addedText = "export const added = true;";
    const parsedBase = await parseSourcesInNode([{ path: "src/removed.ts", bytes: text(removedText) }], baseSha);
    const parsedHead = await parseSourcesInNode([{ path: "src/added.ts", bytes: text(addedText) }], headSha);
    const specPath = "openapi.yaml";
    const changed = (filename: string, status: string) => ({ filename, status, additions: 0, deletions: 0, changes: 0 });
    const report = analyzeSnapshots({
      repository, pullRequest: pr(baseSha, headSha), sourceKind: "github",
      changedFiles: [
        changed("src/added.ts", "added"),
        changed("src/removed.ts", "removed"),
        changed("db/migration/V99__missing.sql", "modified"),
        changed(specPath, "added")
      ],
      base: { sha: baseSha, files: [{ path: "src/removed.ts", bytes: text(removedText), sha256: "removed" }], skipped: [], stats },
      head: { sha: headSha, files: [
        { path: "src/added.ts", bytes: text(addedText), sha256: "added" },
        { path: specPath, bytes: text("openapi: 3.1.0\ninfo: {}\npaths: {}\n"), sha256: "spec" }
      ], skipped: [], stats },
      parsedBase, parsedHead,
      generatedAt: "2026-12-07T00:00:00.000Z"
    });
    expect(report.changes.find((change) => change.newPath === "src/added.ts")?.symbolChanges.map((item) => item.kind)).toContain("SYMBOL_ADDED");
    expect(report.changes.find((change) => change.oldPath === "src/removed.ts")?.symbolChanges.map((item) => item.kind)).toContain("SYMBOL_REMOVED");
    expect(report.changes.find((change) => change.newPath === "db/migration/V99__missing.sql")?.category).toBe("MIGRATION");
    expect(report.contracts).toEqual([]);
  });

  it("surfaces binary and unsupported-language change counts (CT-020)", () => {
    const baseSha = "c".repeat(40), headSha = "d".repeat(40);
    const pngMagic = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
    const baseFiles = [
      { path: "assets/logo.png", bytes: new Uint8Array(pngMagic), sha256: "p1" },
      { path: "scripts/tool.py", bytes: text("print('v1')"), sha256: "y1" }
    ];
    const headFiles = [
      { path: "assets/logo.png", bytes: new Uint8Array([...pngMagic, 1]), sha256: "p2" },
      { path: "scripts/tool.py", bytes: text("print('v2')"), sha256: "y2" }
    ];
    const report = analyzeSnapshots({
      repository, pullRequest: pr(baseSha, headSha),
      changedFiles: [
        { filename: "assets/logo.png", status: "modified", additions: 0, deletions: 0, changes: 0 },
        { filename: "scripts/tool.py", status: "modified", additions: 1, deletions: 1, changes: 2 }
      ],
      base: { sha: baseSha, files: baseFiles, skipped: [], stats },
      head: { sha: headSha, files: headFiles, skipped: [], stats },
      generatedAt: "2026-12-07T00:00:00.000Z"
    });
    expect(report.changes.find((change) => change.newPath === "assets/logo.png")?.category).toBe("BINARY");
    expect(report.changes.find((change) => change.newPath === "scripts/tool.py")?.category).toBe("OTHER");
    expect(report.diagnostics.counters.binaryFiles).toBe(1);
    expect(report.completeness.unsupportedFiles).toBe(2);
  });

  it("classifies a Flyway migration and recommends schema review without a semantic claim (CT-061)", () => {
    const baseSha = "e".repeat(40), headSha = "f".repeat(40);
    const path = "db/migration/V14__remove_legacy_column.sql";
    const report = analyzeSnapshots({
      repository, pullRequest: pr(baseSha, headSha),
      changedFiles: [{ filename: path, status: "added", additions: 1, deletions: 0, changes: 1 }],
      base: { sha: baseSha, files: [], skipped: [], stats },
      head: { sha: headSha, files: [{ path, bytes: text("ALTER TABLE orders DROP COLUMN legacy_ref;"), sha256: "m1" }], skipped: [], stats },
      generatedAt: "2026-12-07T00:00:00.000Z"
    });
    const change = report.changes.find((item) => item.newPath === path);
    expect(change).toMatchObject({ status: "ADDED", category: "MIGRATION" });
    expect(change?.limitations).toContain("Database migration semantics are deferred; manual compatibility review is required.");
    const finding = report.findings.find((item) => item.ruleId === "DATABASE_MIGRATION_CHANGED");
    expect(finding).toBeDefined();
    expect(finding).toMatchObject({ severity: "HIGH", confidence: "CONFIRMED", scoreContribution: 20 });
    expect(change?.limitations.join(" ")).toContain("DESTRUCTIVE (DROP_OR_TRUNCATE)");
    expect(finding!.recommendedActions.join(" ")).toContain("schema migration");
    expect(finding!.recommendedActions.join(" ")).toContain("no semantic compatibility claim");
    expect(finding!.limitations.join(" ")).toContain("semantics are deferred");
    expect(report.risk.factors).toContainEqual({ ruleId: "DESTRUCTIVE_MIGRATION", points: 20 });
  });

  it("keeps an uncertain migration at PROBABLE confidence with the +8 factor", () => {
    const baseSha = "e".repeat(40), headSha = "f".repeat(40);
    const path = "db/migration/V15__tighten_total.sql";
    const report = analyzeSnapshots({
      repository, pullRequest: pr(baseSha, headSha),
      changedFiles: [{ filename: path, status: "added", additions: 1, deletions: 0, changes: 1 }],
      base: { sha: baseSha, files: [{ path: "src/app.ts", bytes: text("export const app = 1;"), sha256: "b1" }], skipped: [], stats },
      head: { sha: headSha, files: [{ path: "src/app.ts", bytes: text("export const app = 1;"), sha256: "h1" }, { path, bytes: text("ALTER TABLE orders ALTER COLUMN total SET NOT NULL;"), sha256: "m1" }], skipped: [], stats },
      generatedAt: "2026-12-07T00:00:00.000Z"
    });
    const finding = report.findings.find((item) => item.ruleId === "DATABASE_MIGRATION_CHANGED");
    expect(finding).toMatchObject({ severity: "MEDIUM", confidence: "PROBABLE", scoreContribution: 8 });
    expect(finding!.confidence).not.toBe("CONFIRMED");
    expect(report.risk.factors).toContainEqual({ ruleId: "UNCERTAIN_MIGRATION", points: 8 });
    expect(report.risk.factors.some((factor) => factor.ruleId === "DESTRUCTIVE_MIGRATION")).toBe(false);
  });

  it("discloses an AsyncAPI event-contract change as unanalyzed without inventing compatibility (CT-062)", () => {
    const baseSha = "a".repeat(40), headSha = "b".repeat(40);
    const path = "contracts/asyncapi.yaml";
    const report = analyzeSnapshots({
      repository, pullRequest: pr(baseSha, headSha),
      changedFiles: [{ filename: path, status: "modified", additions: 2, deletions: 1, changes: 3 }],
      base: { sha: baseSha, files: [{ path, bytes: text("asyncapi: 3.0.0\nchannels:\n  orders: {}\n"), sha256: "a1" }], skipped: [], stats },
      head: { sha: headSha, files: [{ path, bytes: text("asyncapi: 3.0.0\nchannels:\n  orders: {}\n  payments: {}\n"), sha256: "b1" }], skipped: [], stats },
      generatedAt: "2026-12-10T00:00:00.000Z"
    });
    const change = report.changes.find((item) => item.newPath === path);
    expect(change).toMatchObject({ status: "MODIFIED", category: "CONTRACT" });
    expect(change?.limitations.join(" ")).toContain("AsyncAPI event contracts are not analyzed in this engine version");
    const finding = report.findings.find((item) => item.ruleId === "ASYNCAPI_NOT_ANALYZED");
    expect(finding).toMatchObject({ severity: "UNKNOWN", confidence: "UNKNOWN", scoreContribution: 0 });
    expect(finding!.explanation).toContain("No compatibility result is claimed");
    expect(report.contracts).toEqual([]);
    expect(report.completeness.status).toBe("INSUFFICIENT");
    expect(report.completeness.unsupportedFiles).toBe(1);
  });

  it("marks completeness PARTIAL with a displayed limit reason when the changed-file list was truncated (CT-010)", () => {
    const baseSha = "1".repeat(40), headSha = "2".repeat(40);
    const report = analyzeSnapshots({
      repository, pullRequest: pr(baseSha, headSha),
      changedFiles: [{ filename: "README.md", status: "modified", additions: 1, deletions: 1, changes: 2 }],
      base: { sha: baseSha, files: [{ path: "README.md", bytes: text("v1"), sha256: "1" }], skipped: [], stats },
      head: { sha: headSha, files: [{ path: "README.md", bytes: text("v2"), sha256: "2" }], skipped: [], stats },
      fileListIncomplete: true,
      generatedAt: "2026-12-07T00:00:00.000Z"
    });
    expect(report.completeness.status).toBe("PARTIAL");
    expect(report.completeness.truncations).toContainEqual(expect.stringContaining("FILE_LIST_CAP"));
  });
});

describe("derived completeness and disclosed limits", () => {
  const baseSha = "c".repeat(40), headSha = "d".repeat(40), text = (value: string) => new TextEncoder().encode(value);
  const repository = { host: "github.com" as const, owner: "acme", name: "app", canonicalUrl: "https://github.com/acme/app" };
  const pullRequest = { number: 31, title: "Resolve impact", state: "open" as const, draft: false, merged: false, htmlUrl: "https://github.com/acme/app/pull/31", baseSha, headSha, baseRef: "main", headRef: "feature", baseRepository: "acme/app", headRepository: "acme/app", isFork: false, updatedAt: "2026-12-10T00:00:00Z" };
  const stats = { compressedBytes: 1, entries: 2, expandedBytes: 1, selectedBytes: 1, selectedFiles: 2 };

  it("reports COMPLETE and a real service count when changed sources and their dependents are fully indexed", async () => {
    const base = { "src/core.ts": "export function core() { return 1; }", "src/client.ts": "import { core } from './core'; export const value = core();" };
    const head = { "src/core.ts": "export function core() { return 2; }", "src/client.ts": base["src/client.ts"] };
    const parsedBase = await parseSourcesInNode(Object.entries(base).map(([path, value]) => ({ path, bytes: text(value) })), baseSha);
    const parsedHead = await parseSourcesInNode(Object.entries(head).map(([path, value]) => ({ path, bytes: text(value) })), headSha);
    const report = analyzeSnapshots({
      repository, pullRequest,
      changedFiles: [{ filename: "src/core.ts", status: "modified", additions: 1, deletions: 1, changes: 2 }],
      base: { sha: baseSha, files: Object.entries(base).map(([path, value], index) => ({ path, bytes: text(value), sha256: `b${index}` })), skipped: [], stats },
      head: { sha: headSha, files: Object.entries(head).map(([path, value], index) => ({ path, bytes: text(value), sha256: `h${index}` })), skipped: [], stats },
      parsedBase, parsedHead, generatedAt: "2026-12-10T00:00:00.000Z"
    });
    expect(report.completeness.status).toBe("COMPLETE");
    expect(report.completeness.truncations).toEqual([]);
    expect(report.summary.impactedServices).toBe(1);
    expect(report.summary.impactedNodes).toBeGreaterThan(0);
  });

  it("degrades to PARTIAL and counts a skipped path once when the parse budget omitted files", async () => {
    const value = "export const value = 1;", use = 'import { value } from "./value"; export const result = value;';
    const parsedBase = await parseSourcesInNode([{ path: "src/value.ts", bytes: text(value) }, { path: "src/use.ts", bytes: text(use) }], baseSha);
    const parsedHead = await parseSourcesInNode([{ path: "src/value.ts", bytes: text(value) }, { path: "src/use.ts", bytes: text(use) }], headSha);
    const skipped = [{ path: "src/generated.ts", reason: "source_file_too_large" }];
    const report = analyzeSnapshots({
      repository, pullRequest,
      changedFiles: [{ filename: "src/value.ts", status: "modified", additions: 1, deletions: 0, changes: 1 }],
      base: { sha: baseSha, files: [{ path: "src/value.ts", bytes: text(value), sha256: "b" }, { path: "src/use.ts", bytes: text(use), sha256: "bu" }], skipped, stats },
      head: { sha: headSha, files: [{ path: "src/value.ts", bytes: text(value), sha256: "h" }, { path: "src/use.ts", bytes: text(use), sha256: "hu" }], skipped, stats },
      parsedBase, parsedHead, parseSkipped: 2, generatedAt: "2026-12-10T00:00:00.000Z"
    });
    expect(report.completeness.status).toBe("PARTIAL");
    expect(report.completeness.truncations).toContainEqual(expect.stringContaining("PARSE_CAP"));
    expect(report.completeness.ignoredFiles).toBe(1);
  });

  it("counts impacted services from boundary contain nodes instead of a per-path guess", async () => {
    const base = { "src/api/a.ts": "export const a = 1;", "src/worker/w.ts": "export const w = 2;" };
    const parsed = await parseSourcesInNode(Object.entries(base).map(([path, value]) => ({ path, bytes: text(value) })), headSha);
    const config = "version: 1\nservices:\n  api:\n    roots: [src/api]\n  worker:\n    roots: [src/worker]\n";
    const report = analyzeSnapshots({
      repository, pullRequest,
      changedFiles: [{ filename: "src/api/a.ts", status: "modified", additions: 1, deletions: 1, changes: 2 }, { filename: "src/worker/w.ts", status: "modified", additions: 1, deletions: 1, changes: 2 }],
      base: { sha: baseSha, files: Object.entries(base).map(([path, value], index) => ({ path, bytes: text(value), sha256: `b${index}` })), skipped: [], stats },
      head: { sha: headSha, files: Object.entries(base).map(([path, value], index) => ({ path, bytes: text(value), sha256: `h${index}` })), skipped: [], stats },
      parsedBase: parsed, parsedHead: parsed,
      configOverride: { text: config, source: "--config" },
      generatedAt: "2026-12-10T00:00:00.000Z"
    });
    expect(report.summary.impactedServices).toBe(2);
    const noServices = analyzeSnapshots({
      repository, pullRequest, changedFiles: [],
      base: { sha: baseSha, files: [], skipped: [], stats },
      head: { sha: headSha, files: [], skipped: [], stats },
      generatedAt: "2026-12-10T00:00:00.000Z"
    });
    expect(noServices.summary.impactedServices).toBe(0);
  });

  it("keeps supplied phase durations alongside the measured analysis duration", () => {
    const report = analyzeSnapshots({
      repository, pullRequest, changedFiles: [],
      base: { sha: baseSha, files: [], skipped: [], stats },
      head: { sha: headSha, files: [], skipped: [], stats },
      durationsMs: { download: 12, parse_base: 3, parse_head: 4, graph: 5, serialize: 1 },
      generatedAt: "2026-12-10T00:00:00.000Z"
    });
    expect(report.diagnostics.durationsMs).toMatchObject({ download: 12, parse_base: 3, parse_head: 4, graph: 5, serialize: 1 });
    expect(report.diagnostics.durationsMs.analysis).toBeGreaterThanOrEqual(0);
  });

  it("echoes a provided correlation ID and generates a stable one otherwise", () => {
    const input = {
      repository, pullRequest, changedFiles: [],
      base: { sha: baseSha, files: [], skipped: [], stats },
      head: { sha: headSha, files: [], skipped: [], stats },
      generatedAt: "2026-12-10T00:00:00.000Z"
    };
    expect(analyzeSnapshots({ ...input, correlationId: "run-123" }).diagnostics.correlationId).toBe("run-123");
    const first = analyzeSnapshots(input).diagnostics.correlationId;
    expect(first).toMatch(/^[0-9a-f-]{36}$/i);
    expect(analyzeSnapshots(input).diagnostics.correlationId).not.toBe(first);
  });

  it("normalises generatedAt, durations and correlation ID for semantic comparison (NFR-006)", () => {
    const input = {
      repository, pullRequest, changedFiles: [],
      base: { sha: baseSha, files: [], skipped: [], stats },
      head: { sha: headSha, files: [], skipped: [], stats }
    };
    const first = analyzeSnapshots({ ...input, generatedAt: "2026-12-10T00:00:00.000Z", correlationId: "first", durationsMs: { parse_head: 12 } });
    const second = analyzeSnapshots({ ...input, generatedAt: "2026-12-11T01:02:03.000Z", correlationId: "second", durationsMs: { parse_head: 99 } });
    expect(first).not.toEqual(second);
    expect(normalizeReportForComparison(first)).toEqual(normalizeReportForComparison(second));
    expect(normalizeReportForComparison(first).generatedAt).toBe("1970-01-01T00:00:00.000Z");
    expect(normalizeReportForComparison(first).diagnostics.durationsMs).toEqual({});
  });

  it("fingerprints the effective configuration deterministically", () => {
    const analyzeWith = (config: string | undefined, override?: string) => analyzeSnapshots({
      repository, pullRequest, changedFiles: [],
      base: { sha: baseSha, files: config ? [{ path: ".changetrace.yml", bytes: text(config), sha256: "b" }] : [], skipped: [], stats },
      head: { sha: headSha, files: config ? [{ path: ".changetrace.yml", bytes: text(config), sha256: "h" }] : [], skipped: [], stats },
      generatedAt: "2026-12-10T00:00:00.000Z",
      ...(override ? { configOverride: { text: override, source: "test config" } } : {})
    }).diagnostics.configFingerprint;
    const first = analyzeWith("version: 1\nanalysis:\n  maxDepth: 3\n");
    const reordered = analyzeWith("analysis:\n  maxDepth: 3\nversion: 1\n");
    const different = analyzeWith("version: 1\nanalysis:\n  maxDepth: 4\n");
    expect(first).toMatch(/^[0-9a-f]{64}$/);
    expect(first).toBe(reordered);
    expect(first).not.toBe(different);
    const absent = analyzeWith(undefined);
    expect(absent).toMatch(/^[0-9a-f]{64}$/);
    expect(absent).not.toBe(first);
    expect(analyzeWith("version: 1\n", "version: 1\nanalysis:\n  maxDepth: 3\n")).toBe(first);
  });

  it("discloses validated configuration fields that this engine does not apply", () => {
    const config = "version: 1\nignore:\n  paths: [dist]\nanalysis:\n  maxFiles: 100\nprovider:\n  model: example\n";
    const report = analyzeSnapshots({
      repository, pullRequest,
      changedFiles: [],
      base: { sha: baseSha, files: [{ path: ".changetrace.yml", bytes: text(config), sha256: "b" }], skipped: [], stats },
      head: { sha: headSha, files: [{ path: ".changetrace.yml", bytes: text(config), sha256: "h" }], skipped: [], stats },
      generatedAt: "2026-12-10T00:00:00.000Z"
    });
    expect(report.diagnostics.warnings).toContain(".changetrace.yml: ignore.paths is not applied by this engine version; use the runtime ignore option or an ignore file, or remove the field.");
    expect(report.diagnostics.warnings).toContain(".changetrace.yml: analysis.maxFiles is not applied by this engine version; use the runtime file limit.");
    expect(report.diagnostics.warnings).toContain(".changetrace.yml: provider is declarative metadata only and is not executed or applied by this engine version.");
  });
});

describe("three-runtime parity fixture", () => {
  it("records a stable canonical parity hash shared by browser, CLI and Action serializers", async () => {
    const parsedBase = await parseSourcesInNode(PARITY_FIXTURE.base.map(({ path, text }) => ({ path, bytes: new TextEncoder().encode(text) })), PARITY_FIXTURE.pullRequest.baseSha);
    const parsedHead = await parseSourcesInNode(PARITY_FIXTURE.head.map(({ path, text }) => ({ path, bytes: new TextEncoder().encode(text) })), PARITY_FIXTURE.pullRequest.headSha);
    const canonical = canonicalParityReport(analyzeSnapshots(createParityInput(parsedBase, parsedHead)));
    const hash = createHash("sha256").update(JSON.stringify(canonical)).digest("hex");
    expect(hash).toBe("18f447044ae8cb92a520058239bff51a5eae0850c089827fbe575fe79fb24b03");
  });
});

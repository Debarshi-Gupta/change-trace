import { describe, expect, it } from "vitest";
import type { GraphEdge } from "@changetrace/contracts";
import { analyzeSnapshots, calculateRisk, compareOpenApi, traceReverseImpact } from "./index";

const edge = (id: string, from: string, to: string, confidence: GraphEdge["confidence"] = "CONFIRMED"): GraphEdge => ({ id, from, to, type: "DEPENDS_ON", confidence, detector: "test", ruleVersion: "1", evidence: [] });
describe("reverse impact", () => {
  it("follows consumer-to-provider edges backwards from a changed provider", () => {
    const paths = traceReverseImpact(["orders"], [edge("a", "billing", "orders"), edge("b", "web", "billing")]);
    expect(paths.map((path) => [path.impactedNodeId, path.depth])).toEqual([["billing", 1], ["web", 2]]);
  });
  it("terminates on cycles and filters possible edges by default", () => {
    const paths = traceReverseImpact(["a"], [edge("ab", "b", "a"), edge("ba", "a", "b"), edge("ca", "c", "a", "POSSIBLE")]);
    expect(paths.map((path) => path.impactedNodeId)).toEqual(["b"]);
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
});

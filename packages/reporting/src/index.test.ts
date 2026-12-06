import { describe, expect, it } from "vitest";
import { renderMarkdown, serializeReport } from "./index";
import { AnalysisReportSchema, type AnalysisReport } from "@changetrace/contracts";

const report: AnalysisReport = {
  schemaVersion: "1.0", reportId: "test", generatedAt: "2026-12-05T00:00:00.000Z", engine: { version: "0.1.0", parserVersions: {}, ruleSetVersion: "1" },
  repository: { host: "github.com", owner: "acme", name: "repo", url: "https://github.com/acme/repo", visibility: "public" }, pullRequest: { number: 1, title: "<unsafe>", url: "https://github.com/acme/repo/pull/1", state: "open", draft: false, merged: false, baseSha: "a".repeat(40), headSha: "b".repeat(40), baseRef: "main", headRef: "feature" },
  completeness: { status: "PARTIAL", supportedLanguages: [], unsupportedFiles: 0, ignoredFiles: 0, parserErrors: 0, truncations: [], limitations: [] }, summary: { changedFiles: 0, changedSymbols: 0, impactedServices: 0, impactedNodes: 0, contractsChanged: 0, candidateTests: 0, findingsBySeverity: {} }, changes: [], evidence: [], graph: { nodes: [], edges: [], impactPaths: [] }, contracts: [], candidateTests: [], coverageEvidence: [], verificationGaps: [], findings: [], risk: { index: 0, recommendation: "INSUFFICIENT_EVIDENCE", factors: [], caveat: "Heuristic." }, diagnostics: { durationsMs: {}, counters: {}, warnings: [] }
};
describe("reporting", () => {
  it("validates and serializes versioned JSON deterministically", () => { expect(serializeReport(report)).toBe(serializeReport(report)); expect(JSON.parse(serializeReport(report)).schemaVersion).toBe("1.0"); });
  it("accepts cached v1 reports that predate consumer-confidence metadata", () => {
    const legacy = { ...report, contracts: [{ id: "old", ruleId: "OPENAPI-OLD", severity: "MEDIUM", confidence: "PROBABLE", evidenceIds: [], consumerNodeIds: [], limitations: [] }] };
    expect(AnalysisReportSchema.parse(legacy).contracts[0]?.consumerConfidence).toBe("UNKNOWN");
  });
  it("escapes untrusted title markup in Markdown", () => { expect(renderMarkdown(report)).toContain("&lt;unsafe&gt;"); expect(renderMarkdown(report)).not.toContain("<unsafe>"); });
  it("includes contracts, path, tests, gaps, risk and evidence metadata without source excerpts", () => {
    const reportEvidence = { evidenceId: "ev-call", snapshotSha: "b".repeat(40), path: "src/OrderClient.ts", startLine: 8, startColumn: 3, evidenceKind: "AST_CALL" as const };
    const rich: AnalysisReport = {
      ...report,
      evidence: [reportEvidence],
      graph: {
        nodes: [{ id: "FUNCTION:src/OrderClient.ts#loadOrder", type: "FUNCTION", label: "loadOrder", path: "src/OrderClient.ts" }, { id: "FILE:src/OrderClient.ts", type: "FILE", label: "OrderClient.ts", path: "src/OrderClient.ts" }],
        edges: [{ id: "edge-call", from: "FUNCTION:src/OrderClient.ts#loadOrder", to: "FILE:src/OrderClient.ts", type: "CALLS", confidence: "CONFIRMED", detector: "tree-sitter", ruleVersion: "1", evidence: [reportEvidence] }],
        impactPaths: [{ id: "path-1", seedNodeId: "API:GET /orders", impactedNodeId: "FUNCTION:src/OrderClient.ts#loadOrder", edgeIds: ["edge-call"], depth: 1, confidence: "CONFIRMED" }]
      },
      contracts: [{ id: "contract-1", ruleId: "OPENAPI-OPERATION-REMOVED", severity: "HIGH", confidence: "CONFIRMED", operation: "GET /orders", schema: "response status 200", evidenceIds: ["ev-call"], consumerNodeIds: ["FUNCTION:src/OrderClient.ts#loadOrder"], consumerConfidence: "CONFIRMED", limitations: ["Bounded static analysis"] }],
      candidateTests: [{ id: "test-1", path: "src/OrderClient.test.ts", framework: "Vitest", association: "Direct import", confidence: "CONFIRMED", evidenceIds: ["ev-call"] }],
      verificationGaps: [{ id: "gap-1", nodeId: "FILE:src/OrderClient.ts", message: "No matching test found in the indexed scope.", evidenceIds: [] }],
      risk: { index: 25, recommendation: "CAUTION", factors: [{ ruleId: "OPENAPI_CONFIRMED_BREAKING", points: 25 }], caveat: "Heuristic." }
    };
    const markdown = renderMarkdown(rich);
    expect(markdown).toContain("## Contract findings");
    expect(markdown).toContain("consumer confidence: CONFIRMED");
    expect(markdown).toContain("## Impact paths");
    expect(markdown).toContain("## Candidate tests");
    expect(markdown).toContain("## Verification gaps");
    expect(markdown).toContain("## Risk factors");
    expect(markdown).toContain("src/OrderClient.ts:8:3");
    expect(markdown).not.toContain("class OrderClient");
  });
});

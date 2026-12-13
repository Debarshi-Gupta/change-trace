import { readFile } from "node:fs/promises";
import { describe, expect, it } from "vitest";
import { renderMarkdown, renderTestList, serializeReport } from "./index";
import { AnalysisReportJsonSchema, AnalysisReportSchema, type AnalysisReport } from "@changetrace/contracts";

const report: AnalysisReport = {
  schemaVersion: "1.0", reportId: "test", generatedAt: "2026-12-05T00:00:00.000Z", engine: { version: "0.1.0", parserVersions: {}, ruleSetVersion: "1" },
  repository: { host: "github.com", owner: "acme", name: "repo", url: "https://github.com/acme/repo", visibility: "public" }, pullRequest: { number: 1, title: "<unsafe>", url: "https://github.com/acme/repo/pull/1", state: "open", draft: false, merged: false, baseSha: "a".repeat(40), headSha: "b".repeat(40), baseRef: "main", headRef: "feature" },
  completeness: { status: "PARTIAL", supportedLanguages: [], unsupportedFiles: 0, ignoredFiles: 0, parserErrors: 0, truncations: [], limitations: [] }, summary: { changedFiles: 0, changedSymbols: 0, impactedServices: 0, impactedNodes: 0, contractsChanged: 0, candidateTests: 0, findingsBySeverity: {} }, changes: [], evidence: [], graph: { nodes: [], edges: [], impactPaths: [] }, contracts: [], candidateTests: [], recommendedTests: [], testsExecuted: [], coverageEvidence: [], verificationGaps: [], findings: [], risk: { index: 0, recommendation: "INSUFFICIENT_EVIDENCE", factors: [], caveat: "Heuristic." }, diagnostics: { durationsMs: {}, counters: {}, warnings: [] }
};
describe("reporting", () => {
  it("validates and serializes versioned JSON deterministically", () => { expect(serializeReport(report)).toBe(serializeReport(report)); expect(JSON.parse(serializeReport(report)).schemaVersion).toBe("1.0"); });
  it("accepts cached v1 reports that predate consumer-confidence metadata", () => {
    const legacy = { ...report, contracts: [{ id: "old", ruleId: "OPENAPI-OLD", severity: "MEDIUM", confidence: "PROBABLE", evidenceIds: [], consumerNodeIds: [], limitations: [] }] };
    expect(AnalysisReportSchema.parse(legacy).contracts[0]?.consumerConfidence).toBe("UNKNOWN");
  });
  it("escapes untrusted title markup in Markdown", () => { expect(renderMarkdown(report)).toContain("&lt;unsafe&gt;"); expect(renderMarkdown(report)).not.toContain("<unsafe>"); });
  it("renders the computed impacted-service count consistently in Markdown and JSON", () => {
    const serviceReport: AnalysisReport = { ...report, summary: { ...report.summary, impactedServices: 3 } };
    expect(renderMarkdown(serviceReport)).toContain("- Impacted services: 3");
    expect(JSON.parse(serializeReport(serviceReport)).summary.impactedServices).toBe(3);
  });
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
  it("renders the ranked recommended tests and an explicit zero-execution section", () => {
    const recommended: AnalysisReport = {
      ...report,
      recommendedTests: [{ id: "test-1", path: "src/OrderClient.test.ts", framework: "Vitest", association: "Direct static import", confidence: "CONFIRMED", evidenceIds: [], rank: 1, reason: "DIRECT_SYMBOL_REFERENCE" }],
      testsExecuted: []
    };
    const markdown = renderMarkdown(recommended);
    expect(markdown).toContain("## Recommended tests");
    expect(markdown).toContain("1. src/OrderClient.test.ts — DIRECT_SYMBOL_REFERENCE; CONFIRMED; Vitest");
    expect(markdown).toContain("## Tests executed");
    expect(markdown).toContain("0 tests were executed by ChangeTrace.");
    expect(renderTestList(recommended)).toBe("1\tsrc/OrderClient.test.ts\tDIRECT_SYMBOL_REFERENCE\tCONFIRMED\n");
    expect(renderTestList(report)).toBe("");
  });
  it("validates the committed golden JSON report against the exported schema and round-trips it", async () => {
    const raw = await readFile(new URL("../fixtures/report.v1.json", import.meta.url), "utf8");
    const fixture: unknown = JSON.parse(raw);
    const parsed = AnalysisReportSchema.parse(fixture);
    expect(Object.keys(parsed).sort()).toEqual([...AnalysisReportJsonSchema.required].sort());
    expect(parsed.schemaVersion).toBe(AnalysisReportJsonSchema.properties.schemaVersion.const);
    expect(parsed.recommendedTests.map((test) => test.rank)).toEqual([1, 2]);
    expect(parsed.testsExecuted).toEqual([]);
    expect(serializeReport(parsed)).toBe(raw);
  });
  it("matches the committed Markdown golden report without source excerpts", async () => {
    const raw = await readFile(new URL("../fixtures/report.v1.json", import.meta.url), "utf8");
    const report = AnalysisReportSchema.parse(JSON.parse(raw));
    const markdown = renderMarkdown(report);
    expect(markdown).not.toContain("excerptHash");
    expect(markdown).not.toContain("function loadOrder");
    await expect(markdown).toMatchFileSnapshot("../fixtures/report.v1.md");
  });
  it("includes the config fingerprint in Markdown metadata only when the report records one", () => {
    const fingerprint = "a".repeat(64);
    const markdown = renderMarkdown({ ...report, diagnostics: { ...report.diagnostics, configFingerprint: fingerprint } });
    expect(markdown).toContain(`- Config fingerprint: \`${fingerprint}\``);
    expect(renderMarkdown(report)).not.toContain("Config fingerprint");
  });
  it("displays completeness truncation reasons in a dedicated Markdown section", () => {
    const markdown = renderMarkdown({ ...report, completeness: { ...report.completeness, truncations: ["The changed-file list reached the documented GitHub or configured file cap; only the listed changed files were analyzed."] } });
    expect(markdown).toContain("## Completeness limits");
    expect(markdown).toContain("file cap; only the listed changed files were analyzed.");
    expect(renderMarkdown(report)).not.toContain("## Completeness limits");
  });
});

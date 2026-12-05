import { describe, expect, it } from "vitest";
import { renderMarkdown, serializeReport } from "./index";
import type { AnalysisReport } from "@changetrace/contracts";

const report: AnalysisReport = {
  schemaVersion: "1.0", reportId: "test", generatedAt: "2026-12-05T00:00:00.000Z", engine: { version: "0.1.0", parserVersions: {}, ruleSetVersion: "1" },
  repository: { host: "github.com", owner: "acme", name: "repo", url: "https://github.com/acme/repo", visibility: "public" }, pullRequest: { number: 1, title: "<unsafe>", url: "https://github.com/acme/repo/pull/1", state: "open", draft: false, merged: false, baseSha: "a".repeat(40), headSha: "b".repeat(40), baseRef: "main", headRef: "feature" },
  completeness: { status: "PARTIAL", supportedLanguages: [], unsupportedFiles: 0, ignoredFiles: 0, parserErrors: 0, truncations: [], limitations: [] }, summary: { changedFiles: 0, changedSymbols: 0, impactedServices: 0, impactedNodes: 0, contractsChanged: 0, candidateTests: 0, findingsBySeverity: {} }, changes: [], evidence: [], graph: { nodes: [], edges: [], impactPaths: [] }, contracts: [], candidateTests: [], verificationGaps: [], findings: [], risk: { index: 0, recommendation: "INSUFFICIENT_EVIDENCE", factors: [], caveat: "Heuristic." }, diagnostics: { durationsMs: {}, counters: {}, warnings: [] }
};
describe("reporting", () => {
  it("validates and serializes versioned JSON deterministically", () => { expect(serializeReport(report)).toBe(serializeReport(report)); expect(JSON.parse(serializeReport(report)).schemaVersion).toBe("1.0"); });
  it("escapes untrusted title markup in Markdown", () => { expect(renderMarkdown(report)).toContain("&lt;unsafe&gt;"); expect(renderMarkdown(report)).not.toContain("<unsafe>"); });
});

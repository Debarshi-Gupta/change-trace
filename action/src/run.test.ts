import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createHash } from "node:crypto";
import { afterEach, describe, expect, it } from "vitest";
import { analyzeSnapshots } from "@changetrace/analysis-core";
import { canonicalParityReport, createParityInput, PARITY_FIXTURE } from "@changetrace/analysis-core/test-fixtures";
import { parseSourcesInNode } from "@changetrace/parser-adapters/node";
import type { PublicAnalysisOptions } from "@changetrace/runtime-node";
import { analyzePublicPullRequest } from "@changetrace/runtime-node";
import { renderMarkdown, serializeReport } from "@changetrace/reporting";
import { resolveActionInputs } from "./inputs.js";
import { runAction } from "./run.js";

type AnalysisReport = Awaited<ReturnType<typeof analyzePublicPullRequest>>["report"];

const baseSha = "a".repeat(40), headSha = "b".repeat(40);
const temporaryDirectories: string[] = [];

function report(overrides: Partial<AnalysisReport> = {}): AnalysisReport {
  return {
    schemaVersion: "1.0", reportId: "action-test", generatedAt: "2026-12-09T00:00:00.000Z",
    engine: { version: "0.1.0", parserVersions: {}, ruleSetVersion: "1" },
    repository: { host: "github.com", owner: "acme", name: "repo", url: "https://github.com/acme/repo", visibility: "public" },
    pullRequest: { number: 42, title: "Test", url: "https://github.com/acme/repo/pull/42", state: "open", draft: false, merged: false, baseSha, headSha, baseRef: "main", headRef: "feature" },
    completeness: { status: "PARTIAL", supportedLanguages: ["typescript"], unsupportedFiles: 0, ignoredFiles: 0, parserErrors: 0, truncations: [], limitations: ["Static analysis only; tests were not executed."] },
    summary: { changedFiles: 0, changedSymbols: 0, impactedServices: 0, impactedNodes: 0, contractsChanged: 0, candidateTests: 0, findingsBySeverity: {} },
    changes: [], evidence: [], graph: { nodes: [], edges: [], impactPaths: [] }, contracts: [], candidateTests: [], recommendedTests: [], testsExecuted: [], coverageEvidence: [], verificationGaps: [],
    findings: [], risk: { index: 0, recommendation: "READY_FOR_VERIFICATION", factors: [], caveat: "Heuristic." },
    diagnostics: { durationsMs: {}, counters: {}, warnings: [] },
    ...overrides
  };
}

async function tempDirectory(): Promise<string> {
  const directory = await mkdtemp(join(tmpdir(), "changetrace-action-test-"));
  temporaryDirectories.push(directory);
  return directory;
}

const inputs = (overrides: Partial<ReturnType<typeof resolveActionInputs>> = {}) => ({ ...resolveActionInputs({ repository: "acme/api", "pull-number": "42" }, { name: "" }), ...overrides });

afterEach(async () => {
  await Promise.all(temporaryDirectories.splice(0).map((directory) => rm(directory, { recursive: true, force: true })));
});

describe("GitHub Action runner", () => {
  it("writes JSON and Markdown artifacts and summarizes phase progress", async () => {
    const directory = await tempDirectory();
    const calls: PublicAnalysisOptions[] = [];
    const result = await runAction(inputs(), {
      cwd: directory,
      analyze: async (_repository, number, options) => { expect(number).toBe(42); calls.push(options); return { report: report() }; },
      onProgress: () => undefined
    });
    expect(result.jsonPath).toBe("changetrace-report.json");
    expect(result.markdownPath).toBe("changetrace-report.md");
    expect(result.failure).toBeUndefined();
    expect(calls[0]).toMatchObject({ maxFiles: 2_000, maxCompressedBytes: 250 * 1024 * 1024, maxImpactDepth: 5 });
    expect(await readFile(join(directory, "changetrace-report.json"), "utf8")).toBe(serializeReport(report()));
    expect(await readFile(join(directory, "changetrace-report.md"), "utf8")).toBe(renderMarkdown(report()));
    expect(result.markdown).toContain("Tests executed by ChangeTrace: 0");
  });

  it("forwards an explicit config override and respects format selection", async () => {
    const directory = await tempDirectory();
    let seen: PublicAnalysisOptions | undefined;
    const result = await runAction(inputs({ formats: ["md"] }), {
      cwd: directory,
      configText: "version: 1\n",
      analyze: async (_repository, _number, options) => { seen = options; return { report: report() }; }
    });
    expect(seen).toMatchObject({ configText: "version: 1\n", configSource: "--config" });
    expect(result.jsonPath).toBeUndefined();
    expect(result.markdownPath).toBe("changetrace-report.md");
    await expect(readFile(join(directory, "changetrace-report.json"))).rejects.toThrow();
  });

  it("returns a failure signal for configured severities", async () => {
    const finding = { id: "finding:high", ruleId: "TEST", severity: "HIGH" as const, confidence: "CONFIRMED" as const, title: "High", explanation: "Test", impactedNodeIds: [], changedNodeIds: [], evidenceIds: [], impactPathIds: [], relatedContractIds: [], candidateTestIds: [], recommendedActions: [], scoreContribution: 20, limitations: [] };
    const directory = await tempDirectory();
    const high = report({ findings: [finding] });
    expect((await runAction(inputs({ failOn: "high" }), { cwd: directory, analyze: async () => ({ report: high }) })).failure).toBe("high");
    expect((await runAction(inputs({ failOn: "critical" }), { cwd: directory, analyze: async () => ({ report: high }) })).failure).toBeUndefined();
    expect((await runAction(inputs({ failOn: "never" }), { cwd: directory, analyze: async () => ({ report: high }) })).failure).toBeUndefined();
  });

  it("produces the same canonical JSON and Markdown as the shared renderer (three-surface serializer parity)", async () => {
    const directory = await tempDirectory();
    const fixture = report({ risk: { index: 4, recommendation: "READY_FOR_VERIFICATION", factors: [{ ruleId: "TEST", points: 4 }], caveat: "Heuristic." } });
    await runAction(inputs(), { cwd: directory, analyze: async () => ({ report: fixture }) });
    const actionJson = JSON.parse(await readFile(join(directory, "changetrace-report.json"), "utf8"));
    const actionMarkdown = await readFile(join(directory, "changetrace-report.md"), "utf8");
    expect(actionJson).toEqual(JSON.parse(serializeReport(fixture)));
    expect(actionMarkdown).toBe(renderMarkdown(fixture));
  });

  it("emits the same canonical parity report as the browser and CLI fixtures (CT-055/065)", async () => {
    const parsedBase = await parseSourcesInNode(PARITY_FIXTURE.base.map(({ path, text }) => ({ path, bytes: new TextEncoder().encode(text) })), PARITY_FIXTURE.pullRequest.baseSha);
    const parsedHead = await parseSourcesInNode(PARITY_FIXTURE.head.map(({ path, text }) => ({ path, bytes: new TextEncoder().encode(text) })), PARITY_FIXTURE.pullRequest.headSha);
    const parityReport = analyzeSnapshots(createParityInput(parsedBase, parsedHead));
    const directory = await tempDirectory();
    await runAction(inputs(), { cwd: directory, analyze: async () => ({ report: parityReport }) });
    const canonical = canonicalParityReport(JSON.parse(await readFile(join(directory, "changetrace-report.json"), "utf8")));
    expect(canonical).toEqual(canonicalParityReport(parityReport));
    expect(createHash("sha256").update(JSON.stringify(canonical)).digest("hex")).toBe("18f447044ae8cb92a520058239bff51a5eae0850c089827fbe575fe79fb24b03");
    expect(await readFile(join(directory, "changetrace-report.md"), "utf8")).toBe(renderMarkdown(parityReport));
  });
});

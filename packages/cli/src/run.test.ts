import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createHash } from "node:crypto";
import { afterEach, describe, expect, it } from "vitest";
import { analyzeSnapshots } from "@changetrace/analysis-core";
import { canonicalParityReport, createParityInput, PARITY_FIXTURE } from "@changetrace/analysis-core/test-fixtures";
import { parseSourcesInNode } from "@changetrace/parser-adapters/node";
import { AnalysisReportSchema, type AnalysisReport } from "@changetrace/contracts";
import { renderMarkdown, serializeReport } from "@changetrace/reporting";
import type { LocalGitAnalysisOptions, PublicAnalysisOptions } from "@changetrace/runtime-node";
import { exitCodeForError, runCli, type CliDependencies, type CliIo } from "./run.js";

const baseSha = "a".repeat(40), headSha = "b".repeat(40);
const temporaryDirectories: string[] = [];

function report(overrides: Partial<AnalysisReport> = {}): AnalysisReport {
  return {
    schemaVersion: "1.0", reportId: "cli-test", generatedAt: "2026-12-09T00:00:00.000Z",
    engine: { version: "0.1.0", parserVersions: {}, ruleSetVersion: "1" },
    repository: { host: "github.com", owner: "acme", name: "repo", url: "https://github.com/acme/repo", visibility: "public" },
    pullRequest: { number: 1, title: "Test", url: "https://github.com/acme/repo/pull/1", state: "open", draft: false, merged: false, baseSha, headSha, baseRef: "main", headRef: "feature" },
    completeness: { status: "PARTIAL", supportedLanguages: ["typescript"], unsupportedFiles: 0, ignoredFiles: 0, parserErrors: 0, truncations: [], limitations: ["Static analysis only; tests were not executed."] },
    summary: { changedFiles: 1, changedSymbols: 0, impactedServices: 0, impactedNodes: 0, contractsChanged: 0, candidateTests: 0, findingsBySeverity: {} },
    changes: [], evidence: [], graph: { nodes: [], edges: [], impactPaths: [] }, contracts: [], candidateTests: [], recommendedTests: [], testsExecuted: [], coverageEvidence: [], verificationGaps: [],
    findings: [], risk: { index: 0, recommendation: "READY_FOR_VERIFICATION", factors: [], caveat: "Heuristic." },
    diagnostics: { durationsMs: {}, counters: {}, warnings: [] },
    ...overrides
  };
}

function capture(): { io: CliIo; stdout: string[]; stderr: string[] } {
  const stdout: string[] = [], stderr: string[] = [];
  return { stdout, stderr, io: { stdout: (text) => stdout.push(text), stderr: (text) => stderr.push(text) } };
}

async function tempDirectory(): Promise<string> {
  const directory = await mkdtemp(join(tmpdir(), "changetrace-cli-test-"));
  temporaryDirectories.push(directory);
  return directory;
}

function dependencies(overrides: Partial<CliDependencies> = {}) {
  const localCalls: LocalGitAnalysisOptions[] = [], publicCalls: PublicAnalysisOptions[] = [];
  const defaults: CliDependencies = {
    analyzeLocal: async (_path, _base, _head, options) => { localCalls.push(options); return { report: report({ repository: { host: "local", owner: "local", name: "repo", url: "https://local.invalid/repo", visibility: "local" }, pullRequest: { ...report().pullRequest, baseRef: "main", headRef: "HEAD" } }) }; },
    analyzePublic: async (_repository, _number, options) => { publicCalls.push(options); return { report: report() }; }
  };
  return { deps: { ...defaults, ...overrides }, localCalls, publicCalls };
}

afterEach(async () => {
  await Promise.all(temporaryDirectories.splice(0).map((directory) => rm(directory, { recursive: true, force: true })));
});

describe("CLI runner", () => {
  it("writes both report formats, returns 0 and passes bounded local options", async () => {
    const directory = await tempDirectory(), out = join(directory, "impact");
    const expected = report({ repository: { host: "local", owner: "local", name: "repo", url: "https://local.invalid/repo", visibility: "local" }, pullRequest: { ...report().pullRequest, baseRef: "main", headRef: "HEAD" } });
    const { deps, localCalls } = dependencies({ analyzeLocal: async (_path, _base, _head, options) => { localCalls.push(options); return { report: expected }; } });
    const output = capture();
    const code = await runCli(["analyze", "--local", ".", "--base", "main", "--format", "json,md", "--out", out], deps, output.io);
    expect(code).toBe(0);
    const writtenJson = await readFile(`${out}.json`, "utf8");
    const writtenMarkdown = await readFile(`${out}.md`, "utf8");
    expect(AnalysisReportSchema.parse(JSON.parse(writtenJson)).schemaVersion).toBe("1.0");
    expect(writtenJson).toBe(serializeReport(expected));
    expect(writtenMarkdown).toBe(renderMarkdown(expected));
    expect(writtenMarkdown).toContain("# ChangeTrace impact report");
    expect(localCalls[0]).toMatchObject({ maxFiles: 10_000, maxBytes: 250 * 1024 * 1024, maxDepth: 5 });
    expect(output.stdout.join("")).toContain("tests were not executed");
  });

  it("supports help, version and capabilities without analysis", async () => {
    const output = capture();
    expect(await runCli([], dependencies().deps, output.io)).toBe(0);
    expect(output.stdout.join("")).toContain("changetrace analyze");
    output.stdout.length = 0;
    expect(await runCli(["--version"], dependencies().deps, output.io)).toBe(0);
    expect(output.stdout.join("")).toBe("0.1.0\n");
    output.stdout.length = 0;
    expect(await runCli(["capabilities"], dependencies().deps, output.io)).toBe(0);
    expect(output.stdout.join("")).toMatch(/Python.*unsupported/s);
  });

  it("returns 1 for configured fail-on severities without treating them as crashes", async () => {
    const finding = { id: "finding:critical", ruleId: "TEST", severity: "CRITICAL" as const, confidence: "CONFIRMED" as const, title: "Critical", explanation: "Test", impactedNodeIds: [], changedNodeIds: [], evidenceIds: [], impactPathIds: [], relatedContractIds: [], candidateTestIds: [], recommendedActions: [], scoreContribution: 40, limitations: [] };
    const directory = await tempDirectory();
    const { deps } = dependencies({ analyzeLocal: async () => ({ report: report({ findings: [finding] }) }) });
    const output = capture();
    expect(await runCli(["analyze", "--local", ".", "--base", "main", "--out", join(directory, "critical"), "--fail-on", "critical"], deps, output.io)).toBe(1);
    expect(await runCli(["analyze", "--local", ".", "--base", "main", "--out", join(directory, "high"), "--fail-on", "high"], deps, output.io)).toBe(1);
    expect(await runCli(["analyze", "--local", ".", "--base", "main", "--out", join(directory, "never")], deps, output.io)).toBe(0);
  });

  it("protects an existing output from overwrite with exit code 2", async () => {
    const directory = await tempDirectory(), out = join(directory, "report");
    const { deps } = dependencies();
    const output = capture();
    expect(await runCli(["analyze", "--local", ".", "--base", "main", "--format", "json", "--out", out], deps, output.io)).toBe(0);
    const before = await readFile(`${out}.json`, "utf8");
    expect(await runCli(["analyze", "--local", ".", "--base", "main", "--format", "json", "--out", out], deps, output.io)).toBe(2);
    expect(await readFile(`${out}.json`, "utf8")).toBe(before);
    expect(output.stderr.join("")).toContain("already exists");
  });

  it("maps analyzer failures to the LLD 17.3 exit-code matrix", async () => {
    const cases: [string | undefined, number][] = [["GITHUB_ARCHIVE_UNAVAILABLE", 3], ["GIT_COMMAND_FAILED", 3], ["ARCHIVE_TOO_LARGE", 4], ["REPOSITORY_LIMIT", 4], ["INVALID_REVISION", 2], ["CANCELLED", 130], ["INTERNAL_ERROR", 5], [undefined, 5]];
    for (const [code, expected] of cases) {
      const { deps } = dependencies({ analyzeLocal: async () => { throw Object.assign(new Error("synthetic failure"), code === undefined ? {} : { code }); } });
      const output = capture();
      expect(await runCli(["analyze", "--local", ".", "--base", "main", "--out", join(await tempDirectory(), "out")], deps, output.io)).toBe(expected);
    }
    expect(exitCodeForError("OUTPUT_EXISTS")).toBe(2);
    expect(exitCodeForError("ABORT_ERR")).toBe(130);
  });

  it("loads --config and --ignore, then forwards selection and cache options", async () => {
    const directory = await tempDirectory();
    const configPath = join(directory, "custom.yml"), ignorePath = join(directory, ".ignore");
    const config = "version: 1\nservices:\n  api:\n    roots: [src]\n";
    await writeFile(configPath, config, "utf8");
    await writeFile(ignorePath, "# comment\ngenerated/**\n!generated/keep.ts\n", "utf8");
    const { deps, localCalls } = dependencies();
    const output = capture();
    const code = await runCli(["analyze", "--local", ".", "--base", "main", "--config", configPath, "--ignore", ignorePath, "--languages", "typescript,java", "--cache-dir", join(directory, "cache"), "--out", join(directory, "report")], deps, output.io);
    expect(code).toBe(0);
    expect(localCalls[0]).toMatchObject({ configText: config, configSource: "--config", ignorePatterns: ["generated/**", "!generated/keep.ts"], languages: ["typescript", "java"], cacheDir: join(directory, "cache") });
  });

  it("rejects invalid configuration and ignore files before analysis", async () => {
    const directory = await tempDirectory();
    const invalidConfig = join(directory, "invalid.yml"), unsafeIgnore = join(directory, "ignore.txt");
    await writeFile(invalidConfig, "version: 2\n", "utf8");
    await writeFile(unsafeIgnore, "../secret\n", "utf8");
    const { deps, localCalls } = dependencies();
    const output = capture();
    expect(await runCli(["analyze", "--local", ".", "--base", "main", "--config", invalidConfig, "--out", join(directory, "a")], deps, output.io)).toBe(2);
    expect(await runCli(["analyze", "--local", ".", "--base", "main", "--ignore", unsafeIgnore, "--out", join(directory, "b")], deps, output.io)).toBe(2);
    expect(localCalls.length).toBe(0);
  });

  it("logs resolved SHAs in verbose mode without source text", async () => {
    const directory = await tempDirectory();
    const { deps } = dependencies();
    const output = capture();
    expect(await runCli(["analyze", "--local", ".", "--base", "main", "--out", join(directory, "report"), "--verbose"], deps, output.io)).toBe(0);
    const stderr = output.stderr.join("");
    expect(stderr).toContain(`Base SHA: ${baseSha}`);
    expect(stderr).toContain(`Head SHA: ${headSha}`);
    expect(stderr).not.toContain("function ");
  });

  it("validates config files through the config command", async () => {
    const directory = await tempDirectory();
    const valid = join(directory, "valid.yml"), invalid = join(directory, "invalid.yml");
    await writeFile(valid, "version: 1\n", "utf8");
    await writeFile(invalid, "version: 9\n", "utf8");
    const output = capture();
    expect(await runCli(["config", "validate", "--file", valid], dependencies().deps, output.io)).toBe(0);
    expect(await runCli(["config", "validate", "--file", invalid], dependencies().deps, output.io)).toBe(2);
    expect(await runCli(["config", "validate", "--file", valid, "--future", "1"], dependencies().deps, output.io)).toBe(2);
  });

  it("rejects non-github public inputs before calling the analyzer", async () => {
    const { deps, publicCalls } = dependencies();
    const output = capture();
    expect(await runCli(["analyze", "--repo", "https://gitlab.com/acme/repo", "--pr", "1", "--out", join(await tempDirectory(), "out")], deps, output.io)).toBe(2);
    expect(publicCalls.length).toBe(0);
  });

  it("emits the same canonical parity report as the browser fixture (CT-055/065)", async () => {
    const parsedBase = await parseSourcesInNode(PARITY_FIXTURE.base.map(({ path, text }) => ({ path, bytes: new TextEncoder().encode(text) })), PARITY_FIXTURE.pullRequest.baseSha);
    const parsedHead = await parseSourcesInNode(PARITY_FIXTURE.head.map(({ path, text }) => ({ path, bytes: new TextEncoder().encode(text) })), PARITY_FIXTURE.pullRequest.headSha);
    const parityReport = analyzeSnapshots(createParityInput(parsedBase, parsedHead));
    const directory = await tempDirectory(), out = join(directory, "parity");
    const { deps } = dependencies({ analyzeLocal: async () => ({ report: parityReport }) });
    expect(await runCli(["analyze", "--local", ".", "--base", "main", "--format", "json,md", "--out", out], deps, capture().io)).toBe(0);
    const canonical = canonicalParityReport(JSON.parse(await readFile(`${out}.json`, "utf8")) as AnalysisReport);
    expect(canonical).toEqual(canonicalParityReport(parityReport));
    expect(createHash("sha256").update(JSON.stringify(canonical)).digest("hex")).toBe("fdd823fc0ea9024aadb78aaaf1baf6f5d5a3515fadfa59a100feb5c3ba20a734");
    expect(await readFile(`${out}.md`, "utf8")).toBe(renderMarkdown(parityReport));
  });
});

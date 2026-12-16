import { mkdir, mkdtemp, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { execFile } from "node:child_process";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { promisify } from "node:util";
import { afterEach, describe, expect, it } from "vitest";
import { analyzeLocalGitComparison } from "./local-git.js";

const run = promisify(execFile);
const temporaryDirectories: string[] = [];
const CHECKOUT_TEST_MAX_FILES = 10_000;
const CHECKOUT_TEST_MAX_BYTES = 32 * 1024 * 1024;
async function tempDirectory(): Promise<string> {
  const directory = await mkdtemp(join(tmpdir(), "changetrace-local-git-"));
  temporaryDirectories.push(directory);
  return directory;
}
async function gitFixture(cwd: string, ...args: string[]): Promise<void> {
  await run("git", ["-c", "user.name=ChangeTrace Fixture", "-c", "user.email=fixture@example.invalid", "-c", "commit.gpgsign=false", ...args], { cwd, windowsHide: true });
}
async function commitAll(cwd: string, message: string): Promise<void> {
  await gitFixture(cwd, "add", "-A");
  await gitFixture(cwd, "commit", "--quiet", "-m", message);
}
afterEach(async () => { await Promise.all(temporaryDirectories.splice(0).map((directory) => rm(directory, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 }))); });

describe("local Git analysis", () => {
  it("analyzes immutable local commits through the shared report contract", async () => {
    const result = await analyzeLocalGitComparison(process.cwd(), "HEAD", "HEAD", { maxFiles: CHECKOUT_TEST_MAX_FILES, maxBytes: CHECKOUT_TEST_MAX_BYTES });
    expect(result.report.repository).toMatchObject({ host: "local", visibility: "local" });
    expect(result.report.pullRequest.baseSha).toMatch(/^[a-f0-9]{40}$/);
    expect(result.report.pullRequest.headSha).toBe(result.report.pullRequest.baseSha);
    expect(result.report.changes).toEqual([]);
    expect(result.report.completeness.limitations).toContain("The report was derived from immutable local Git objects; uncommitted working-tree changes are excluded.");
  }, 20_000);

  it("rejects missing revisions and honors cancellation before starting Git", async () => {
    await expect(analyzeLocalGitComparison(process.cwd(), "no-such-change-trace-ref")).rejects.toMatchObject({ code: "INVALID_REVISION" });
    const controller = new AbortController();
    controller.abort();
    await expect(analyzeLocalGitComparison(process.cwd(), "HEAD", "HEAD", { signal: controller.signal })).rejects.toMatchObject({ code: "CANCELLED" });
  });

  it("applies an explicit config override and discloses its provenance", async () => {
    const result = await analyzeLocalGitComparison(process.cwd(), "HEAD", "HEAD", {
      maxFiles: CHECKOUT_TEST_MAX_FILES, maxBytes: CHECKOUT_TEST_MAX_BYTES,
      configText: "version: 1\nservices:\n  packages:\n    roots: [packages]\n", configSource: "--config"
    });
    expect(result.report.graph.nodes.map((node) => node.id)).toContain("SERVICE:packages");
    expect(result.report.diagnostics.warnings).toContain("Configuration was supplied by --config; the analyzed snapshot's .changetrace.yml was not authoritative.");
    expect(result.report.diagnostics.warnings.some((warning) => warning.includes("Service/module boundaries used the explicit --config override"))).toBe(true);
  }, 30_000);

  it("honors additional ignore patterns and records why files were excluded", async () => {
    const result = await analyzeLocalGitComparison(process.cwd(), "HEAD", "HEAD", { maxFiles: CHECKOUT_TEST_MAX_FILES, maxBytes: CHECKOUT_TEST_MAX_BYTES, ignorePatterns: ["**/*.ts", "**/*.tsx"] });
    expect(result.head.skipped.some((item) => item.reason === "ignored_by_cli_pattern")).toBe(true);
    expect(result.report.completeness.limitations.some((item) => item.endsWith("ignored_by_cli_pattern"))).toBe(true);
    expect(result.report.changes).toEqual([]);
  });

  it("skips an oversized head blob without inventing symbol removal from empty content", async () => {
    const cwd = await tempDirectory();
    await gitFixture(cwd, "init", "--quiet");
    await mkdir(join(cwd, "src"), { recursive: true });
    const baseSource = "export function keep() { return 1; }\n";
    await writeFile(join(cwd, "src", "big.ts"), baseSource, "utf8");
    await writeFile(join(cwd, "src", "use.ts"), 'import { keep } from "./big"; export const value = keep();\n', "utf8");
    await commitAll(cwd, "base");
    await writeFile(join(cwd, "src", "big.ts"), `${baseSource}// ${"x".repeat(512 * 1024 + 1024)}\n`, "utf8");
    await commitAll(cwd, "head");
    const result = await analyzeLocalGitComparison(cwd, "HEAD~1", "HEAD", { maxFiles: 100, maxBytes: 32 * 1024 * 1024 });
    const change = result.report.changes.find((item) => item.newPath === "src/big.ts");
    expect(change).toBeDefined();
    expect(change?.symbolChanges.map((symbol) => symbol.kind)).toContain("SYMBOL_MAPPING_UNRESOLVED");
    expect(change?.symbolChanges.map((symbol) => symbol.kind)).not.toContain("SYMBOL_REMOVED");
    expect(change?.limitations.join(" ")).toContain("source_file_too_large");
    expect(result.head.skipped).toContainEqual({ path: "src/big.ts", reason: "source_file_too_large" });
    expect(result.head.files.map((file) => file.path)).not.toContain("src/big.ts");
    expect(result.report.completeness.status).not.toBe("COMPLETE");
  }, 30_000);

  it("records real local diff counts and patch availability instead of zeroed metadata", async () => {
    const cwd = await tempDirectory();
    await gitFixture(cwd, "init", "--quiet");
    await mkdir(join(cwd, "src"), { recursive: true });
    await writeFile(join(cwd, "src", "value.ts"), "export const value = 1;\n", "utf8");
    await commitAll(cwd, "base");
    await writeFile(join(cwd, "src", "value.ts"), "export const value = 2;\nexport const other = 3;\n", "utf8");
    await commitAll(cwd, "head");
    const result = await analyzeLocalGitComparison(cwd, "HEAD~1", "HEAD", { maxFiles: 100, maxBytes: 32 * 1024 * 1024 });
    const change = result.report.changes.find((item) => item.newPath === "src/value.ts");
    expect(change).toMatchObject({ status: "MODIFIED", additions: 2, deletions: 1, patchAvailable: true });
  }, 30_000);

  it("discloses a local patch-body cap instead of emitting a silently partial patch", async () => {
    const cwd = await tempDirectory();
    await gitFixture(cwd, "init", "--quiet");
    await mkdir(join(cwd, "src"), { recursive: true });
    await writeFile(join(cwd, "src", "bulk.ts"), "export const value = 1;\n", "utf8");
    await commitAll(cwd, "base");
    await writeFile(join(cwd, "src", "bulk.ts"), `export const value = 2;\n// ${"changed ".repeat(40_000)}\n`, "utf8");
    await commitAll(cwd, "head");
    const result = await analyzeLocalGitComparison(cwd, "HEAD~1", "HEAD", { maxFiles: 100, maxBytes: 32 * 1024 * 1024 });
    expect(result.report.completeness.truncations.some((item) => item.startsWith("PATCH_CAP:"))).toBe(true);
  }, 30_000);

  it("credits a local-mode LCOV hit at a changed line from the real local patch", async () => {
    const cwd = await tempDirectory();
    await gitFixture(cwd, "init", "--quiet");
    await mkdir(join(cwd, "src"), { recursive: true });
    await mkdir(join(cwd, "reports"), { recursive: true });
    await writeFile(join(cwd, "src", "value.ts"), "export function value() {\n  return 1;\n}\n", "utf8");
    await commitAll(cwd, "base");
    await writeFile(join(cwd, "src", "value.ts"), "export function value() {\n  return 2;\n}\n", "utf8");
    await writeFile(join(cwd, "reports", "lcov.info"), "TN:\nSF:src/value.ts\nDA:2,1\n", "utf8");
    await commitAll(cwd, "head");
    const result = await analyzeLocalGitComparison(cwd, "HEAD~1", "HEAD", {
      maxFiles: 100, maxBytes: 32 * 1024 * 1024,
      configText: "version: 1\ncoverage:\n  currentReports:\n    - reports/lcov.info\n", configSource: "--config"
    });
    const change = result.report.changes.find((item) => item.newPath === "src/value.ts");
    expect(change?.patchAvailable).toBe(true);
    const coverage = result.report.coverageEvidence.find((item) => item.reportPath === "reports/lcov.info");
    expect(coverage).toMatchObject({ revisionStatus: "CURRENT", hitLines: 1, changedFiles: ["src/value.ts"] });
    expect(result.report.risk.factors).toContainEqual({ ruleId: "VERIFIED_CHANGED_LINE_COVERAGE", points: -3 });
  }, 30_000);

  it("reuses an opt-in parse cache and recovers from a corrupt entry", async () => {
    const cacheDir = await tempDirectory();
    const first = await analyzeLocalGitComparison(process.cwd(), "HEAD", "HEAD", { maxFiles: CHECKOUT_TEST_MAX_FILES, maxBytes: CHECKOUT_TEST_MAX_BYTES, cacheDir });
    const entries = await readdir(join(cacheDir, "parsed"));
    expect(entries.length).toBe(1);
    const cachePath = join(cacheDir, "parsed", entries[0]!);
    const cached = JSON.parse(await readFile(cachePath, "utf8")) as unknown[];
    expect(cached.length).toBe(first.head.files.filter((file) => /\.(?:ts|tsx|js|jsx|mjs|cjs|java)$/i.test(file.path)).length);
    await writeFile(cachePath, "{not-json", "utf8");
    const second = await analyzeLocalGitComparison(process.cwd(), "HEAD", "HEAD", { maxFiles: CHECKOUT_TEST_MAX_FILES, maxBytes: CHECKOUT_TEST_MAX_BYTES, cacheDir });
    expect(second.report.pullRequest.headSha).toBe(first.report.pullRequest.headSha);
    expect(JSON.parse(await readFile(cachePath, "utf8"))).toBeInstanceOf(Array);
  }, 30_000);
});

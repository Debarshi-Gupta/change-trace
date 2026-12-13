import { execFile, spawn } from "node:child_process";
import { createRequire } from "node:module";
import { copyFile, mkdir, mkdtemp, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { basename, join } from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { build } from "esbuild";
import type { AnalysisReport } from "@changetrace/contracts";

const execFileAsync = promisify(execFile);
const require = createRequire(import.meta.url);
const ASSETS = ["web-tree-sitter/web-tree-sitter.wasm", "tree-sitter-java/tree-sitter-java.wasm", "tree-sitter-typescript/tree-sitter-typescript.wasm", "tree-sitter-typescript/tree-sitter-tsx.wasm", "tree-sitter-javascript/tree-sitter-javascript.wasm"];

let workspace: string, bundle: string, repository: string, baseSha: string, headSha: string, configPath: string, ignorePath: string;

async function git(cwd: string, args: string[]): Promise<string> {
  const { stdout } = await execFileAsync("git", ["-c", "user.name=ChangeTrace", "-c", "user.email=changetrace@example.invalid", "-c", "commit.gpgsign=false", ...args], { cwd, windowsHide: true });
  return stdout;
}

async function run(args: string[]): Promise<{ code: number; stdout: string; stderr: string }> {
  return new Promise((resolvePromise, reject) => {
    const child = spawn(process.execPath, [bundle, ...args], { cwd: workspace, windowsHide: true, env: process.env });
    let stdout = "", stderr = "";
    child.stdout.on("data", (chunk: Buffer) => { stdout += chunk.toString("utf8"); });
    child.stderr.on("data", (chunk: Buffer) => { stderr += chunk.toString("utf8"); });
    child.on("error", reject);
    child.on("close", (code) => resolvePromise({ code: code ?? -1, stdout, stderr }));
  });
}

beforeAll(async () => {
  workspace = await mkdtemp(join(tmpdir(), "changetrace-cli-subprocess-"));
  bundle = join(workspace, "changetrace.cjs");
  await build({ entryPoints: [fileURLToPath(new URL("./index.ts", import.meta.url))], bundle: true, platform: "node", target: "node24", format: "cjs", define: { "import.meta.url": "__filename" }, outfile: bundle, logLevel: "silent" });
  for (const asset of ASSETS) await copyFile(require.resolve(asset), join(workspace, basename(asset)));

  repository = join(workspace, "fixture-repo");
  await mkdir(join(repository, "src"), { recursive: true });
  await writeFile(join(repository, "src", "app.ts"), "export const value = 1;\n", "utf8");
  await writeFile(join(repository, "src", "Legacy.java"), "package fixture;\npublic class Legacy { int value = 1; }\n", "utf8");
  await writeFile(join(repository, "ignored.ts"), "export const ignored = 1;\n", "utf8");
  await writeFile(join(repository, "README.md"), "# Fixture\n", "utf8");
  await git(repository, ["init", "-q"]);
  await git(repository, ["add", "-A"]);
  await git(repository, ["commit", "-q", "-m", "base"]);
  baseSha = (await git(repository, ["rev-parse", "HEAD"])).trim();
  await writeFile(join(repository, "src", "app.ts"), "export const value = 2;\n", "utf8");
  await writeFile(join(repository, "src", "Legacy.java"), "package fixture;\npublic class Legacy { int value = 2; }\n", "utf8");
  await writeFile(join(repository, "ignored.ts"), "export const ignored = 2;\n", "utf8");
  await git(repository, ["add", "-A"]);
  await git(repository, ["commit", "-q", "-m", "head"]);
  headSha = (await git(repository, ["rev-parse", "HEAD"])).trim();

  configPath = join(workspace, "custom.yml");
  await writeFile(configPath, "version: 1\nservices:\n  fixture:\n    roots: [src]\n", "utf8");
  ignorePath = join(workspace, "ignore.txt");
  await writeFile(ignorePath, "ignored.ts\n", "utf8");
}, 120_000);

afterAll(async () => { await rm(workspace, { recursive: true, force: true }); });

describe("CLI subprocess contract", () => {
  it("runs version and capabilities without analysis", async () => {
    const version = await run(["--version"]);
    expect(version).toMatchObject({ code: 0 });
    expect(version.stdout).toBe("0.1.0\n");
    const capabilities = await run(["capabilities"]);
    expect(capabilities.code).toBe(0);
    expect(capabilities.stdout).toContain("Candidate tests are discovered only.");
  });

  it("analyzes an exact local base/head fixture and records selection, cache and verbose SHAs", async () => {
    const out = join(workspace, "reports", "impact");
    const result = await run(["analyze", "--local", repository, "--base", baseSha, "--head", headSha, "--format", "json,md", "--out", out, "--ignore", ignorePath, "--languages", "typescript", "--cache-dir", join(workspace, "cache"), "--verbose"]);
    expect(result.code, result.stderr).toBe(0);
    const report = JSON.parse(await readFile(`${out}.json`, "utf8")) as AnalysisReport;
    expect(report.pullRequest.baseSha).toBe(baseSha);
    expect(report.pullRequest.headSha).toBe(headSha);
    expect(report.changes.map((change) => change.newPath)).toEqual(["src/app.ts"]);
    expect(report.diagnostics.counters.parserErrors).toBe(0);
    expect(report.diagnostics.counters.parsedFiles).toBeGreaterThan(0);
    expect(report.completeness.supportedLanguages).toContain("typescript");
    expect(report.changes[0]?.symbolChanges.map((change) => change.kind)).not.toContain("SYMBOL_MAPPING_UNRESOLVED");
    expect(report.completeness.limitations).toContain("ignored.ts: ignored_by_cli_pattern");
    expect(report.completeness.limitations).toContain("src/Legacy.java: excluded_by_language_selection");
    expect(result.stderr).toContain(`Base SHA: ${baseSha}`);
    expect(result.stderr).toContain(`Head SHA: ${headSha}`);
    expect(await readFile(`${out}.md`, "utf8")).toContain("Tests executed by ChangeTrace: 0");
    expect((await readdir(join(workspace, "cache", "parsed"))).length).toBeGreaterThan(0);
  });

  it("applies an explicit --config override to boundary detection", async () => {
    const out = join(workspace, "reports", "configured");
    const result = await run(["analyze", "--local", repository, "--base", baseSha, "--head", headSha, "--format", "json", "--out", out, "--config", configPath]);
    expect(result.code, result.stderr).toBe(0);
    const report = JSON.parse(await readFile(`${out}.json`, "utf8")) as AnalysisReport;
    expect(report.graph.nodes.map((node) => node.id)).toContain("SERVICE:src");
    expect(report.diagnostics.warnings).toContain("Configuration was supplied by --config; the analyzed snapshot's .changetrace.yml was not authoritative.");
  });

  it("protects existing output and maps repository limits and invalid revisions", async () => {
    const out = join(workspace, "reports", "guarded");
    const first = await run(["analyze", "--local", repository, "--base", baseSha, "--head", headSha, "--format", "json", "--out", out]); expect(first.code, first.stderr).toBe(0);
    const before = await readFile(`${out}.json`, "utf8");
    const overwrite = await run(["analyze", "--local", repository, "--base", baseSha, "--head", headSha, "--format", "json", "--out", out]);
    expect(overwrite.code).toBe(2);
    expect(overwrite.stderr).toContain("already exists");
    expect(await readFile(`${out}.json`, "utf8")).toBe(before);
    expect((await run(["analyze", "--local", repository, "--base", baseSha, "--head", headSha, "--max-files", "1", "--out", join(workspace, "reports", "limit")])).code).toBe(4);
    expect((await run(["analyze", "--local", repository, "--base", "deadbeef", "--head", headSha, "--out", join(workspace, "reports", "bad")])).code).toBe(2);
  });

  it("validates configuration files through a real subprocess", async () => {
    const valid = join(workspace, "valid.yml"), invalid = join(workspace, "invalid.yml");
    await writeFile(valid, "version: 1\n", "utf8");
    await writeFile(invalid, "version: 77\n", "utf8");
    expect((await run(["config", "validate", "--file", valid])).code).toBe(0);
    expect((await run(["config", "validate", "--file", invalid])).code).toBe(2);
  });
});

#!/usr/bin/env node
import { open, readFile, rename, unlink } from "node:fs/promises";
import { resolve } from "node:path";
import { randomUUID } from "node:crypto";
import { normalizeRepositoryInput } from "@changetrace/github-client";
import { analyzeLocalGitComparison, analyzePublicPullRequest } from "@changetrace/runtime-node";
import { validateChangeTraceConfig } from "@changetrace/analysis-core";
import { renderMarkdown, serializeReport } from "@changetrace/reporting";
import { parseArgs, parseFormats, parseIntegerOption } from "./options.js";

const VERSION = "0.1.0";
type Severity = "critical" | "high" | "never";

async function main(argv: string[]): Promise<number> {
  const [command, ...args] = argv;
  if (command === "--version" || command === "-v") { process.stdout.write(`${VERSION}\n`); return 0; }
  if (command === "capabilities") { showCapabilities(); return 0; }
  if (command === "config" && args[0] === "validate") return validateConfig(args.slice(1));
  if (command !== "analyze") { showUsage(); return 2; }
  let options: Map<string, string>;
  try { options = parseArgs(args); }
  catch (error) { process.stderr.write(`${safeError(error)}\n`); return 2; }
  let formats: ("json" | "md")[];
  try { formats = parseFormats(options.get("format")); }
  catch (error) { process.stderr.write(`${safeError(error)}\n`); return 2; }
  const repoInput = options.get("repo"), prInput = options.get("pr"), localPath = options.get("local");
  if (localPath ? Boolean(repoInput || prInput || !options.get("base")) : Boolean(!repoInput || !prInput)) {
    process.stderr.write(localPath ? "Local analysis requires --local <path> and --base <revision>; --repo/--pr cannot be combined with --local.\n" : "Public analysis requires both --repo <https://github.com/owner/repo> and --pr <number>, or use --local with --base.\n"); return 2;
  }
  let normalized: ReturnType<typeof normalizeRepositoryInput> | undefined;
  if (repoInput && prInput) {
    try { normalized = normalizeRepositoryInput(repoInput, prInput); }
    catch (error) { process.stderr.write(`${safeError(error)}\n`); return 2; }
  }
  const outPrefix = resolve(options.get("out") ?? "./changetrace-report");
  const failOn = options.get("fail-on") ?? "never";
  let maxFiles: number, maxBytes: number;
  try {
    maxFiles = parseIntegerOption(options.get("max-files"), localPath ? 10_000 : 3_000, 1, localPath ? 50_000 : 3_000);
    maxBytes = parseIntegerOption(options.get("max-bytes"), 100 * 1024 * 1024, 1, 1024 * 1024 * 1024);
  } catch (error) { process.stderr.write(`${safeError(error)}\n`); return 2; }
  const maxDepth = (() => { try { return parseIntegerOption(options.get("max-depth"), 5, 1, 10); } catch (error) { process.stderr.write(`${safeError(error)}\n`); return undefined; } })();
  if (maxDepth === undefined) return 2;
  const controller = new AbortController();
  const cancel = () => controller.abort();
  process.once("SIGINT", cancel);
  process.once("SIGTERM", cancel);
  try {
    const onProgress = (phase: string) => { if (!options.has("quiet")) process.stderr.write(`[${phase}]\n`); };
    const { report } = localPath
      ? await analyzeLocalGitComparison(localPath, options.get("base")!, options.get("head") ?? "HEAD", { maxFiles, maxBytes, maxDepth, signal: controller.signal, onProgress })
      : await analyzePublicPullRequest(normalized!.repository, normalized!.number, { maxFiles, maxCompressedBytes: maxBytes, maxImpactDepth: maxDepth, onProgress, signal: controller.signal });
    for (const format of formats) {
      const path = `${outPrefix}.${format === "md" ? "md" : "json"}`;
      await atomicWriteNoReplace(path, format === "md" ? renderMarkdown(report) : serializeReport(report));
      process.stdout.write(`Wrote ${path}\n`);
    }
    process.stdout.write(`ChangeTrace ${report.risk.recommendation}; ${report.completeness.status.toLowerCase()} analysis; tests were not executed.\n`);
    const threshold = failOn as Severity;
    if (!(["critical", "high", "never"] as string[]).includes(failOn)) { process.stderr.write("--fail-on accepts critical, high, or never.\n"); return 2; }
    if (threshold === "critical" && report.findings.some((item) => item.severity === "CRITICAL")) return 1;
    if (threshold === "high" && report.findings.some((item) => item.severity === "CRITICAL" || item.severity === "HIGH")) return 1;
    return 0;
  } catch (error) {
    const code = typeof error === "object" && error !== null && "code" in error ? String((error as { code: unknown }).code) : "INTERNAL_ERROR";
    if (controller.signal.aborted || code === "CANCELLED" || code === "ABORT_ERR") { process.stderr.write("Analysis cancelled. No complete report was produced.\n"); return 130; }
    process.stderr.write(`${code}: ${safeError(error)}\n`);
    return code === "ARCHIVE_TOO_LARGE" || code === "PR_FILE_LIST_INCOMPLETE" || code === "REPOSITORY_LIMIT" ? 4 : code === "INVALID_REPOSITORY_URL" || code === "INVALID_PR_NUMBER" || code === "INVALID_INPUT" || code === "INVALID_REVISION" ? 2 : 3;
  } finally { process.removeListener("SIGINT", cancel); process.removeListener("SIGTERM", cancel); }
}

function safeError(error: unknown): string { return error instanceof Error ? error.message.replace(/[\r\n\t]/g, " ").slice(0, 400) : "Unexpected error."; }
async function atomicWriteNoReplace(path: string, contents: string): Promise<void> {
  const temporary = `${path}.${process.pid}.${randomUUID()}.tmp`;
  let reservation: Awaited<ReturnType<typeof open>> | undefined;
  let output: Awaited<ReturnType<typeof open>> | undefined;
  let created = false;
  try {
    output = await open(temporary, "wx", 0o600);
    await output.writeFile(contents, "utf8");
    await output.sync();
    await output.close(); output = undefined;
    reservation = await open(path, "wx", 0o600);
    created = true;
    await reservation.close(); reservation = undefined;
    await rename(temporary, path);
    created = false;
  } catch (error) {
    if (error && typeof error === "object" && "code" in error && (error as NodeJS.ErrnoException).code === "EEXIST") throw new Error(`Report output already exists; choose a different --out prefix: ${path}`, { cause: error });
    throw error;
  } finally {
    if (reservation) await reservation.close().catch(() => undefined);
    if (output) await output.close().catch(() => undefined);
    await unlink(temporary).catch(() => undefined);
    if (created) await unlink(path).catch(() => undefined);
  }
}
function showUsage(): void { process.stdout.write("ChangeTrace\n\n  changetrace analyze --repo https://github.com/owner/repo --pr 142 [--format json,md] [--out ./report]\n  changetrace analyze --local . --base origin/main [--head HEAD] [--format json,md] [--out ./report]\n  changetrace capabilities\n\nLocal mode reads immutable Git objects and does not checkout or execute repository code. Tests are discovered only.\n"); }
async function validateConfig(args: string[]): Promise<number> {
  let options: Map<string, string>;
  try { options = parseArgs(args); }
  catch (error) { process.stderr.write(`${safeError(error)}\n`); return 2; }
  const file = resolve(options.get("file") ?? ".changetrace.yml");
  try {
    const result = validateChangeTraceConfig(await readFile(file, "utf8"));
    for (const warning of result.warnings) process.stderr.write(`Warning: ${warning}\n`);
    if (result.errors.length) { for (const error of result.errors) process.stderr.write(`Error: ${error}\n`); return 2; }
    process.stdout.write(`Valid ChangeTrace configuration: ${file}\n`);
    return 0;
  } catch { process.stderr.write(`Could not read ChangeTrace configuration: ${file}\n`); return 2; }
}
function showCapabilities(): void { process.stdout.write("ChangeTrace CLI 0.1.0\nPublic github.com pull requests: supported within configured archive/file limits.\nLocal Git comparisons: supported for immutable base/head commits; working-tree changes are excluded.\nJava, TypeScript, TSX, and JavaScript syntax: parsed with bounded Tree-sitter WASM grammars.\nGraph: unique local imports and selected inheritance/call links; framework/runtime resolution remains partial.\nOpenAPI 3.0/3.1: bounded same-document comparison; external references and several compatibility rules remain partial.\nPython, AsyncAPI, migrations and repository test execution: unsupported. Candidate tests are discovered only.\n"); }

main(process.argv.slice(2)).then((code) => { process.exitCode = code; }).catch((error: unknown) => { process.stderr.write(`${safeError(error)}\n`); process.exitCode = 5; });

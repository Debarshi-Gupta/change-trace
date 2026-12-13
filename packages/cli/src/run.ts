#!/usr/bin/env node
import { mkdir, open, readFile, rename, stat, unlink } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { randomUUID } from "node:crypto";
import { normalizeRepositoryInput } from "@changetrace/github-client";
import { analyzeLocalGitComparison, analyzePublicPullRequest, parseIgnoreFile, validateChangeTraceConfig } from "@changetrace/runtime-node";
import { CAPABILITY_MATRIX, formatSafeError, toSafeError, type AnalysisReport } from "@changetrace/contracts";
import type { LocalGitAnalysisOptions, PublicAnalysisOptions } from "@changetrace/runtime-node";
import { renderMarkdown, serializeReport } from "@changetrace/reporting";
import { parseArgs, parseCliOptions, type CliOptions } from "./options.js";

export const VERSION = "0.1.0";
const MAX_CONFIG_BYTES = 64 * 1024;
const MAX_IGNORE_BYTES = 256 * 1024;

export interface CliIo { stdout: (text: string) => void; stderr: (text: string) => void; }
export interface CliDependencies {
  analyzeLocal: (localPath: string, base: string, head: string, options: LocalGitAnalysisOptions) => Promise<{ report: AnalysisReport }>;
  analyzePublic: (repository: Parameters<typeof analyzePublicPullRequest>[0], number: number, options: PublicAnalysisOptions) => Promise<{ report: AnalysisReport }>;
}
const defaultIo: CliIo = { stdout: (text) => process.stdout.write(text), stderr: (text) => process.stderr.write(text) };
const defaultDependencies: CliDependencies = { analyzeLocal: analyzeLocalGitComparison, analyzePublic: analyzePublicPullRequest };

export async function runCli(argv: string[], dependencies: CliDependencies = defaultDependencies, io: CliIo = defaultIo): Promise<number> {
  const [command, ...args] = argv;
  if (command === undefined || command === "--help" || command === "-h") { showUsage(io, 0); return 0; }
  if (command === "--version" || command === "-v") { io.stdout(`${VERSION}\n`); return 0; }
  if (command === "capabilities") { showCapabilities(io); return 0; }
  if (command === "config" && args[0] === "validate") return validateConfig(args.slice(1), io);
  if (command !== "analyze") { showUsage(io, 2); return 2; }
  return analyze(args, dependencies, io);
}

async function analyze(args: string[], dependencies: CliDependencies, io: CliIo): Promise<number> {
  let options: CliOptions;
  try { options = parseCliOptions(parseArgs(args)); }
  catch (error) { io.stderr(`${safeError(error)}\n`); return exitCodeForError(errorCode(error)); }

  let normalized: ReturnType<typeof normalizeRepositoryInput> | undefined;
  if (options.mode === "public") {
    try { normalized = normalizeRepositoryInput(options.repo!, options.pr); }
    catch (error) { io.stderr(`${safeError(error)}\n`); return 2; }
  }

  let configText: string | undefined, ignorePatterns: string[] | undefined;
  try {
    if (options.configPath !== undefined) {
      const text = await readBoundedFile(resolve(options.configPath), MAX_CONFIG_BYTES, "--config");
      const validated = validateChangeTraceConfig(text);
      if (validated.errors.length) throw Object.assign(new Error(`Invalid ChangeTrace configuration: ${validated.errors.slice(0, 3).join("; ")}`), { code: "INVALID_INPUT" });
      for (const warning of validated.warnings) if (!options.quiet) io.stderr(`Warning: ${warning}\n`);
      configText = text;
    }
    if (options.ignorePath !== undefined) ignorePatterns = parseIgnoreFile(await readBoundedFile(resolve(options.ignorePath), MAX_IGNORE_BYTES, "--ignore"));
  } catch (error) { io.stderr(`${safeError(error)}\n`); return exitCodeForError(errorCode(error)); }

  if (options.mode === "public" && options.cacheDir !== undefined && !options.quiet) io.stderr("Note: the opt-in parse cache applies to local mode only; no archive bytes are persisted.\n");

  const controller = new AbortController();
  const cancel = () => controller.abort();
  process.once("SIGINT", cancel);
  process.once("SIGTERM", cancel);
  try {
    const onProgress = (phase: string) => { if (!options.quiet) io.stderr(`[${phase}]\n`); };
    const shared = {
      signal: controller.signal,
      onProgress,
      ...(configText === undefined ? {} : { configText, configSource: "--config" }),
      ...(ignorePatterns === undefined ? {} : { ignorePatterns }),
      ...(options.languages === undefined ? {} : { languages: options.languages })
    };
    const result = options.mode === "local"
      ? await dependencies.analyzeLocal(options.local!, options.base!, options.head ?? "HEAD", { ...shared, maxFiles: options.maxFiles, maxBytes: options.maxBytes, maxDepth: options.maxDepth, ...(options.cacheDir === undefined ? {} : { cacheDir: resolve(options.cacheDir) }) })
      : await dependencies.analyzePublic(normalized!.repository, normalized!.number, { ...shared, maxFiles: options.maxFiles, maxCompressedBytes: options.maxBytes, maxImpactDepth: options.maxDepth });
    const report = result.report;
    for (const format of options.formats) {
      const path = `${resolve(options.out)}.${format}`;
      await mkdir(dirname(path), { recursive: true });
      await atomicWriteNoReplace(path, format === "md" ? renderMarkdown(report) : serializeReport(report));
      if (options.verbose) io.stderr(`Wrote ${path}\n`);
    }
    if (options.verbose) {
      io.stderr(`Base SHA: ${report.pullRequest.baseSha}\nHead SHA: ${report.pullRequest.headSha}\nChanged files: ${report.summary.changedFiles}; candidate tests: ${report.summary.candidateTests}; findings: ${report.findings.length}\n`);
    }
    io.stdout(`ChangeTrace ${report.risk.recommendation}; ${report.completeness.status.toLowerCase()} analysis; tests were not executed.\n`);
    if (options.failOn === "critical" && report.findings.some((item) => item.severity === "CRITICAL")) return 1;
    if (options.failOn === "high" && report.findings.some((item) => item.severity === "CRITICAL" || item.severity === "HIGH")) return 1;
    return 0;
  } catch (error) {
    const code = errorCode(error);
    if (controller.signal.aborted || code === "CANCELLED" || code === "ABORT_ERR") { io.stderr("Analysis cancelled. No complete report was produced.\n"); return 130; }
    io.stderr(`${safeError(error)}\n`);
    return exitCodeForError(code);
  } finally { process.removeListener("SIGINT", cancel); process.removeListener("SIGTERM", cancel); }
}

/** LLD §17.3 exit-code classification; `1` is reserved for `--fail-on` and `130` for cancellation. */
export function exitCodeForError(code: string | undefined): number {
  if (!code) return 5;
  if (code === "CANCELLED" || code === "ABORT_ERR") return 130;
  if (code.startsWith("INVALID_") || code === "OUTPUT_EXISTS") return 2;
  if (code === "ARCHIVE_TOO_LARGE" || code === "REPOSITORY_LIMIT" || code === "UNSUPPORTED_ANALYSIS") return 4;
  if (code === "INTERNAL_ERROR" || code === "PARSER_ERROR" || code === "REPORT_ERROR" || code.startsWith("GIT_TREE") || code.startsWith("GIT_DIFF") || code.startsWith("GIT_OBJECT") || code.startsWith("GIT_OUTPUT") || code.startsWith("GIT_PATH")) return 5;
  return 3;
}

function errorCode(error: unknown): string | undefined {
  return typeof error === "object" && error !== null && "code" in error ? String((error as { code: unknown }).code) : undefined;
}
function safeError(error: unknown): string { return formatSafeError(toSafeError(error, "INTERNAL_ERROR")); }

async function readBoundedFile(path: string, limit: number, flag: string): Promise<string> {
  try {
    const info = await stat(path);
    if (!info.isFile()) throw Object.assign(new Error(`${flag} must point to a regular file.`), { code: "INVALID_INPUT" });
    if (info.size > limit) throw Object.assign(new Error(`${flag} file exceeds the ${limit}-byte bound.`), { code: "INVALID_INPUT" });
    return await readFile(path, "utf8");
  } catch (error) {
    if (errorCode(error) === "INVALID_INPUT") throw error;
    throw Object.assign(new Error(`Could not read ${flag} file.`), { code: "INVALID_INPUT" });
  }
}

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
    if (error && typeof error === "object" && "code" in error && (error as NodeJS.ErrnoException).code === "EEXIST") throw Object.assign(new Error(`Report output already exists; choose a different --out prefix: ${path}`, { cause: error }), { code: "OUTPUT_EXISTS" });
    throw error;
  } finally {
    if (reservation) await reservation.close().catch(() => undefined);
    if (output) await output.close().catch(() => undefined);
    await unlink(temporary).catch(() => undefined);
    if (created) await unlink(path).catch(() => undefined);
  }
}

function showUsage(io: CliIo, code: number): void {
  const usage = "ChangeTrace\n\n  changetrace analyze --repo https://github.com/owner/repo --pr 142 [--format json,md] [--out ./report]\n  changetrace analyze --local . --base origin/main [--head HEAD] [--config .changetrace.yml] [--ignore .changetraceignore] [--languages java,typescript,javascript] [--no-cache | --cache-dir .changetrace/cache] [--verbose]\n  changetrace config validate --file .changetrace.yml\n  changetrace capabilities\n\nLocal mode reads immutable Git objects and does not checkout or execute repository code. Tests are discovered only.\n";
  (code === 0 ? io.stdout : io.stderr)(usage);
}

async function validateConfig(args: string[], io: CliIo): Promise<number> {
  let options: Map<string, string>;
  try {
    options = parseArgs(args);
    for (const name of options.keys()) if (name !== "file") throw Object.assign(new Error(`Unknown option: --${name}`), { code: "INVALID_INPUT" });
  } catch (error) { io.stderr(`${safeError(error)}\n`); return 2; }
  const file = resolve(options.get("file") ?? ".changetrace.yml");
  try {
    const text = await readBoundedFile(file, MAX_CONFIG_BYTES, "--file");
    const result = validateChangeTraceConfig(text);
    for (const warning of result.warnings) io.stderr(`Warning: ${warning}\n`);
    if (result.errors.length) { for (const error of result.errors) io.stderr(`Error: ${error}\n`); return 2; }
    io.stdout(`Valid ChangeTrace configuration: ${file}\n`);
    return 0;
  } catch { io.stderr(`Could not read ChangeTrace configuration: ${file}\n`); return 2; }
}

function showCapabilities(io: CliIo): void {
  const lines = [
    `ChangeTrace CLI ${CAPABILITY_MATRIX.engineVersion}`,
    "Supported:",
    ...CAPABILITY_MATRIX.supported.map((item) => `- ${item.title}: ${item.detail}`),
    "Explicitly unsupported:",
    ...CAPABILITY_MATRIX.unsupported.map((item) => `- ${item.name}: ${item.detail}`),
    "Limits:",
    ...CAPABILITY_MATRIX.limits.map((item) => `- ${item.name}: ${item.value}`),
    "Candidate tests are discovered only. Repository code and tests are never executed."
  ];
  io.stdout(`${lines.join("\n")}\n`);
}


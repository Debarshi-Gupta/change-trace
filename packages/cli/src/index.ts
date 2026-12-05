#!/usr/bin/env node
import { readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { normalizeRepositoryInput } from "@changetrace/github-client";
import { analyzePublicPullRequest } from "@changetrace/runtime-node";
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
  const repoInput = options.get("repo"), prInput = options.get("pr");
  if (!repoInput || !prInput) { process.stderr.write("Public analysis requires both --repo <https://github.com/owner/repo> and --pr <number>.\n"); return 2; }
  let normalized: ReturnType<typeof normalizeRepositoryInput>;
  try { normalized = normalizeRepositoryInput(repoInput, prInput); }
  catch (error) { process.stderr.write(`${safeError(error)}\n`); return 2; }
  const outPrefix = resolve(options.get("out") ?? "./changetrace-report");
  const failOn = options.get("fail-on") ?? "never";
  let maxFiles: number, maxBytes: number;
  try {
    maxFiles = parseIntegerOption(options.get("max-files"), 3_000, 1, 3_000);
    maxBytes = parseIntegerOption(options.get("max-bytes"), 100 * 1024 * 1024, 1, 1024 * 1024 * 1024);
  } catch (error) { process.stderr.write(`${safeError(error)}\n`); return 2; }
  try {
    const { report } = await analyzePublicPullRequest(normalized.repository, normalized.number, { maxFiles, maxCompressedBytes: maxBytes, onProgress: (phase) => { if (!options.has("quiet")) process.stderr.write(`[${phase}]\n`); } });
    for (const format of formats) {
      const path = `${outPrefix}.${format === "md" ? "md" : "json"}`;
      await writeFile(path, format === "md" ? renderMarkdown(report) : serializeReport(report), { encoding: "utf8", mode: 0o600 });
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
    process.stderr.write(`${code}: ${safeError(error)}\n`);
    return code === "ARCHIVE_TOO_LARGE" || code === "PR_FILE_LIST_INCOMPLETE" ? 4 : code === "INVALID_REPOSITORY_URL" || code === "INVALID_PR_NUMBER" ? 2 : 3;
  }
}

function safeError(error: unknown): string { return error instanceof Error ? error.message.replace(/[\r\n\t]/g, " ").slice(0, 400) : "Unexpected error."; }
function showUsage(): void { process.stdout.write("ChangeTrace\n\n  changetrace analyze --repo https://github.com/owner/repo --pr 142 [--format json,md] [--out ./report]\n  changetrace capabilities\n\nTests are discovered only; ChangeTrace never executes repository code or tests.\n"); }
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
function showCapabilities(): void { process.stdout.write("ChangeTrace CLI 0.1.0\nPublic github.com pull requests: supported within configured archive/file limits.\nJava, TypeScript, TSX, and JavaScript syntax: parsed with bounded Tree-sitter WASM grammars.\nGraph: unique local imports and explicit inheritance/implementation links; runtime/framework resolution is unsupported.\nOpenAPI 3.0/3.1: bounded same-document comparison; external references and several compatibility rules remain partial.\nPython, AsyncAPI, migrations and repository test execution: unsupported. Candidate tests are discovered only.\nLocal Git checkout mode: not yet available.\n"); }

main(process.argv.slice(2)).then((code) => { process.exitCode = code; }).catch((error: unknown) => { process.stderr.write(`${safeError(error)}\n`); process.exitCode = 5; });

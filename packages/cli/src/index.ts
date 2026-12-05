#!/usr/bin/env node
import { writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { normalizeRepositoryInput, ChangeTraceInputError } from "@changetrace/github-client";
import { analyzePublicPullRequest } from "@changetrace/runtime-node";
import { renderMarkdown, serializeReport } from "@changetrace/reporting";

const VERSION = "0.1.0";
type Severity = "critical" | "high" | "never";

async function main(argv: string[]): Promise<number> {
  const [command, ...args] = argv;
  if (command === "--version" || command === "-v") { process.stdout.write(`${VERSION}\n`); return 0; }
  if (command === "capabilities") { showCapabilities(); return 0; }
  if (command === "config" && args[0] === "validate") { process.stderr.write("Declarative config validation is not implemented in this build.\n"); return 4; }
  if (command !== "analyze") { showUsage(); return 2; }
  let options: Map<string, string>;
  try { options = parseArgs(args); }
  catch (error) { process.stderr.write(`${safeError(error)}\n`); return 2; }
  const formats = (options.get("format") ?? "json,md").split(",").map((item) => item.trim()).filter(Boolean);
  if (!formats.length || formats.some((format) => format !== "json" && format !== "md")) { process.stderr.write("--format accepts json, md, or json,md.\n"); return 2; }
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

function parseArgs(args: string[]): Map<string, string> {
  const result = new Map<string, string>();
  for (let index = 0; index < args.length; index++) {
    const arg = args[index]!;
    if (arg === "--no-cache" || arg === "--quiet" || arg === "--verbose") { result.set(arg.slice(2), "true"); continue; }
    if (!arg.startsWith("--")) continue;
    const value = args[index + 1];
    if (!value || value.startsWith("--")) throw new ChangeTraceInputError("INVALID_INPUT", `Missing value for ${arg}.`);
    result.set(arg.slice(2), value); index++;
  }
  return result;
}
function parseIntegerOption(value: string | undefined, fallback: number, min: number, max: number): number {
  if (value === undefined) return fallback;
  if (!/^\d+$/.test(value)) throw new ChangeTraceInputError("INVALID_INPUT", "Numeric limit flags must be whole numbers.");
  const parsed = Number(value);
  if (!Number.isSafeInteger(parsed) || parsed < min || parsed > max) throw new ChangeTraceInputError("INVALID_INPUT", `Numeric limit must be between ${min} and ${max}.`);
  return parsed;
}
function safeError(error: unknown): string { return error instanceof Error ? error.message.replace(/[\r\n\t]/g, " ").slice(0, 400) : "Unexpected error."; }
function showUsage(): void { process.stdout.write("ChangeTrace\n\n  changetrace analyze --repo https://github.com/owner/repo --pr 142 [--format json,md] [--out ./report]\n  changetrace capabilities\n\nTests are discovered only; ChangeTrace never executes repository code or tests.\n"); }
function showCapabilities(): void { process.stdout.write("ChangeTrace CLI 0.1.0\nPublic github.com pull requests: supported within configured archive/file limits.\nReports: versioned JSON and Markdown.\nOpenAPI 3.0/3.1: bounded local document comparison.\nJava/TypeScript syntax graph: not available in this build; changed source is reported as UNKNOWN.\nTests: candidate discovery only; never executed.\n"); }

main(process.argv.slice(2)).then((code) => { process.exitCode = code; }).catch((error: unknown) => { process.stderr.write(`${safeError(error)}\n`); process.exitCode = 5; });

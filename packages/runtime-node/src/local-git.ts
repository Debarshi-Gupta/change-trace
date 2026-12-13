import { spawn, type ChildProcessWithoutNullStreams } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdir, readFile, rename, stat, writeFile } from "node:fs/promises";
import { basename, dirname, resolve } from "node:path";
import { analyzeSnapshots, type ChangedFileInput } from "@changetrace/analysis-core";
import type { PullRequestMeta, RepositoryRef } from "@changetrace/contracts";
import { TREE_SITTER_GRAMMAR_VERSIONS, TREE_SITTER_RUNTIME_VERSION, type ParsedSourceFile } from "@changetrace/parser-adapters";
import { detectLanguage, parseSourcesInNodeWithStats } from "@changetrace/parser-adapters/node";
import type { Snapshot } from "@changetrace/runtime-browser";
import { filterChangedFiles, isExcludedSourcePath, isIgnoredPath as matchesIgnorePattern, selectionFrom, type AnalysisLanguage } from "./selection.js";

const MAX_FILES = 50_000;
const MAX_BYTES = 1024 * 1024 * 1024;
const MAX_FILE_BYTES = 512 * 1024;
const DEFAULT_FILES = 10_000;
const DEFAULT_BYTES = 250 * 1024 * 1024;
const SELECTED_FILE = /\.(?:java|ts|tsx|js|jsx|mjs|cjs|json|ya?ml|xml|gradle|kts|properties|sql|openapi)$/i;
const SPECIAL_FILE = /(^|\/)(?:pom\.xml|package\.json|pnpm-workspace\.yaml|docker-compose\.ya?ml|CODEOWNERS|\.changetrace\.yml)$/i;

export interface LocalGitAnalysisOptions {
  maxFiles?: number;
  maxBytes?: number;
  maxDepth?: number;
  signal?: AbortSignal;
  onProgress?: (phase: string) => void;
  /** Explicit configuration text; overrides the snapshot `.changetrace.yml` for boundary detection. */
  configText?: string;
  configSource?: string;
  /** Additional bounded ignore patterns and a source-language allow-list. */
  ignorePatterns?: readonly string[];
  languages?: readonly AnalysisLanguage[];
  /** Opt-in local parse cache; parsed syntax facts only, never raw source. */
  cacheDir?: string;
}
export interface LocalGitAnalysisResult { report: ReturnType<typeof analyzeSnapshots>; base: Snapshot; head: Snapshot; }
interface TreeEntry { mode: string; type: string; oid: string; path: string; }

/** Analyze immutable Git objects without checking out files or invoking repository-defined filters. */
export async function analyzeLocalGitComparison(localPath: string, baseRef: string, headRef = "HEAD", options: LocalGitAnalysisOptions = {}): Promise<LocalGitAnalysisResult> {
  const maxFiles = boundedLimit(options.maxFiles, DEFAULT_FILES, 1, MAX_FILES, "--max-files");
  const maxBytes = boundedLimit(options.maxBytes, DEFAULT_BYTES, 1, MAX_BYTES, "--max-bytes");
  const cwd = resolve(localPath);
  if (!baseRef || !headRef || baseRef.length > 512 || headRef.length > 512 || baseRef.includes("\0") || headRef.includes("\0")) throw coded("INVALID_INPUT", "Base and head must be valid local Git revision names.");
  if (options.cacheDir !== undefined && (!options.cacheDir || options.cacheDir.length > 4_096 || options.cacheDir.includes("\0"))) throw coded("INVALID_INPUT", "--cache-dir must be a non-empty local path.");
  const selection = selectionFrom(options);
  let patchIncomplete = false;
  const timer = localPhaseTimer();

  options.onProgress?.("resolve_repository");
  const root = (await gitText(cwd, ["rev-parse", "--show-toplevel"], options.signal)).trim();
  const baseSha = await resolveCommit(root, baseRef, options.signal);
  const headSha = await resolveCommit(root, headRef, options.signal);
  timer.lap("resolve_repository");
  options.onProgress?.("list_base");
  const base = await readSnapshot(root, baseSha, maxFiles, maxBytes, selection, options.signal);
  timer.lap("list_base");
  let head: Snapshot, changedFiles: ChangedFileInput[];
  if (headSha === baseSha) { head = base; changedFiles = []; }
  else {
    options.onProgress?.("list_head");
    head = await readSnapshot(root, headSha, maxFiles, maxBytes, selection, options.signal);
    timer.lap("list_head");
    options.onProgress?.("diff");
    const diff = await readDiff(root, baseSha, headSha, options.signal);
    const filtered = filterChangedFiles(diff.files, selection);
    changedFiles = filtered.files;
    patchIncomplete = diff.patchIncomplete;
    if (filtered.skipped.length) head = { ...head, skipped: [...head.skipped, ...filtered.skipped] };
    timer.lap("diff");
  }
  const changedPaths = changedFiles.flatMap((file) => (file.previous_filename ? [file.filename, file.previous_filename] : [file.filename]));
  options.onProgress?.("parse_base");
  const parsedBase = await parseWithCache(base, options, changedPaths);
  timer.lap("parse_base");
  if (headSha !== baseSha) options.onProgress?.("parse_head");
  const parsedHead = headSha === baseSha ? parsedBase : await parseWithCache(head, options, changedPaths);
  timer.lap("parse_head");
  const repoName = safeRepoName(basename(root));
  const localUrl = `https://local.invalid/${repoName}`;
  const repository: RepositoryRef = { host: "local", owner: "local", name: repoName, canonicalUrl: localUrl };
  const pullRequest: PullRequestMeta = {
    number: 1, title: `Local comparison ${baseSha.slice(0, 12)}...${headSha.slice(0, 12)}`, state: "open", draft: false, merged: false,
    htmlUrl: `${localUrl}/compare/${baseSha}...${headSha}`, baseSha, headSha, baseRef, headRef,
    baseRepository: `local/${repoName}`, headRepository: `local/${repoName}`, isFork: false, updatedAt: new Date().toISOString()
  };
  options.onProgress?.("analyze");
  const report = analyzeSnapshots({ repository, pullRequest, changedFiles, base, head, parsedBase: parsedBase.parsed, parsedHead: parsedHead.parsed, sourceKind: "local", parseSkipped: parsedBase.skippedByCap + parsedHead.skippedByCap, parseCandidates: base.files.filter((file) => detectLanguage(file.path)).length + head.files.filter((file) => detectLanguage(file.path)).length, patchIncomplete, durationsMs: timer.durationsMs, ...(options.maxDepth === undefined ? {} : { maxImpactDepth: options.maxDepth }), ...(options.configText === undefined ? {} : { configOverride: { text: options.configText, source: options.configSource ?? "--config" } }) });
  return { report, base, head };
}

/** Wall-clock phase durations for local diagnostics; the analysis phase is measured by the engine. */
function localPhaseTimer(): { durationsMs: Record<string, number>; lap: (phase: string) => void } {
  const durationsMs: Record<string, number> = {};
  let mark = performance.now();
  return { durationsMs, lap(phase) { const now = performance.now(); durationsMs[phase] = Math.max(0, Math.round(now - mark)); mark = now; } };
}

async function resolveCommit(cwd: string, revision: string, signal?: AbortSignal): Promise<string> {
  let output: string;
  try { output = (await gitText(cwd, ["rev-parse", "--verify", "--end-of-options", `${revision}^{commit}`], signal)).trim(); }
  catch (error) {
    if (signal?.aborted) throw coded("CANCELLED", "Analysis was cancelled.");
    throw Object.assign(coded("INVALID_REVISION", "The requested base/head revision is not available as a local commit. Confirm the ref exists locally; shallow history may need to be fetched by the repository owner."), { cause: error });
  }
  if (!/^[a-f0-9]{40}$/i.test(output)) throw coded("INVALID_REVISION", "Git did not resolve the requested revision to a full commit SHA.");
  return output.toLowerCase();
}

async function readSnapshot(cwd: string, sha: string, maxFiles: number, maxBytes: number, selection: ReturnType<typeof selectionFrom>, signal?: AbortSignal): Promise<Snapshot> {
  const treeOutput = await gitBytes(cwd, ["ls-tree", "-r", "-z", "--full-tree", sha], 64 * 1024 * 1024, signal);
  const entries: TreeEntry[] = [];
  const skipped: Snapshot["skipped"] = [];
  for (const record of splitNul(treeOutput)) {
    const tab = record.indexOf(9);
    if (tab < 0) throw coded("GIT_TREE_INVALID", "Git returned an invalid tree entry.");
    const [mode = "", type = "", oid = ""] = new TextDecoder().decode(record.subarray(0, tab)).split(" ");
    const path = decodePath(record.subarray(tab + 1));
    if (mode === "160000" || mode === "120000") { skipped.push({ path, reason: mode === "160000" ? "submodule_not_hydrated" : "symlink_not_followed" }); continue; }
    if (isIgnoredPath(path)) { skipped.push({ path, reason: "generated_or_dependency_path" }); continue; }
    if (selection.ignorePatterns?.length && matchesIgnorePattern(path, selection.ignorePatterns)) { skipped.push({ path, reason: "ignored_by_cli_pattern" }); continue; }
    if (isExcludedSourcePath(path, selection.languages)) { skipped.push({ path, reason: "excluded_by_language_selection" }); continue; }
    if (type !== "blob" || !isSelected(path)) continue;
    entries.push({ mode, type, oid, path });
    if (entries.length > maxFiles) throw coded("REPOSITORY_LIMIT", `Selected files exceed --max-files (${maxFiles}).`);
  }
  const objectSizes = entries.length ? parseBatchCheck(await catBatchCheck(cwd, entries.map((entry) => entry.oid), signal), entries) : [];
  const fetchable: TreeEntry[] = [];
  let selectedBytes = 0;
  for (let index = 0; index < entries.length; index++) {
    const entry = entries[index]!, size = objectSizes[index]!;
    if (size > MAX_FILE_BYTES) { skipped.push({ path: entry.path, reason: "source_file_too_large" }); continue; }
    selectedBytes += size;
    if (selectedBytes > maxBytes) throw coded("REPOSITORY_LIMIT", `Selected content exceeds --max-bytes (${maxBytes}).`);
    fetchable.push(entry);
  }
  const objectOutput = fetchable.length ? await catBatch(cwd, fetchable.map((entry) => entry.oid), selectedBytes + fetchable.length * 128, signal) : Buffer.alloc(0);
  const objects = parseBatch(objectOutput, fetchable);
  const files: Snapshot["files"] = [];
  for (let index = 0; index < fetchable.length; index++) {
    const entry = fetchable[index]!, bytes = objects[index]!;
    if (looksBinary(bytes)) { skipped.push({ path: entry.path, reason: "binary_file" }); continue; }
    if (isLfsPointer(bytes)) { skipped.push({ path: entry.path, reason: "lfs_pointer_not_hydrated" }); continue; }
    files.push({ path: entry.path, bytes, sha256: createHash("sha256").update(bytes).digest("hex") });
  }
  files.sort((a, b) => a.path.localeCompare(b.path));
  skipped.sort((a, b) => a.path.localeCompare(b.path));
  return { sha, files, skipped, stats: { compressedBytes: 0, entries: entries.length, expandedBytes: selectedBytes, selectedBytes, selectedFiles: files.length } };
}

interface LocalDiffResult { files: ChangedFileInput[]; patchIncomplete: boolean; }

async function readDiff(cwd: string, baseSha: string, headSha: string, signal?: AbortSignal): Promise<LocalDiffResult> {
  const statusOutput = await gitBytes(cwd, ["diff", "--name-status", "-z", "-M", "--no-ext-diff", "--no-textconv", baseSha, headSha], 32 * 1024 * 1024, signal);
  const numstatOutput = await gitBytes(cwd, ["diff", "--numstat", "-z", "-M", "--no-ext-diff", "--no-textconv", baseSha, headSha], 32 * 1024 * 1024, signal);
  const numstat = parseNumstat(numstatOutput);
  const fields = splitNul(statusOutput).map(decodePath);
  const changes: ChangedFileInput[] = [];
  for (let index = 0; index < fields.length;) {
    const status = fields[index++] ?? "";
    if (status.startsWith("R") || status.startsWith("C")) {
      const oldPath = fields[index++], newPath = fields[index++];
      if (!oldPath || !newPath) throw coded("GIT_DIFF_INVALID", "Git returned an incomplete rename record.");
      const counts = numstat.get(newPath) ?? { additions: 0, deletions: 0 };
      changes.push({ filename: newPath, previous_filename: oldPath, status: status.startsWith("R") ? "renamed" : "added", ...counts, changes: counts.additions + counts.deletions });
    } else {
      const path = fields[index++];
      if (!path) throw coded("GIT_DIFF_INVALID", "Git returned an incomplete change record.");
      const normalized = status === "A" ? "added" : status === "D" ? "removed" : "modified";
      const counts = numstat.get(path) ?? { additions: 0, deletions: 0 };
      changes.push({ filename: path, status: normalized, ...counts, changes: counts.additions + counts.deletions });
    }
  }
  // Patches are optional enrichment for local coverage mapping; counts above are always complete.
  const MAX_PATCH_FILES = 200, MAX_PATCH_BYTES = 4 * 1024 * 1024, MAX_PATCH_FILE_BYTES = 256 * 1024;
  let patchBudget = MAX_PATCH_BYTES, patchFiles = MAX_PATCH_FILES, patchIncomplete = false;
  for (const change of changes.sort((a, b) => a.filename.localeCompare(b.filename))) {
    if (!patchBudget || patchFiles <= 0) { patchIncomplete = true; break; }
    patchFiles--;
    try {
      const output = await gitBytes(cwd, ["diff", "--patch", "--unified=3", "-M", "--no-ext-diff", "--no-textconv", baseSha, headSha, "--", change.filename], Math.min(MAX_PATCH_FILE_BYTES, patchBudget), signal);
      if (output.byteLength) { change.patch = new TextDecoder("utf-8", { fatal: false }).decode(output); patchBudget -= output.byteLength; }
    } catch (error) {
      if (!(error && typeof error === "object" && "code" in error && (error as { code?: string }).code === "REPOSITORY_LIMIT")) throw error;
      patchIncomplete = true;
    }
  }
  return { files: changes.sort((a, b) => a.filename.localeCompare(b.filename)), patchIncomplete };
}

function parseNumstat(output: Buffer): Map<string, { additions: number; deletions: number }> {
  const fields = splitNul(output).map(decodePath);
  const counts = new Map<string, { additions: number; deletions: number }>();
  for (let index = 0; index < fields.length;) {
    const record = fields[index++] ?? "";
    const [added = "0", deleted = "0", path = ""] = record.split("\t");
    const additions = added === "-" ? 0 : Number(added), deletions = deleted === "-" ? 0 : Number(deleted);
    if (!Number.isSafeInteger(additions) || !Number.isSafeInteger(deletions) || additions < 0 || deletions < 0) throw coded("GIT_DIFF_INVALID", "Git returned an invalid numstat record.");
    if (path) counts.set(path, { additions, deletions });
    else {
      const oldPath = fields[index++], newPath = fields[index++];
      if (!oldPath || !newPath) throw coded("GIT_DIFF_INVALID", "Git returned an incomplete rename numstat record.");
      counts.set(newPath, { additions, deletions });
    }
  }
  return counts;
}

async function gitText(cwd: string, args: string[], signal?: AbortSignal): Promise<string> { return new TextDecoder("utf-8", { fatal: true }).decode(await gitBytes(cwd, args, 4 * 1024 * 1024, signal)); }
function gitBytes(cwd: string, args: string[], maxOutputBytes: number, signal?: AbortSignal): Promise<Buffer> {
  return runGit(cwd, args, maxOutputBytes, signal, (child) => { child.stdin.end(); });
}
function catBatch(cwd: string, oids: string[], maxOutputBytes: number, signal?: AbortSignal): Promise<Buffer> {
  return runGit(cwd, ["cat-file", "--batch"], maxOutputBytes, signal, (child) => { child.stdin.end(`${oids.join("\n")}\n`); });
}
function runGit(cwd: string, args: string[], maxOutputBytes: number, signal: AbortSignal | undefined, sendInput: (child: ChildProcessWithoutNullStreams) => void): Promise<Buffer> {
  return new Promise((resolvePromise, reject) => {
    if (signal?.aborted) { reject(coded("CANCELLED", "Analysis was cancelled.")); return; }
    const child = spawn("git", ["-c", "core.quotepath=false", "-c", "core.pager=cat", ...args], {
      cwd, shell: false, windowsHide: true, signal,
      env: { PATH: process.env.PATH ?? "", ...(process.env.SystemRoot ? { SystemRoot: process.env.SystemRoot } : {}), GIT_CONFIG_NOSYSTEM: "1", GIT_CONFIG_GLOBAL: process.platform === "win32" ? "NUL" : "/dev/null", GIT_ATTR_NOSYSTEM: "1", GIT_OPTIONAL_LOCKS: "0", GIT_TERMINAL_PROMPT: "0" },
      stdio: ["pipe", "pipe", "pipe"]
    });
    const chunks: Buffer[] = [], errors: Buffer[] = [];
    let total = 0, settled = false;
    const finishError = (error: Error) => { if (settled) return; settled = true; reject(error); };
    child.stdout.on("data", (chunk: Buffer) => { total += chunk.byteLength; if (total > maxOutputBytes) { child.kill(); finishError(coded("REPOSITORY_LIMIT", "Git output exceeded the configured safety bound.")); return; } chunks.push(chunk); });
    child.stderr.on("data", (chunk: Buffer) => { if (Buffer.concat(errors).byteLength < 4096) errors.push(chunk.subarray(0, 4096)); });
    child.on("error", (error) => finishError(signal?.aborted ? coded("CANCELLED", "Analysis was cancelled.") : coded("GIT_UNAVAILABLE", `Could not start Git: ${error.message}`)));
    child.on("close", (code) => {
      if (settled) return;
      if (signal?.aborted) { finishError(coded("CANCELLED", "Analysis was cancelled.")); return; }
      if (code !== 0) { const detail = Buffer.concat(errors).toString("utf8").replace(/[\r\n\t]/g, " ").slice(0, 400); finishError(coded("GIT_COMMAND_FAILED", detail || `Git exited with code ${code}.`)); return; }
      settled = true; resolvePromise(Buffer.concat(chunks, total));
    });
    try { sendInput(child); } catch (error) { child.kill(); finishError(error instanceof Error ? error : new Error("Could not send Git input.")); }
  });
}

function catBatchCheck(cwd: string, oids: string[], signal?: AbortSignal): Promise<Buffer> {
  return runGit(cwd, ["cat-file", "--batch-check"], Math.max(4 * 1024, oids.length * 96), signal, (child) => { child.stdin.end(`${oids.join("\n")}\n`); });
}

function parseBatchCheck(output: Buffer, entries: TreeEntry[]): number[] {
  const sizes: number[] = [];
  let offset = 0;
  for (let index = 0; index < entries.length; index++) {
    const lineEnd = output.indexOf(10, offset);
    if (lineEnd < 0) throw coded("GIT_OBJECT_INVALID", "Git returned a truncated object header.");
    const header = output.subarray(offset, lineEnd).toString("ascii").split(" ");
    const entry = entries[index]!, size = Number(header[2]);
    if (header[0] !== entry.oid || header[1] !== "blob" || !Number.isSafeInteger(size) || size < 0) throw coded("GIT_OBJECT_INVALID", "Git returned an unexpected object for the selected tree.");
    sizes.push(size);
    offset = lineEnd + 1;
  }
  if (offset !== output.length) throw coded("GIT_OBJECT_INVALID", "Git returned trailing object metadata.");
  return sizes;
}

function parseBatch(output: Buffer, entries: TreeEntry[]): Buffer[] {
  const result: Buffer[] = [];
  let offset = 0;
  for (let index = 0; index < entries.length; index++) {
    const lineEnd = output.indexOf(10, offset);
    if (lineEnd < 0) throw coded("GIT_OBJECT_INVALID", "Git returned a truncated object header.");
    const header = output.subarray(offset, lineEnd).toString("ascii").split(" ");
    const entry = entries[index]!, size = Number(header[2]);
    if (header[0] !== entry.oid || header[1] !== "blob" || !Number.isSafeInteger(size) || size < 0) throw coded("GIT_OBJECT_INVALID", "Git returned an unexpected object for the selected tree.");
    const start = lineEnd + 1, end = start + size;
    if (end >= output.length || output[end] !== 10) throw coded("GIT_OBJECT_INVALID", "Git returned a truncated blob object.");
    result.push(output.subarray(start, end));
    offset = end + 1;
  }
  if (offset !== output.length) throw coded("GIT_OBJECT_INVALID", "Git returned trailing object data.");
  return result;
}
function splitNul(bytes: Uint8Array): Uint8Array[] { const out: Uint8Array[] = []; let start = 0; for (let i = 0; i < bytes.length; i++) if (bytes[i] === 0) { out.push(bytes.subarray(start, i)); start = i + 1; } if (start !== bytes.length) throw coded("GIT_OUTPUT_INVALID", "Git returned a truncated NUL-delimited record."); return out; }
function decodePath(bytes: Uint8Array): string { try { const path = new TextDecoder("utf-8", { fatal: true }).decode(bytes); if (!path || path.startsWith("/") || path.includes("\\") || path.split("/").some((part) => !part || part === "." || part === "..")) throw new Error(); return path; } catch { throw coded("GIT_PATH_INVALID", "Repository contains a path that cannot be safely represented as UTF-8 POSIX segments."); } }
function isSelected(path: string): boolean { return isCoverageReportPath(path) || SELECTED_FILE.test(path) || SPECIAL_FILE.test(path); }
function isCoverageReportPath(path: string): boolean { return /(^|\/)lcov\.info$/i.test(path) || /(^|\/)jacoco(?:-report)?\.xml$/i.test(path); }
function isIgnoredPath(path: string): boolean { return !isCoverageReportPath(path) && (/((^|\/)(?:node_modules|vendor|target|dist|build|coverage)(?:\/|$))/i.test(path) || /\.(?:min\.(?:js|css)|map)$/i.test(path)); }
function looksBinary(bytes: Uint8Array): boolean { if (bytes.includes(0)) return true; try { new TextDecoder("utf-8", { fatal: true }).decode(bytes); return false; } catch { return true; } }
function isLfsPointer(bytes: Uint8Array): boolean { return bytes.byteLength < 1024 && new TextDecoder().decode(bytes).startsWith("version https://git-lfs.github.com/spec/v1\n"); }
async function parseWithCache(snapshot: Snapshot, options: LocalGitAnalysisOptions, priorityPaths: readonly string[] = []): Promise<{ parsed: ParsedSourceFile[]; skippedByCap: number }> {
  const candidates = snapshot.files.filter((file) => detectLanguage(file.path)).length;
  const cacheDir = options.cacheDir;
  if (!cacheDir) {
    const result = await parseSourcesInNodeWithStats(snapshot.files, snapshot.sha, 10_000, options.signal, priorityPaths);
    return { parsed: result.parsed, skippedByCap: result.skippedByCap };
  }
  const fingerprint = createHash("sha256").update([snapshot.sha, TREE_SITTER_RUNTIME_VERSION, JSON.stringify(TREE_SITTER_GRAMMAR_VERSIONS), ...snapshot.files.map((file) => `${file.path}:${file.sha256}`)].join("\n")).digest("hex").slice(0, 32);
  const cachePath = resolve(cacheDir, "parsed", `${snapshot.sha}-${fingerprint}.json`);
  try {
    const info = await stat(cachePath);
    if (info.size <= 64 * 1024 * 1024) {
      const cached: unknown = JSON.parse(await readFile(cachePath, "utf8"));
      if (isParsedCache(cached, snapshot)) return { parsed: cached, skippedByCap: Math.max(0, candidates - cached.length) };
    }
  } catch { /* optional cache miss or unreadable entry; reparse */ }
  const result = await parseSourcesInNodeWithStats(snapshot.files, snapshot.sha, 10_000, options.signal, priorityPaths);
  try {
    await mkdir(dirname(cachePath), { recursive: true });
    const temporary = `${cachePath}.${process.pid}.tmp`;
    await writeFile(temporary, JSON.stringify(result.parsed), { encoding: "utf8", mode: 0o600 });
    await rename(temporary, cachePath);
  } catch { /* the cache is best-effort; analysis already succeeded */ }
  return { parsed: result.parsed, skippedByCap: result.skippedByCap };
}

function isParsedCache(value: unknown, snapshot: Snapshot): value is ParsedSourceFile[] {
  if (!Array.isArray(value) || value.length > 10_000) return false;
  return value.every((item) => {
    if (!item || typeof item !== "object") return false;
    const parsed = item as Partial<ParsedSourceFile>;
    return typeof parsed.path === "string" && parsed.snapshotSha === snapshot.sha && Array.isArray(parsed.declarations) && Array.isArray(parsed.imports) && Array.isArray(parsed.references) && Array.isArray(parsed.diagnostics) && typeof parsed.nodeCount === "number";
  });
}

function boundedLimit(value: number | undefined, fallback: number, min: number, max: number, name: string): number { const result = value ?? fallback; if (!Number.isSafeInteger(result) || result < min || result > max) throw coded("INVALID_INPUT", `${name} must be between ${min} and ${max}.`); return result; }
function safeRepoName(value: string): string { const name = value.replace(/[^A-Za-z0-9_.-]/g, "-").replace(/^[.-]+|[.-]+$/g, "").slice(0, 80); return name || "repository"; }
function coded(code: string, message: string): Error & { code: string } { return Object.assign(new Error(message), { code }); }

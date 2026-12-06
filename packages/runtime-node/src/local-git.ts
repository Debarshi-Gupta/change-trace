import { spawn, type ChildProcessWithoutNullStreams } from "node:child_process";
import { createHash } from "node:crypto";
import { basename, resolve } from "node:path";
import { analyzeSnapshots, type ChangedFileInput } from "@changetrace/analysis-core";
import type { PullRequestMeta, RepositoryRef } from "@changetrace/contracts";
import { parseSourcesInNode } from "@changetrace/parser-adapters/node";
import type { Snapshot } from "@changetrace/runtime-browser";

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
}
export interface LocalGitAnalysisResult { report: ReturnType<typeof analyzeSnapshots>; base: Snapshot; head: Snapshot; }
interface TreeEntry { mode: string; type: string; oid: string; path: string; }

/** Analyze immutable Git objects without checking out files or invoking repository-defined filters. */
export async function analyzeLocalGitComparison(localPath: string, baseRef: string, headRef = "HEAD", options: LocalGitAnalysisOptions = {}): Promise<LocalGitAnalysisResult> {
  const maxFiles = boundedLimit(options.maxFiles, DEFAULT_FILES, 1, MAX_FILES, "--max-files");
  const maxBytes = boundedLimit(options.maxBytes, DEFAULT_BYTES, 1, MAX_BYTES, "--max-bytes");
  const cwd = resolve(localPath);
  if (!baseRef || !headRef || baseRef.length > 512 || headRef.length > 512 || baseRef.includes("\0") || headRef.includes("\0")) throw coded("INVALID_INPUT", "Base and head must be valid local Git revision names.");

  options.onProgress?.("resolve_repository");
  const root = (await gitText(cwd, ["rev-parse", "--show-toplevel"], options.signal)).trim();
  const baseSha = await resolveCommit(root, baseRef, options.signal);
  const headSha = await resolveCommit(root, headRef, options.signal);
  options.onProgress?.("list_base");
  const base = await readSnapshot(root, baseSha, maxFiles, maxBytes, options.signal);
  let head: Snapshot, changedFiles: ChangedFileInput[];
  if (headSha === baseSha) { head = base; changedFiles = []; }
  else {
    options.onProgress?.("list_head");
    head = await readSnapshot(root, headSha, maxFiles, maxBytes, options.signal);
    options.onProgress?.("diff");
    changedFiles = await readDiff(root, baseSha, headSha, options.signal);
  }
  options.onProgress?.("parse_base");
  const parsedBase = await parseSourcesInNode(base.files, base.sha, 10_000, options.signal);
  if (headSha !== baseSha) options.onProgress?.("parse_head");
  const parsedHead = headSha === baseSha ? parsedBase : await parseSourcesInNode(head.files, head.sha, 10_000, options.signal);
  const repoName = safeRepoName(basename(root));
  const localUrl = `https://local.invalid/${repoName}`;
  const repository: RepositoryRef = { host: "local", owner: "local", name: repoName, canonicalUrl: localUrl };
  const pullRequest: PullRequestMeta = {
    number: 1, title: `Local comparison ${baseSha.slice(0, 12)}...${headSha.slice(0, 12)}`, state: "open", draft: false, merged: false,
    htmlUrl: `${localUrl}/compare/${baseSha}...${headSha}`, baseSha, headSha, baseRef, headRef,
    baseRepository: `local/${repoName}`, headRepository: `local/${repoName}`, isFork: false, updatedAt: new Date().toISOString()
  };
  options.onProgress?.("analyze");
  const report = analyzeSnapshots({ repository, pullRequest, changedFiles, base, head, parsedBase, parsedHead, sourceKind: "local", ...(options.maxDepth === undefined ? {} : { maxImpactDepth: options.maxDepth }) });
  return { report, base, head };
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

async function readSnapshot(cwd: string, sha: string, maxFiles: number, maxBytes: number, signal?: AbortSignal): Promise<Snapshot> {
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
    if (type !== "blob" || !isSelected(path)) continue;
    entries.push({ mode, type, oid, path });
    if (entries.length > maxFiles) throw coded("REPOSITORY_LIMIT", `Selected files exceed --max-files (${maxFiles}).`);
  }
  const objectOutput = entries.length ? await catBatch(cwd, entries.map((entry) => entry.oid), maxBytes + entries.length * 128, signal) : Buffer.alloc(0);
  const objects = parseBatch(objectOutput, entries, maxBytes);
  const files: Snapshot["files"] = [];
  let selectedBytes = 0;
  for (let index = 0; index < entries.length; index++) {
    const entry = entries[index]!, bytes = objects[index]!;
    if (bytes.byteLength > MAX_FILE_BYTES) { skipped.push({ path: entry.path, reason: "source_file_too_large" }); continue; }
    selectedBytes += bytes.byteLength;
    if (selectedBytes > maxBytes) throw coded("REPOSITORY_LIMIT", `Selected content exceeds --max-bytes (${maxBytes}).`);
    if (looksBinary(bytes)) { skipped.push({ path: entry.path, reason: "binary_file" }); continue; }
    if (isLfsPointer(bytes)) { skipped.push({ path: entry.path, reason: "lfs_pointer_not_hydrated" }); continue; }
    files.push({ path: entry.path, bytes, sha256: createHash("sha256").update(bytes).digest("hex") });
  }
  files.sort((a, b) => a.path.localeCompare(b.path));
  skipped.sort((a, b) => a.path.localeCompare(b.path));
  return { sha, files, skipped, stats: { compressedBytes: 0, entries: entries.length, expandedBytes: selectedBytes, selectedBytes, selectedFiles: files.length } };
}

async function readDiff(cwd: string, baseSha: string, headSha: string, signal?: AbortSignal): Promise<ChangedFileInput[]> {
  const output = await gitBytes(cwd, ["diff", "--name-status", "-z", "-M", "--no-ext-diff", "--no-textconv", baseSha, headSha], 32 * 1024 * 1024, signal);
  const fields = splitNul(output).map(decodePath);
  const changes: ChangedFileInput[] = [];
  for (let index = 0; index < fields.length;) {
    const status = fields[index++] ?? "";
    if (status.startsWith("R") || status.startsWith("C")) {
      const oldPath = fields[index++], newPath = fields[index++];
      if (!oldPath || !newPath) throw coded("GIT_DIFF_INVALID", "Git returned an incomplete rename record.");
      changes.push({ filename: newPath, previous_filename: oldPath, status: status.startsWith("R") ? "renamed" : "added", additions: 0, deletions: 0, changes: 0 });
    } else {
      const path = fields[index++];
      if (!path) throw coded("GIT_DIFF_INVALID", "Git returned an incomplete change record.");
      const normalized = status === "A" ? "added" : status === "D" ? "removed" : "modified";
      changes.push({ filename: path, status: normalized, additions: 0, deletions: 0, changes: 0 });
    }
  }
  return changes;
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

function parseBatch(output: Buffer, entries: TreeEntry[], maxBytes: number): Buffer[] {
  const result: Buffer[] = [];
  let offset = 0, total = 0;
  for (let index = 0; index < entries.length; index++) {
    const lineEnd = output.indexOf(10, offset);
    if (lineEnd < 0) throw coded("GIT_OBJECT_INVALID", "Git returned a truncated object header.");
    const header = output.subarray(offset, lineEnd).toString("ascii").split(" ");
    const entry = entries[index]!, size = Number(header[2]);
    if (header[0] !== entry.oid || header[1] !== "blob" || !Number.isSafeInteger(size) || size < 0) throw coded("GIT_OBJECT_INVALID", "Git returned an unexpected object for the selected tree.");
    if (size > MAX_FILE_BYTES) { result.push(Buffer.alloc(0)); }
    else {
      total += size;
      if (total > maxBytes) throw coded("REPOSITORY_LIMIT", `Selected content exceeds --max-bytes (${maxBytes}).`);
      const start = lineEnd + 1, end = start + size;
      if (end >= output.length || output[end] !== 10) throw coded("GIT_OBJECT_INVALID", "Git returned a truncated blob object.");
      result.push(output.subarray(start, end));
    }
    if (size > MAX_FILE_BYTES) {
      const start = lineEnd + 1, end = start + size;
      if (end >= output.length || output[end] !== 10) throw coded("GIT_OBJECT_INVALID", "Git returned a truncated blob object.");
    }
    offset = lineEnd + 1 + size + 1;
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
function boundedLimit(value: number | undefined, fallback: number, min: number, max: number, name: string): number { const result = value ?? fallback; if (!Number.isSafeInteger(result) || result < min || result > max) throw coded("INVALID_INPUT", `${name} must be between ${min} and ${max}.`); return result; }
function safeRepoName(value: string): string { const name = value.replace(/[^A-Za-z0-9_.-]/g, "-").replace(/^[.-]+|[.-]+$/g, "").slice(0, 80); return name || "repository"; }
function coded(code: string, message: string): Error & { code: string } { return Object.assign(new Error(message), { code }); }

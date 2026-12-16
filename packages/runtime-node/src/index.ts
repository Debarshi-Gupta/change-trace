import type { AnalysisReport, PullRequestMeta, RepositoryRef } from "@changetrace/contracts";
import { analyzeSnapshots } from "@changetrace/analysis-core";
import { GitHubPublicClient } from "@changetrace/github-client";
import { BROWSER_ARCHIVE_LIMITS, parseZipSnapshot, type ArchiveLimits, type Snapshot } from "@changetrace/runtime-browser";
import { parseSourcesInNodeWithStats } from "@changetrace/parser-adapters/node";
import { applySelection, filterChangedFiles, type AnalysisLanguage } from "./selection.js";
export { analyzeLocalGitComparison, type LocalGitAnalysisOptions, type LocalGitAnalysisResult } from "./local-git.js";
export { applySelection, filterChangedFiles, isIgnoredPath, parseIgnoreFile, type AnalysisLanguage, type AnalysisSelection } from "./selection.js";
export { validateChangeTraceConfig } from "@changetrace/analysis-core";

const REDIRECT_HOSTS = new Set(["api.github.com", "github.com", "codeload.github.com", "objects.githubusercontent.com"]);
export const NODE_ARCHIVE_LIMITS: ArchiveLimits = { ...BROWSER_ARCHIVE_LIMITS, maxCompressedBytes: 100 * 1024 * 1024, maxEntries: 50_000, maxSelectedFiles: 10_000, maxSelectedTextBytes: 250 * 1024 * 1024, maxFileBytes: 4 * 1024 * 1024, maxExpandedBytes: 500 * 1024 * 1024 };
export interface PublicAnalysisOptions { fetcher?: typeof fetch; signal?: AbortSignal; maxFiles?: number; maxCompressedBytes?: number; maxImpactDepth?: number; onProgress?: (phase: string) => void; configText?: string; configSource?: string; ignorePatterns?: readonly string[]; languages?: readonly AnalysisLanguage[]; }
export interface PublicAnalysisResult { report: AnalysisReport; base: Snapshot; head: Snapshot; pullRequest: PullRequestMeta; }

/** Resolve the live PR and analyze only its immutable base/head snapshots. */
export async function analyzePublicPullRequest(repository: RepositoryRef, number: number, options: PublicAnalysisOptions = {}): Promise<PublicAnalysisResult> {
  const timer = phaseTimer();
  const client = new GitHubPublicClient({ ...(options.fetcher ? { fetcher: options.fetcher } : {}) });
  options.onProgress?.("resolve_pr");
  const pullRequest = await client.getPullRequest(repository, number, options.signal);
  timer.lap("resolve_pr");
  options.onProgress?.("list_files");
  const changed = await client.listPullRequestFiles(repository, number, options.signal, options.maxFiles ?? 3_000);
  timer.lap("list_files");
  const headRepository = parseFullName(pullRequest.headRepository);
  if (!headRepository) throw Object.assign(new Error("The PR head repository is unavailable; no alternate commit will be substituted."), { code: "HEAD_COMMIT_UNAVAILABLE" });
  const maxCompressedBytes = options.maxCompressedBytes ?? NODE_ARCHIVE_LIMITS.maxCompressedBytes;
  options.onProgress?.("download_base");
  const baseBytes = await fetchGitHubArchive(repository, pullRequest.baseSha, maxCompressedBytes, options.fetcher ?? fetch, options.signal);
  timer.lap("download_base");
  options.onProgress?.("download_head");
  const headBytes = await fetchGitHubArchive(headRepository, pullRequest.headSha, maxCompressedBytes, options.fetcher ?? fetch, options.signal);
  timer.lap("download_head");
  const nodeLimits = { ...NODE_ARCHIVE_LIMITS, maxCompressedBytes };
  options.onProgress?.("extract_base");
  const base = await parseZipSnapshot(baseBytes, pullRequest.baseSha, nodeLimits);
  timer.lap("extract_base");
  options.onProgress?.("extract_head");
  const head = await parseZipSnapshot(headBytes, pullRequest.headSha, nodeLimits);
  timer.lap("extract_head");
  const selection = { ...(options.ignorePatterns?.length ? { ignorePatterns: options.ignorePatterns } : {}), ...(options.languages?.length ? { languages: options.languages } : {}) };
  const selectedBase = applySelection(base.files, selection);
  const selectedHead = applySelection(head.files, selection);
  const selectedChanges = filterChangedFiles(changed.files, selection);
  const filteredBase: Snapshot = { ...base, files: selectedBase.files, skipped: [...base.skipped, ...selectedBase.skipped] };
  const filteredHead: Snapshot = { ...head, files: selectedHead.files, skipped: [...head.skipped, ...selectedHead.skipped, ...selectedChanges.skipped] };
  options.onProgress?.("parse_base");
  const changedPaths = selectedChanges.files.flatMap((file) => (file.previous_filename ? [file.filename, file.previous_filename] : [file.filename]));
  const baseParse = await parseSourcesInNodeWithStats(filteredBase.files, filteredBase.sha, NODE_ARCHIVE_LIMITS.maxSelectedFiles, options.signal, changedPaths);
  timer.lap("parse_base");
  options.onProgress?.("parse_head");
  const headParse = await parseSourcesInNodeWithStats(filteredHead.files, filteredHead.sha, NODE_ARCHIVE_LIMITS.maxSelectedFiles, options.signal, changedPaths);
  timer.lap("parse_head");
  const parsedBase = baseParse.parsed, parsedHead = headParse.parsed;
  options.onProgress?.("analyze");
  const report = analyzeSnapshots({ repository, pullRequest, changedFiles: selectedChanges.files, base: filteredBase, head: filteredHead, parsedBase, parsedHead, sourceKind: "github", fileListIncomplete: changed.truncated, parseSkipped: baseParse.skippedByCap + headParse.skippedByCap, parseCandidates: baseParse.candidates + headParse.candidates, durationsMs: timer.durationsMs, ...(options.maxImpactDepth === undefined ? {} : { maxImpactDepth: options.maxImpactDepth }), ...(options.configText === undefined ? {} : { configOverride: { text: options.configText, source: options.configSource ?? "--config" } }) });
  return { report, base: filteredBase, head: filteredHead, pullRequest };
}

/** Wall-clock phase durations for report diagnostics; the analysis phase is measured by the engine. */
function phaseTimer(): { durationsMs: Record<string, number>; lap: (phase: string) => void } {
  const durationsMs: Record<string, number> = {};
  let mark = performance.now();
  return { durationsMs, lap(phase) { const now = performance.now(); durationsMs[phase] = Math.max(0, Math.round(now - mark)); mark = now; } };
}

export function parseFullName(fullName: string | undefined): RepositoryRef | undefined {
  if (!fullName) return undefined;
  const [owner, name, ...rest] = fullName.split("/");
  if (!owner || !name || rest.length || !/^[A-Za-z0-9](?:[A-Za-z0-9-]{0,37}[A-Za-z0-9])?$/.test(owner) || !/^[A-Za-z0-9_.-]{1,100}$/.test(name)) return undefined;
  return { host: "github.com", owner, name, canonicalUrl: `https://github.com/${owner}/${name}` };
}

const defaultSleep = (ms: number): Promise<void> => new Promise((resolve) => { setTimeout(resolve, ms); });
export async function fetchGitHubArchive(repository: RepositoryRef, sha: string, maxBytes: number, fetcher: typeof fetch = fetch, signal?: AbortSignal, sleep: (ms: number) => Promise<void> = defaultSleep): Promise<Uint8Array> {
  if (!/^[a-fA-F0-9]{40}$/.test(sha)) throw Object.assign(new Error("Archive request requires a full immutable commit SHA."), { code: "INVALID_SHA" });
  const original = new URL(`https://api.github.com/repos/${encodeURIComponent(repository.owner)}/${encodeURIComponent(repository.name)}/zipball/${encodeURIComponent(sha)}`);
  let url = original;
  let response: Response | undefined;
  let retried = false;
  while (true) {
    for (let hop = 0; hop <= 3; hop++) {
      if (url.protocol !== "https:" || !(REDIRECT_HOSTS.has(url.hostname) || url.hostname.endsWith(".githubusercontent.com"))) throw Object.assign(new Error("GitHub archive redirect host was rejected."), { code: "ARCHIVE_REDIRECT_REJECTED" });
      response = await fetcher(url, { method: "GET", redirect: "manual", headers: { Accept: "application/vnd.github+json", "User-Agent": "ChangeTrace/0.1.0" }, ...(signal ? { signal } : {}) });
      if (![301, 302, 303, 307, 308].includes(response.status)) break;
      const location = response.headers.get("Location");
      if (!location || hop === 3) throw Object.assign(new Error("GitHub archive redirect limit was exceeded."), { code: "ARCHIVE_REDIRECT_REJECTED" });
      url = new URL(location, url);
    }
    // LLD §7.7: at most one bounded retry for transient gateway failures; classified 4xx/rate limits are never retried.
    if (!retried && (response?.status === 502 || response?.status === 503)) { retried = true; url = original; await sleep(500); continue; }
    break;
  }
  if (!response?.ok) {
    const status = response?.status ?? 0;
    const code = status === 404 ? "HEAD_COMMIT_UNAVAILABLE" : status === 429 || status === 403 ? "GITHUB_RATE_LIMITED" : "GITHUB_ARCHIVE_UNAVAILABLE";
    throw Object.assign(new Error(`GitHub archive retrieval failed with HTTP ${status}.`), { code });
  }
  const declared = Number(response.headers.get("Content-Length"));
  if (Number.isFinite(declared) && declared > maxBytes) throw Object.assign(new Error(`Archive exceeded the ${maxBytes}-byte compressed limit.`), { code: "ARCHIVE_TOO_LARGE" });
  if (!response.body) throw Object.assign(new Error("GitHub returned an empty archive stream."), { code: "GITHUB_ARCHIVE_UNAVAILABLE" });
  const reader = response.body.getReader(), chunks: Uint8Array[] = [];
  let total = 0;
  try {
    while (true) {
      const item = await reader.read();
      if (item.done) break;
      total += item.value.byteLength;
      if (total > maxBytes) { await reader.cancel(); throw Object.assign(new Error(`Archive exceeded the ${maxBytes}-byte compressed limit.`), { code: "ARCHIVE_TOO_LARGE" }); }
      chunks.push(item.value);
    }
  } finally { reader.releaseLock(); }
  const bytes = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.byteLength; }
  return bytes;
}

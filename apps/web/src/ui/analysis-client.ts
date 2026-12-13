import { ChangeTraceInputError } from "@changetrace/github-client";
import { AnalysisReportSchema, toSafeError, type AnalysisReport, type PullRequestMeta, type RepositoryRef } from "@changetrace/contracts";
import type { ChangedFileInput } from "@changetrace/analysis-core";
import { BROWSER_ARCHIVE_LIMITS } from "@changetrace/runtime-browser";

export function resolveHeadRepository(fullName: string | undefined): RepositoryRef {
  if (!fullName) throw new ChangeTraceInputError("HEAD_COMMIT_UNAVAILABLE", "GitHub did not provide a head repository for this PR. The head snapshot cannot be fetched safely.");
  const parts = fullName.split("/");
  if (parts.length !== 2 || parts.some((part) => !/^[A-Za-z0-9_.-]+$/.test(part))) throw new ChangeTraceInputError("HEAD_COMMIT_UNAVAILABLE", "GitHub returned an invalid head repository identifier.");
  return { host: "github.com", owner: parts[0]!, name: parts[1]!, canonicalUrl: `https://github.com/${parts[0]}/${parts[1]}` };
}

export async function fetchArchive(proxyBase: string, repository: { owner: string; name: string }, sha: string, signal: AbortSignal): Promise<ArrayBuffer> {
  let base: URL;
  try { base = new URL(proxyBase); } catch { throw new ChangeTraceInputError("ARCHIVE_PROXY_UNCONFIGURED", "The configured archive Worker URL is invalid."); }
  if (base.protocol !== "https:" && !(base.protocol === "http:" && ["localhost", "127.0.0.1"].includes(base.hostname))) throw new ChangeTraceInputError("ARCHIVE_PROXY_UNCONFIGURED", "The archive Worker must use HTTPS.");
  if (base.username || base.password || base.search || base.hash) throw new ChangeTraceInputError("ARCHIVE_PROXY_UNCONFIGURED", "The archive Worker URL cannot contain credentials or query parameters.");
  const route = new URL(`/archive/v1/${encodeURIComponent(repository.owner)}/${encodeURIComponent(repository.name)}/${encodeURIComponent(sha)}`, base.origin);
  let response: Response;
  try { response = await fetch(route, { headers: { Accept: "application/zip" }, signal, cache: "no-store" }); }
  catch (error) { if (signal.aborted) throw error; throw new ChangeTraceInputError("GITHUB_ARCHIVE_UNAVAILABLE", "The archive Worker could not be reached. Check its CORS allowlist and availability."); }
  if (!response.ok) {
    if (response.status === 404) throw new ChangeTraceInputError("HEAD_COMMIT_UNAVAILABLE", "The immutable PR snapshot is unavailable from GitHub; no alternate commit will be substituted.");
    if (response.status === 413) throw new ChangeTraceInputError("ARCHIVE_TOO_LARGE", "The archive Worker rejected a snapshot above its configured compressed-byte limit.");
    throw new ChangeTraceInputError("GITHUB_ARCHIVE_UNAVAILABLE", `Archive retrieval failed with HTTP ${response.status}.`);
  }
  const declared = Number(response.headers.get("Content-Length"));
  if (Number.isFinite(declared) && declared > BROWSER_ARCHIVE_LIMITS.maxCompressedBytes) throw new ChangeTraceInputError("ARCHIVE_TOO_LARGE", "The archive exceeds the browser's 15 MiB compressed snapshot limit.");
  if (!response.body) throw new ChangeTraceInputError("GITHUB_ARCHIVE_UNAVAILABLE", "The archive response did not include a readable stream.");
  const reader = response.body.getReader(), chunks: Uint8Array[] = [];
  let total = 0;
  try {
    while (true) {
      const result = await reader.read();
      if (result.done) break;
      total += result.value.byteLength;
      if (total > BROWSER_ARCHIVE_LIMITS.maxCompressedBytes) { await reader.cancel(); throw new ChangeTraceInputError("ARCHIVE_TOO_LARGE", "The observed archive stream exceeded the browser's 15 MiB compressed snapshot limit."); }
      chunks.push(result.value);
    }
  } finally { reader.releaseLock(); }
  const bytes = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.byteLength; }
  return bytes.buffer;
}

export function analyzeArchivesInWorker(baseArchive: ArrayBuffer, headArchive: ArrayBuffer, baseSha: string, headSha: string, repository: RepositoryRef, pullRequest: PullRequestMeta, changedFiles: readonly ChangedFileInput[], signal: AbortSignal, onWorker: (worker: Worker) => void, onProgress: (phase: string) => void): Promise<AnalysisReport> {
  return new Promise((resolve, reject) => {
    const id = crypto.randomUUID();
    const worker = new Worker(new URL("../analysis.worker.ts", import.meta.url), { type: "module", name: "changetrace-source-analysis" });
    onWorker(worker);
    const finish = () => { signal.removeEventListener("abort", onAbort); worker.terminate(); };
    const onAbort = () => { finish(); reject(new DOMException("Analysis cancelled", "AbortError")); };
    signal.addEventListener("abort", onAbort, { once: true });
    worker.onmessage = (event: MessageEvent<{ id: string; kind: "progress" | "result" | "error"; phase?: string; report?: AnalysisReport; code?: string; message?: string }>) => {
      if (event.data.id !== id) return;
      if (event.data.kind === "progress") { if (event.data.phase) onProgress(event.data.phase); return; }
      finish();
      if (event.data.kind === "result" && event.data.report) {
        const parsed = AnalysisReportSchema.safeParse(event.data.report);
        if (parsed.success) resolve(parsed.data);
        else reject(new ChangeTraceInputError("REPORT_INVALID", "The analysis worker returned a report that did not match the supported schema."));
      } else reject(new ChangeTraceInputError(event.data.code ?? "ANALYSIS_FAILED", event.data.message ?? "Snapshot analysis could not be completed."));
    };
    worker.onerror = () => { finish(); reject(new ChangeTraceInputError("WORKER_CRASHED", "The snapshot analysis worker stopped unexpectedly.")); };
    worker.postMessage({ id, baseArchive, headArchive, baseSha, headSha, repository, pullRequest, changedFiles }, [baseArchive, headArchive]);
  });
}

export function progressForPhase(phase: string): string {
  const labels: Record<string, string> = { extract_base: "Validating and extracting the base snapshot…", extract_head: "Validating and extracting the head snapshot…", parse_base: "Parsing source from the base snapshot…", parse_head: "Parsing source from the head snapshot…", analyze: "Building the impact graph and generating the report…" };
  return labels[phase] ?? "Analyzing immutable snapshots…";
}

export function collectVisiblePatches(files: readonly ChangedFileInput[]): Record<string, string> {
  const patches: Record<string, string> = {};
  let retainedBytes = 0;
  for (const file of [...files].sort((a, b) => a.filename.localeCompare(b.filename))) {
    if (typeof file.patch !== "string") continue;
    if (file.patch.length > 256 * 1024) continue;
    const bytes = new TextEncoder().encode(file.patch).byteLength;
    if (bytes > 256 * 1024 || retainedBytes + bytes > 1024 * 1024) continue;
    const lines = file.patch.split(/\r?\n/);
    patches[file.filename] = lines.length > 1_000 ? `${lines.slice(0, 1_000).join("\n")}\n… Patch display capped at 1,000 lines.` : file.patch;
    retainedBytes += bytes;
  }
  return patches;
}

const ERROR_COPY: Readonly<Record<string, string>> = {
  ARCHIVE_PROXY_UNCONFIGURED: "This build has no archive Worker configured. Live analysis is unavailable; the labelled sample is separate and will not be used as a substitute.",
  GITHUB_RATE_LIMITED: "GitHub's public API limit was reached. Wait for the reset time, then retry, or use the CLI/Action with an authorized token.",
  REPOSITORY_NOT_FOUND_OR_PRIVATE: "The repository or pull request was not found. Public repositories only; private repositories are unsupported in this mode.",
  REPOSITORY_LIMIT_EXCEEDED: "This pull request exceeds the browser limit of 100 changed files. No partial report was created; use the CLI or repository Action.",
  ARCHIVE_TOO_LARGE: "The snapshot exceeds the browser's 15 MiB compressed limit. Use the CLI or repository Action for a larger repository.",
  ARCHIVE_INVALID: "The snapshot archive failed validation. No partial report was created.",
  GITHUB_ARCHIVE_UNAVAILABLE: "The snapshot could not be downloaded. Check the archive Worker and retry; no alternate commit is substituted.",
  HEAD_COMMIT_UNAVAILABLE: "The immutable PR head snapshot is unavailable. No alternate commit will be substituted.",
  WORKER_CRASHED: "The analysis worker stopped unexpectedly. Retry; if it repeats, use the CLI or Action.",
  REPORT_INVALID: "The analysis returned a report that did not match the supported schema. No result was displayed."
};

/** Actionable, taxonomy-backed copy for the web surface; never adds a stack trace or guessed cause. */
export function errorMessage(error: unknown): string {
  if (error instanceof DOMException && error.name === "AbortError") return "Analysis cancelled. No partial report was created.";
  const safe = toSafeError(error, "ANALYSIS_FAILED");
  return ERROR_COPY[safe.code] ?? `${safe.message} ${safe.guidance}`.trim();
}

import type { AnalysisReport, PullRequestMeta, RepositoryRef } from "@changetrace/contracts";
import { analyzeSnapshots } from "@changetrace/analysis-core";
import type { ChangedFileInput } from "@changetrace/analysis-core";
import { parseSourcesInBrowserWithStats } from "@changetrace/parser-adapters/browser";
import { parseZipSnapshot, BROWSER_ARCHIVE_LIMITS } from "@changetrace/runtime-browser";

interface WorkerInput {
  id: string; baseArchive: ArrayBuffer; headArchive: ArrayBuffer; baseSha: string; headSha: string;
  repository: RepositoryRef; pullRequest: PullRequestMeta; changedFiles: readonly ChangedFileInput[];
}
type WorkerMessage = { id: string; kind: "progress"; phase: string } | { id: string; kind: "result"; report: AnalysisReport } | { id: string; kind: "error"; code: string; message: string };
const workerScope = globalThis as unknown as { onmessage: ((event: MessageEvent<WorkerInput>) => void) | null; postMessage: (message: WorkerMessage, transfer?: Transferable[]) => void };

workerScope.onmessage = async (event: MessageEvent<WorkerInput>) => {
  const { id, baseArchive, headArchive, baseSha, headSha, repository, pullRequest, changedFiles } = event.data;
  const phase = (value: string) => workerScope.postMessage({ id, kind: "progress", phase: value });
  const durationsMs: Record<string, number> = {};
  let mark = performance.now();
  const lap = (value: string) => { const now = performance.now(); durationsMs[value] = Math.max(0, Math.round(now - mark)); mark = now; };
  try {
    phase("extract_base");
    const base = await parseZipSnapshot(new Uint8Array(baseArchive), baseSha, BROWSER_ARCHIVE_LIMITS);
    lap("extract_base");
    phase("extract_head");
    const head = await parseZipSnapshot(new Uint8Array(headArchive), headSha, BROWSER_ARCHIVE_LIMITS);
    lap("extract_head");
    phase("parse_base");
    const prioritized = changedFiles.map((file) => file.filename);
    const parsedBase = await parseSourcesInBrowserWithStats(base.files, base.sha, BROWSER_ARCHIVE_LIMITS.maxSelectedFiles, prioritized);
    lap("parse_base");
    phase("parse_head");
    const parsedHead = await parseSourcesInBrowserWithStats(head.files, head.sha, BROWSER_ARCHIVE_LIMITS.maxSelectedFiles, prioritized);
    lap("parse_head");
    phase("analyze");
    const report = analyzeSnapshots({ repository, pullRequest, changedFiles, base, head, parsedBase: parsedBase.parsed, parsedHead: parsedHead.parsed, sourceKind: "github", parseSkipped: parsedBase.skippedByCap + parsedHead.skippedByCap, parseCandidates: parsedBase.candidates + parsedHead.candidates, durationsMs });
    workerScope.postMessage({ id, kind: "result", report });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Snapshot analysis failed.";
    const code = typeof error === "object" && error !== null && "code" in error ? String((error as { code: unknown }).code) : "ANALYSIS_FAILED";
    workerScope.postMessage({ id, kind: "error", code, message });
  }
};

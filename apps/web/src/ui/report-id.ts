import type { AnalysisReport } from "@changetrace/contracts";

/** A report reference encoded in a deep-linkable URL. Sample ids never collide with live ids. */
export type ReportReference =
  | { kind: "sample"; scenarioId: string }
  | { kind: "live"; owner: string; name: string; baseSha: string; headSha: string; pullNumber: number };

const memory = new Map<string, { report: AnalysisReport; patches: Record<string, string> }>();

function encodeBase64Url(value: string): string {
  const bytes = new TextEncoder().encode(value);
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function decodeBase64Url(value: string): string | undefined {
  try {
    const padded = value.replace(/-/g, "+").replace(/_/g, "/");
    const binary = atob(padded.padEnd(Math.ceil(padded.length / 4) * 4, "="));
    return new TextDecoder().decode(Uint8Array.from(binary, (char) => char.charCodeAt(0)));
  } catch { return undefined; }
}

export function encodeReportReference(reference: ReportReference): string {
  return reference.kind === "sample" ? `s-${encodeBase64Url(reference.scenarioId)}` : `l-${encodeBase64Url(JSON.stringify(reference))}`;
}

export function decodeReportReference(value: string): ReportReference | undefined {
  if (value.startsWith("s-")) {
    const scenarioId = decodeBase64Url(value.slice(2));
    return scenarioId ? { kind: "sample", scenarioId } : undefined;
  }
  if (!value.startsWith("l-")) return undefined;
  const decoded = decodeBase64Url(value.slice(2));
  if (!decoded) return undefined;
  try {
    const parsed: unknown = JSON.parse(decoded);
    if (!parsed || typeof parsed !== "object") return undefined;
    const candidate = parsed as Record<string, unknown>;
    if (candidate.kind !== "live" || typeof candidate.owner !== "string" || typeof candidate.name !== "string" || typeof candidate.baseSha !== "string" || typeof candidate.headSha !== "string" || typeof candidate.pullNumber !== "number") return undefined;
    return { kind: "live", owner: candidate.owner, name: candidate.name, baseSha: candidate.baseSha, headSha: candidate.headSha, pullNumber: candidate.pullNumber };
  } catch { return undefined; }
}

export function liveReportReference(report: AnalysisReport): ReportReference {
  return { kind: "live", owner: report.repository.owner, name: report.repository.name, baseSha: report.pullRequest.baseSha, headSha: report.pullRequest.headSha, pullNumber: report.pullRequest.number };
}

export function liveReportId(report: AnalysisReport): string { return encodeReportReference(liveReportReference(report)); }

/** Keeps the current report available for in-session deep links before IndexedDB is consulted. */
export function rememberReport(report: AnalysisReport, patches: Record<string, string> = {}): string {
  const id = liveReportId(report);
  memory.set(id, { report, patches });
  return id;
}

export function recallReport(id: string): { report: AnalysisReport; patches: Record<string, string> } | undefined {
  return memory.get(id);
}

export function reportReferenceUrl(reference: ReportReference): string {
  return `/analysis/${encodeReportReference(reference)}`;
}

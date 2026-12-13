export type CompletenessStatus = "COMPLETE" | "PARTIAL" | "INSUFFICIENT";

export interface CompletenessEvidence {
  insufficientEvidence: boolean;
  unsupportedFiles: number;
  parserErrors: number;
  truncationCount: number;
  parseSkipped: number;
  fileListIncomplete: boolean;
}

/**
 * Completeness is derived, never assumed. COMPLETE requires clean changed-source parsing,
 * no unsupported changed files, and no disclosed limit. Any disclosed limit yields PARTIAL;
 * missing evidence yields INSUFFICIENT even when no explicit truncation was recorded.
 */
export function deriveCompletenessStatus(evidence: CompletenessEvidence): CompletenessStatus {
  if (evidence.insufficientEvidence) return "INSUFFICIENT";
  if (evidence.unsupportedFiles > 0 || evidence.parserErrors > 0 || evidence.truncationCount > 0 || evidence.parseSkipped > 0 || evidence.fileListIncomplete) return "PARTIAL";
  return "COMPLETE";
}

/**
 * Runtime-neutral error taxonomy. Every surface (CLI, Action, web) renders the same safe
 * shape: a stable code, a bounded message, a retryable flag and an optional correlation ID.
 * Stack traces and common secret shapes are removed before any message leaves the process.
 */
export interface SafeError {
  code: string;
  message: string;
  retryable: boolean;
  guidance: string;
  correlationId?: string;
}

export const ERROR_TAXONOMY: Readonly<Record<string, { retryable: boolean; guidance: string }>> = {
  INVALID_INPUT: { retryable: false, guidance: "Correct the command or form input and run the analysis again." },
  INVALID_REPOSITORY_URL: { retryable: false, guidance: "Use a clean HTTPS github.com repository or pull request URL." },
  INVALID_PR_NUMBER: { retryable: false, guidance: "Enter a positive whole-number pull request number." },
  INVALID_LIMIT: { retryable: false, guidance: "Use a limit inside the documented range." },
  INVALID_REVISION: { retryable: false, guidance: "Use an existing commit revision from the analyzed repository." },
  GIT_COMMAND_FAILED: { retryable: false, guidance: "Check the local repository path and Git availability; ChangeTrace does not run repository commands." },
  REPOSITORY_LIMIT: { retryable: false, guidance: "Reduce the requested scope or use the CLI with an explicit bounded limit." },
  REPOSITORY_LIMIT_EXCEEDED: { retryable: false, guidance: "Use the CLI or repository Action for pull requests above the browser limit." },
  ARCHIVE_TOO_LARGE: { retryable: false, guidance: "Analyze a smaller pull request or raise the bounded archive limit in an authorized deployment." },
  ARCHIVE_INVALID: { retryable: false, guidance: "The snapshot could not be validated; no partial report was created." },
  GITHUB_ARCHIVE_UNAVAILABLE: { retryable: true, guidance: "Retry after the archive proxy is reachable; no alternate commit is substituted." },
  GITHUB_API_UNAVAILABLE: { retryable: true, guidance: "Retry after GitHub's API recovers." },
  GITHUB_API_ERROR: { retryable: false, guidance: "Correct the request; repeating it unchanged will not help." },
  GITHUB_RATE_LIMITED: { retryable: true, guidance: "Wait for the reset time or authenticate in an authorized deployment." },
  REPOSITORY_NOT_FOUND_OR_PRIVATE: { retryable: false, guidance: "Use a public repository and pull request; private repositories are unsupported in public mode." },
  HEAD_COMMIT_UNAVAILABLE: { retryable: false, guidance: "The immutable head snapshot is unavailable; no alternate commit is substituted." },
  ARCHIVE_PROXY_UNCONFIGURED: { retryable: false, guidance: "Configure the archive Worker URL for this build or use the CLI/Action." },
  OUTPUT_EXISTS: { retryable: false, guidance: "Choose a new output prefix or remove the existing report deliberately." },
  CANCELLED: { retryable: true, guidance: "Run the analysis again when ready." },
  ABORT_ERR: { retryable: true, guidance: "Run the analysis again when ready." },
  REPORT_INVALID: { retryable: false, guidance: "The report did not match the supported schema; no result was displayed." },
  WORKER_CRASHED: { retryable: true, guidance: "Retry the analysis; if it repeats, use the CLI or Action." },
  ANALYSIS_FAILED: { retryable: true, guidance: "Retry the analysis; no partial report is retained." },
  INTERNAL_ERROR: { retryable: false, guidance: "Record the correlation ID and report the failure without including repository source." }
};

const SECRET_PATTERNS: readonly RegExp[] = [
  /\b(?:ghp|gho|ghu|ghs|ghr)_[A-Za-z0-9]{20,}\b/g,
  /\bgithub_pat_[A-Za-z0-9_]{20,}\b/g,
  /\bBearer\s+[A-Za-z0-9._~+/-]{12,}=*/gi,
  /\beyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\b/g,
  /\b(?:token|password|secret|api[_-]?key)\s*[:=]\s*[^\s,;]{6,}/gi
];

/** Removes stack frames and likely secrets, then bounds the message for safe display. */
export function sanitizeErrorMessage(message: string, limit = 400): string {
  let safe = message.replace(/\r?\n\s*at\s+.*$/gm, " ").replace(/\r?\n\t?/g, " ");
  for (const pattern of SECRET_PATTERNS) safe = safe.replace(pattern, "[redacted]");
  return safe.replace(/[\r\n\t]/g, " ").replace(/\s{2,}/g, " ").trim().slice(0, limit);
}

function errorCode(error: unknown): string | undefined {
  if (error && typeof error === "object" && "code" in error && typeof (error as { code?: unknown }).code === "string") return (error as { code: string }).code;
  if (error instanceof Error && error.name === "AbortError") return "ABORT_ERR";
  return undefined;
}

/** Converts any thrown value into the shared safe envelope. Unknown codes stay explicit. */
export function toSafeError(error: unknown, fallbackCode = "INTERNAL_ERROR", correlationId?: string): SafeError {
  const code = errorCode(error) ?? fallbackCode;
  const known = ERROR_TAXONOMY[code] ?? ERROR_TAXONOMY[fallbackCode] ?? ERROR_TAXONOMY.INTERNAL_ERROR!;
  const raw = error instanceof Error ? error.message : typeof error === "string" ? error : "The request could not be completed.";
  return {
    code,
    message: sanitizeErrorMessage(raw),
    retryable: known.retryable,
    guidance: known.guidance,
    ...(correlationId ? { correlationId } : {})
  };
}

/** One-line rendering used by CLI/Action logs; never includes a stack trace. */
export function formatSafeError(error: SafeError): string {
  return `${error.code}: ${error.message} (retryable: ${error.retryable ? "yes" : "no"}) ${error.guidance}${error.correlationId ? ` correlation-id: ${error.correlationId}` : ""}`;
}

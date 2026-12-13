import { PullRequestMetaSchema, type PullRequestMeta, type RepositoryRef } from "@changetrace/contracts";

export class ChangeTraceInputError extends Error {
  constructor(readonly code: string, message: string) { super(message); this.name = "ChangeTraceInputError"; }
}

export function normalizeRepositoryInput(input: string, prNumber?: string | number): { repository: RepositoryRef; number: number } {
  let url: URL;
  try { url = new URL(input.trim()); } catch { throw new ChangeTraceInputError("INVALID_REPOSITORY_URL", "Enter an HTTPS github.com repository URL."); }
  if (url.protocol !== "https:" || url.hostname.toLowerCase() !== "github.com" || url.username || url.password || url.search || url.hash || url.port) {
    throw new ChangeTraceInputError("INVALID_REPOSITORY_URL", "Only clean HTTPS github.com repository or pull request URLs are supported.");
  }
  const rawPath = url.pathname;
  const parts = rawPath.split("/").slice(1);
  if (parts.at(-1) === "") parts.pop();
  if (parts.length === 0 || parts.some((part) => !part)) throw new ChangeTraceInputError("INVALID_REPOSITORY_URL", "Empty path segments are not allowed.");
  try {
    if (parts.some((part) => decodeURIComponent(part) !== part || /[%\\]/.test(part))) throw new ChangeTraceInputError("INVALID_REPOSITORY_URL", "Encoded separators and path escapes are not allowed.");
  } catch (error) {
    if (error instanceof ChangeTraceInputError) throw error;
    throw new ChangeTraceInputError("INVALID_REPOSITORY_URL", "Malformed URL encoding is not allowed.");
  }
  const owner = parts[0];
  let name = parts[1];
  if (!owner || !name || !/^[A-Za-z0-9](?:[A-Za-z0-9-]{0,37}[A-Za-z0-9])?$/.test(owner)) throw new ChangeTraceInputError("INVALID_REPOSITORY_URL", "The repository URL must include a valid owner and repository name.");
  if (name.endsWith(".git")) name = name.slice(0, -4);
  if (!/^[A-Za-z0-9_.-]{1,100}$/.test(name) || name === "." || name === "..") throw new ChangeTraceInputError("INVALID_REPOSITORY_URL", "The repository name is invalid.");
  let extracted: string | undefined;
  if (parts.length === 4 && parts[2] === "pull") extracted = parts[3];
  else if (!(parts.length === 2 || (parts.length === 2 && url.pathname.endsWith("/")))) throw new ChangeTraceInputError("INVALID_REPOSITORY_URL", "Use a repository URL or a /pull/{number} URL.");
  if (extracted && prNumber !== undefined && String(prNumber) !== extracted) throw new ChangeTraceInputError("INVALID_PR_NUMBER", "The PR number conflicts with the pull request URL.");
  const rawNumber = extracted ?? (prNumber === undefined ? "" : String(prNumber));
  if (!/^[1-9]\d*$/.test(rawNumber) || !Number.isSafeInteger(Number(rawNumber))) throw new ChangeTraceInputError("INVALID_PR_NUMBER", "Enter a positive whole-number pull request number.");
  const repository: RepositoryRef = { host: "github.com", owner, name, canonicalUrl: `https://github.com/${owner}/${name}` };
  return { repository, number: Number(rawNumber) };
}

export interface GitHubClientOptions { fetcher?: typeof fetch; apiVersion?: string; userAgent?: string; sleep?: (ms: number) => Promise<void>; random?: () => number; }
export class GitHubPublicClient {
  private readonly fetcher: typeof fetch;
  constructor(private readonly options: GitHubClientOptions = {}) { this.fetcher = options.fetcher ?? ((input, init) => fetch(input, init)); }
  /** LLD §7.7: retry 5xx at most twice with exponential backoff plus jitter (500 ms, 1.5 s); classified 4xx and rate limits are never retried. */
  private async request(url: string, signal?: AbortSignal): Promise<Response> {
    const headers = { Accept: "application/vnd.github+json", "X-GitHub-Api-Version": this.options.apiVersion ?? "2026-03-10", "User-Agent": this.options.userAgent ?? "ChangeTrace/0.1.0" };
    const sleep = this.options.sleep ?? ((ms: number) => new Promise<void>((resolve) => { setTimeout(resolve, ms); }));
    const random = this.options.random ?? Math.random;
    for (let attempt = 0; ; attempt++) {
      const response = await this.fetcher(url, { headers, ...(signal ? { signal } : {}) });
      if (response.ok || response.status < 500 || attempt >= 2) return response;
      const backoff = attempt === 0 ? 500 : 1_500;
      await sleep(Math.round(backoff * (0.8 + random() * 0.4)));
    }
  }
  async getPullRequest(repository: RepositoryRef, number: number, signal?: AbortSignal): Promise<PullRequestMeta> {
    const response = await this.request(`https://api.github.com/repos/${encodeURIComponent(repository.owner)}/${encodeURIComponent(repository.name)}/pulls/${number}`, signal);
    if (!response.ok) throw classifyGitHubError(response);
    const data: unknown = await response.json();
    if (!data || typeof data !== "object") throw new ChangeTraceInputError("GITHUB_API_UNAVAILABLE", "GitHub returned an invalid pull request response.");
    const raw = data as Record<string, unknown>;
    const base = asRecord(raw.base), head = asRecord(raw.head);
    const baseRepository = asRecord(base?.repo), headRepository = asRecord(head?.repo);
    if (typeof head?.sha !== "string" || !/^[a-f0-9]{40}$/i.test(head.sha) || typeof headRepository?.full_name !== "string") {
      throw new ChangeTraceInputError("HEAD_COMMIT_UNAVAILABLE", "GitHub did not provide an accessible immutable head commit and repository for this pull request. No alternate commit will be substituted.");
    }
    const mapped = {
      number: raw.number, title: raw.title, state: raw.state, draft: raw.draft, merged: raw.merged,
      htmlUrl: raw.html_url, baseSha: base?.sha, headSha: head?.sha, baseRef: base?.ref, headRef: head?.ref,
      baseRepository: baseRepository?.full_name, headRepository: headRepository?.full_name ?? undefined,
      isFork: headRepository?.full_name !== baseRepository?.full_name, updatedAt: raw.updated_at
    };
    const parsed = PullRequestMetaSchema.safeParse(mapped);
    if (!parsed.success) throw new ChangeTraceInputError("GITHUB_API_UNAVAILABLE", "GitHub's pull request response was missing required metadata.");
    return parsed.data;
  }
  async listPullRequestFiles(repository: RepositoryRef, number: number, signal?: AbortSignal, maxFiles = 3_000): Promise<{ files: Array<{ filename: string; status: string; additions: number; deletions: number; changes: number; patch?: string; previous_filename?: string }>; truncated: boolean }> {
    const files: Array<{ filename: string; status: string; additions: number; deletions: number; changes: number; patch?: string; previous_filename?: string }> = [];
    if (!Number.isInteger(maxFiles) || maxFiles < 1 || maxFiles > 3_000) throw new ChangeTraceInputError("INVALID_LIMIT", "Changed-file limit must be between 1 and GitHub's 3,000-file cap.");
    const maxPages = Math.ceil(maxFiles / 100);
    for (let page = 1; page <= maxPages; page++) {
      const response = await this.request(`https://api.github.com/repos/${encodeURIComponent(repository.owner)}/${encodeURIComponent(repository.name)}/pulls/${number}/files?per_page=100&page=${page}`, signal);
      if (!response.ok) throw classifyGitHubError(response);
      const pageFiles: unknown = await response.json();
      if (!Array.isArray(pageFiles)) throw new ChangeTraceInputError("GITHUB_API_UNAVAILABLE", "GitHub returned an invalid changed-file response.");
      const validFiles = pageFiles.filter((file): file is Record<string, unknown> => Boolean(file) && typeof file === "object" && typeof (file as Record<string, unknown>).filename === "string");
      const remaining = maxFiles - files.length;
      for (const file of validFiles.slice(0, remaining)) files.push({ filename: String(file.filename), status: String(file.status ?? "unknown"), additions: finiteNonNegative(file.additions), deletions: finiteNonNegative(file.deletions), changes: finiteNonNegative(file.changes), ...(typeof file.patch === "string" ? { patch: file.patch } : {}), ...(typeof file.previous_filename === "string" ? { previous_filename: file.previous_filename } : {}) });
      if (validFiles.length > remaining) return { files, truncated: true };
      if (pageFiles.length < 100) return { files, truncated: false };
      if (files.length >= maxFiles) {
        if (page === 30) return { files, truncated: true };
        const next = await this.request(`https://api.github.com/repos/${encodeURIComponent(repository.owner)}/${encodeURIComponent(repository.name)}/pulls/${number}/files?per_page=1&page=${page + 1}`, signal);
        if (!next.ok) throw classifyGitHubError(next);
        const nextFiles: unknown = await next.json();
        return { files, truncated: Array.isArray(nextFiles) && nextFiles.length > 0 };
      }
    }
    return { files, truncated: files.length >= maxFiles };
  }
}
function asRecord(value: unknown): Record<string, unknown> | undefined {
  return value !== null && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : undefined;
}
function finiteNonNegative(value: unknown): number { const numeric = Number(value ?? 0); return Number.isFinite(numeric) && numeric >= 0 ? numeric : 0; }
function classifyGitHubError(response: Response): ChangeTraceInputError {
  if ((response.status === 403 || response.status === 429) && (response.headers.has("x-ratelimit-reset") || response.status === 429)) {
    const resetSeconds = Number(response.headers.get("x-ratelimit-reset"));
    const retryAfter = response.headers.get("retry-after");
    const resetAt = Number.isFinite(resetSeconds) && resetSeconds > 0 ? new Date(resetSeconds * 1000).toISOString() : retryAfter ? retryAfter : undefined;
    return new ChangeTraceInputError("GITHUB_RATE_LIMITED", `GitHub's public API limit has been reached.${resetAt ? ` Retry after ${resetAt}.` : " Wait until the server's reset time before retrying."}`);
  }
  if (response.status === 404) return new ChangeTraceInputError("REPOSITORY_NOT_FOUND_OR_PRIVATE", "The repository or pull request was not found; private repositories are not supported in public mode.");
  if (response.status === 422) {
    const retryAfter = response.headers.get("retry-after");
    return new ChangeTraceInputError("GITHUB_API_ERROR", `GitHub rejected the request as invalid (HTTP 422 validation error). Correct the request instead of retrying it unchanged.${retryAfter ? ` Retry after ${retryAfter}.` : ""}`);
  }
  if (response.status >= 500) return new ChangeTraceInputError("GITHUB_API_UNAVAILABLE", "GitHub's API is temporarily unavailable.");
  return new ChangeTraceInputError("GITHUB_API_ERROR", `GitHub returned HTTP ${response.status}.`);
}

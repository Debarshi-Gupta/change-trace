import { describe, expect, it, vi } from "vitest";
import { GitHubPublicClient, normalizeRepositoryInput } from "./index";

describe("normalizeRepositoryInput", () => {
  it("normalizes a GitHub repository URL and positive PR number", () => {
    expect(normalizeRepositoryInput("https://github.com/acme/orders.git", "142")).toEqual({ repository: { host: "github.com", owner: "acme", name: "orders", canonicalUrl: "https://github.com/acme/orders" }, number: 142 });
  });
  it("extracts a PR number from a GitHub PR URL", () => {
    expect(normalizeRepositoryInput("https://github.com/acme/orders/pull/142").number).toBe(142);
  });
  it.each(["http://github.com/acme/orders", "https://gitlab.com/acme/orders", "git@github.com:acme/orders.git", "https://alice:secret@github.com/acme/orders", "https://github.com/acme/orders?archive=1", "https://github.com/acme/orders/tree/main", "https://github.com/acme%2fother/orders"]) ("rejects unsafe or unsupported URLs: %s", (url) => {
    expect(() => normalizeRepositoryInput(url, 12)).toThrow();
  });
  it.each([
    "https://github.com/acme/orders#section",
    "https://github.com:8443/acme/orders",
    "https://github.com/acme//orders",
    "https://github.com/_bad/orders",
    "https://github.com/acme/orders/issues/1",
    "https://github.com/acme/orders/pull/not-a-number",
    "https://github.com/acme/orders/pull/9007199254740992",
    "https://github.com/acme/orders/pull/142/extra"
  ])("rejects malformed paths, owners, ports, fragments and unsafe PR values: %s", (url) => {
    expect(() => normalizeRepositoryInput(url)).toThrow();
  });
  it("accepts a repository URL with one trailing slash and rejects malformed percent escapes", () => {
    expect(normalizeRepositoryInput("https://github.com/acme/orders/", 12).number).toBe(12);
    expect(() => normalizeRepositoryInput("https://github.com/acme/%ZZ", 12)).toThrow();
  });
  it("rejects a conflicting or non-positive PR number", () => {
    expect(() => normalizeRepositoryInput("https://github.com/acme/orders/pull/142", 143)).toThrow();
    expect(() => normalizeRepositoryInput("https://github.com/acme/orders", 0)).toThrow();
  });
  it("paginates changed files and stops with an explicit browser cap", async () => {
    const page = (count: number) => Array.from({ length: count }, (_, index) => ({ filename: `src/file-${index}.ts`, status: "modified", additions: 1, deletions: 0, changes: 1 }));
    const fetcher = vi.fn().mockResolvedValueOnce(new Response(JSON.stringify(page(100)), { status: 200 })).mockResolvedValueOnce(new Response(JSON.stringify([{ filename: "next.ts", status: "modified" }]), { status: 200 }));
    const client = new GitHubPublicClient({ fetcher });
    const result = await client.listPullRequestFiles({ host: "github.com", owner: "acme", name: "repo", canonicalUrl: "https://github.com/acme/repo" }, 1, undefined, 100);
    expect(result.files).toHaveLength(100);
    expect(result.truncated).toBe(true);
    expect(fetcher).toHaveBeenCalledTimes(2);
  });
  it("resolves the exact immutable pull request SHAs and fork repository names", async () => {
    const sha = "a".repeat(40);
    const fetcher = vi.fn().mockResolvedValue(new Response(JSON.stringify({ number: 7, title: "t", state: "open", draft: false, merged: false, html_url: "https://github.com/acme/repo/pull/7", updated_at: "2026-12-05T00:00:00Z", base: { ref: "main", sha, repo: { full_name: "acme/repo" } }, head: { ref: "feature", sha: "b".repeat(40), repo: { full_name: "contributor/repo" } } }), { status: 200 }));
    const client = new GitHubPublicClient({ fetcher });
    const result = await client.getPullRequest({ host: "github.com", owner: "acme", name: "repo", canonicalUrl: "https://github.com/acme/repo" }, 7);
    expect(result.baseSha).toBe(sha);
    expect(result.headRepository).toBe("contributor/repo");
    expect(result.isFork).toBe(true);
  });
  it("retains closed and merged PR state and rejects an unavailable fork head explicitly", async () => {
    const sha = "a".repeat(40);
    const closed = { number: 8, title: "t", state: "closed", draft: false, merged: true, html_url: "https://github.com/acme/repo/pull/8", updated_at: "2026-12-05T00:00:00Z", base: { ref: "main", sha, repo: { full_name: "acme/repo" } }, head: { ref: "feature", sha: "b".repeat(40), repo: { full_name: "contributor/repo" } } };
    const closedClient = new GitHubPublicClient({ fetcher: vi.fn().mockResolvedValue(new Response(JSON.stringify(closed), { status: 200 })) });
    await expect(closedClient.getPullRequest({ host: "github.com", owner: "acme", name: "repo", canonicalUrl: "https://github.com/acme/repo" }, 8)).resolves.toMatchObject({ state: "closed", merged: true });

    const missingHead = { ...closed, merged: false, head: { ref: "feature", sha: null, repo: null } };
    const missingClient = new GitHubPublicClient({ fetcher: vi.fn().mockResolvedValue(new Response(JSON.stringify(missingHead), { status: 200 })) });
    await expect(missingClient.getPullRequest({ host: "github.com", owner: "acme", name: "repo", canonicalUrl: "https://github.com/acme/repo" }, 8)).rejects.toMatchObject({ code: "HEAD_COMMIT_UNAVAILABLE" });
  });
  it("rejects incomplete PR metadata and non-object JSON responses", async () => {
    const repository = { host: "github.com" as const, owner: "acme", name: "repo", canonicalUrl: "https://github.com/acme/repo" };
    const incomplete = { head: { sha: "b".repeat(40), repo: { full_name: "acme/repo" } } };
    const client = new GitHubPublicClient({ fetcher: vi.fn().mockResolvedValueOnce(Response.json(incomplete)).mockResolvedValueOnce(Response.json(null)) });
    await expect(client.getPullRequest(repository, 1)).rejects.toMatchObject({ code: "GITHUB_API_UNAVAILABLE" });
    await expect(client.getPullRequest(repository, 1)).rejects.toMatchObject({ code: "GITHUB_API_UNAVAILABLE" });
  });
  it("follows a three-page changed-file response without dropping entries", async () => {
    const page = (start: number, count: number) => Array.from({ length: count }, (_, index) => ({ filename: `src/file-${start + index}.ts`, status: "modified", additions: 1, deletions: 0, changes: 1 }));
    const fetcher = vi.fn()
      .mockResolvedValueOnce(new Response(JSON.stringify(page(0, 100)), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify(page(100, 100)), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify(page(200, 5)), { status: 200 }));
    const client = new GitHubPublicClient({ fetcher });
    const result = await client.listPullRequestFiles({ host: "github.com", owner: "acme", name: "repo", canonicalUrl: "https://github.com/acme/repo" }, 12);
    expect(result).toMatchObject({ truncated: false });
    expect(result.files).toHaveLength(205);
    expect(fetcher).toHaveBeenCalledTimes(3);
    expect(String(fetcher.mock.calls[2]?.[0])).toContain("page=3");
  });
  it("marks truncation at the documented 3,000-file / 30-page cap (CT-010)", async () => {
    const page = Array.from({ length: 100 }, (_, index) => ({ filename: `src/file-${index}.ts`, status: "modified", additions: 1, deletions: 0, changes: 1 }));
    const fetcher = vi.fn<typeof fetch>().mockImplementation(async () => Response.json(page));
    const client = new GitHubPublicClient({ fetcher });
    const result = await client.listPullRequestFiles({ host: "github.com", owner: "acme", name: "repo", canonicalUrl: "https://github.com/acme/repo" }, 1, undefined, 3_000);
    expect(result.files).toHaveLength(3_000);
    expect(result.truncated).toBe(true);
    expect(fetcher).toHaveBeenCalledTimes(30);
  });
  it("validates changed-file limits and rejects a non-array API response", async () => {
    const repository = { host: "github.com" as const, owner: "acme", name: "repo", canonicalUrl: "https://github.com/acme/repo" };
    const client = new GitHubPublicClient({ fetcher: vi.fn().mockResolvedValue(Response.json({ files: [] })) });
    await expect(client.listPullRequestFiles(repository, 7, undefined, 0)).rejects.toMatchObject({ code: "INVALID_LIMIT" });
    await expect(client.listPullRequestFiles(repository, 7)).rejects.toMatchObject({ code: "GITHUB_API_UNAVAILABLE" });
    await expect(client.listPullRequestFiles(repository, 7, undefined, 3_001)).rejects.toMatchObject({ code: "INVALID_LIMIT" });
  });
  it("normalizes malformed file records and probes beyond an exact page cap", async () => {
    const repository = { host: "github.com" as const, owner: "acme", name: "repo", canonicalUrl: "https://github.com/acme/repo" };
    const fetcher = vi.fn<typeof fetch>()
      .mockResolvedValueOnce(Response.json([{ filename: "src/a.ts", additions: -1, deletions: "bad", changes: Infinity, previous_filename: "src/old.ts", patch: "diff" }, ...Array.from({ length: 99 }, () => null)]))
      .mockResolvedValueOnce(Response.json([]));
    const client = new GitHubPublicClient({ fetcher });
    const result = await client.listPullRequestFiles(repository, 7, undefined, 1);
    expect(result).toEqual({ files: [{ filename: "src/a.ts", status: "unknown", additions: 0, deletions: 0, changes: 0, patch: "diff", previous_filename: "src/old.ts" }], truncated: false });
    expect(fetcher).toHaveBeenCalledTimes(2);
  });
});

describe("bounded transient retry policy (CT-059)", () => {
  const repository = { host: "github.com" as const, owner: "acme", name: "repo", canonicalUrl: "https://github.com/acme/repo" };
  const sha = "a".repeat(40);
  const pullRequest = { number: 7, title: "t", state: "open", draft: false, merged: false, html_url: "https://github.com/acme/repo/pull/7", updated_at: "2026-12-07T00:00:00Z", base: { ref: "main", sha, repo: { full_name: "acme/repo" } }, head: { ref: "feature", sha: "b".repeat(40), repo: { full_name: "acme/repo" } } };

  it("does not retry a rate-limited 403 and displays the reset time", async () => {
    const reset = Math.floor(Date.parse("2026-12-07T12:00:00Z") / 1000);
    const fetcher = vi.fn<typeof fetch>().mockResolvedValue(new Response(JSON.stringify({ message: "API rate limit exceeded" }), { status: 403, headers: { "x-ratelimit-reset": String(reset) } }));
    const sleep = vi.fn<(ms: number) => Promise<void>>().mockResolvedValue(undefined);
    const client = new GitHubPublicClient({ fetcher, sleep });
    const error: unknown = await client.getPullRequest(repository, 7).catch((cause: unknown) => cause);
    expect(error).toMatchObject({ code: "GITHUB_RATE_LIMITED" });
    expect((error as Error).message).toContain(new Date(reset * 1000).toISOString());
    expect(fetcher).toHaveBeenCalledTimes(1);
    expect(sleep).not.toHaveBeenCalled();
  });

  it("retries 503 twice with jittered exponential backoff and then succeeds", async () => {
    const fetcher = vi.fn<typeof fetch>()
      .mockResolvedValueOnce(new Response("service unavailable", { status: 503 }))
      .mockResolvedValueOnce(new Response("service unavailable", { status: 503 }))
      .mockResolvedValueOnce(Response.json(pullRequest));
    const sleep = vi.fn<(ms: number) => Promise<void>>().mockResolvedValue(undefined);
    const client = new GitHubPublicClient({ fetcher, sleep, random: () => 0.5 });
    const result = await client.getPullRequest(repository, 7);
    expect(result.baseSha).toBe(sha);
    expect(fetcher).toHaveBeenCalledTimes(3);
    expect(sleep.mock.calls.map(([ms]) => ms)).toEqual([500, 1_500]);
  });

  it("bounds persistent 5xx at two retries and then surfaces the classified error", async () => {
    const fetcher = vi.fn<typeof fetch>().mockResolvedValue(new Response("still down", { status: 503 }));
    const sleep = vi.fn<(ms: number) => Promise<void>>().mockResolvedValue(undefined);
    const client = new GitHubPublicClient({ fetcher, sleep, random: () => 0.5 });
    await expect(client.getPullRequest(repository, 7)).rejects.toMatchObject({ code: "GITHUB_API_UNAVAILABLE" });
    expect(fetcher).toHaveBeenCalledTimes(3);
    expect(sleep.mock.calls.map(([ms]) => ms)).toEqual([500, 1_500]);
  });

  it("shows validation guidance for a 422 without retrying", async () => {
    const fetcher = vi.fn<typeof fetch>().mockResolvedValue(new Response(JSON.stringify({ message: "Validation Failed" }), { status: 422, headers: { "retry-after": "120" } }));
    const sleep = vi.fn<(ms: number) => Promise<void>>().mockResolvedValue(undefined);
    const client = new GitHubPublicClient({ fetcher, sleep });
    const error: unknown = await client.getPullRequest(repository, 7).catch((cause: unknown) => cause);
    expect(error).toMatchObject({ code: "GITHUB_API_ERROR" });
    expect((error as Error).message).toContain("422");
    expect((error as Error).message).toContain("instead of retrying");
    expect((error as Error).message).toContain("Retry after 120.");
    expect(fetcher).toHaveBeenCalledTimes(1);
    expect(sleep).not.toHaveBeenCalled();
  });
  it.each([
    [401, {}, "GITHUB_API_ERROR"],
    [403, {}, "GITHUB_API_ERROR"],
    [404, {}, "REPOSITORY_NOT_FOUND_OR_PRIVATE"],
    [429, { "retry-after": "60" }, "GITHUB_RATE_LIMITED"]
  ] as const)("classifies non-retryable HTTP %s without retrying", async (status, headers, code) => {
    const fetcher = vi.fn<typeof fetch>().mockResolvedValue(new Response("error", { status, headers }));
    const sleep = vi.fn<(ms: number) => Promise<void>>().mockResolvedValue(undefined);
    const client = new GitHubPublicClient({ fetcher, sleep });
    await expect(client.getPullRequest(repository, 7)).rejects.toMatchObject({ code });
    expect(fetcher).toHaveBeenCalledTimes(1);
    expect(sleep).not.toHaveBeenCalled();
  });
});

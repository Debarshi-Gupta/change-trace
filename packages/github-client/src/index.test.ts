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
});

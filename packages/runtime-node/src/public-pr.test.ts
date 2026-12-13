import { describe, expect, it, vi } from "vitest";
import { strToU8, zipSync } from "fflate";
import { analyzePublicPullRequest, parseFullName } from "./index.js";

const repository = parseFullName("acme/widget")!;
const baseSha = "1".repeat(40);
const headSha = "2".repeat(40);

const prPayload = {
  number: 42, title: "Change core", state: "open", draft: false, merged: false,
  html_url: "https://github.com/acme/widget/pull/42", updated_at: "2026-12-07T00:00:00Z",
  base: { ref: "main", sha: baseSha, repo: { full_name: "acme/widget" } },
  head: { ref: "feature", sha: headSha, repo: { full_name: "contributor/widget" } }
};
const filesPayload = [
  { filename: "src/core.ts", status: "modified", additions: 1, deletions: 1, changes: 2, patch: "@@ -1 +1 @@\n-export const core = 1;\n+export const core = 2;" }
];
const utilSource = "import { core } from './core';\nexport const util = core;\n";

const baseArchive = zipSync({
  [`acme-widget-${baseSha.slice(0, 7)}/src/core.ts`]: strToU8("export const core = 1;"),
  [`acme-widget-${baseSha.slice(0, 7)}/src/util.ts`]: strToU8(utilSource)
});
const headArchive = zipSync({
  [`contributor-widget-${headSha.slice(0, 7)}/src/core.ts`]: strToU8("export const core = 2;"),
  [`contributor-widget-${headSha.slice(0, 7)}/src/util.ts`]: strToU8(utilSource)
});

/** URL-dispatching fake GitHub: PR metadata, changed files, then each immutable zipball. */
function fakeGithub(options: { files?: unknown; headArchive?: Uint8Array } = {}) {
  return vi.fn<typeof fetch>(async (input) => {
    const url = String(input);
    if (url.includes("/pulls/42/files")) return Response.json(options.files ?? filesPayload);
    if (url.includes("/pulls/42")) return Response.json(prPayload);
    if (url.includes(`/zipball/${headSha}`)) return new Response(options.headArchive ?? headArchive, { status: 200 });
    if (url.includes(`/zipball/${baseSha}`)) return new Response(baseArchive, { status: 200 });
    return new Response("Not Found", { status: 404 });
  });
}
const decode = (bytes: Uint8Array | undefined) => (bytes ? new TextDecoder().decode(bytes) : undefined);

describe("public pull request analysis over paired snapshots", () => {
  it("receives both immutable SHA snapshots and matches the expected content map (CT-011)", async () => {
    const fetcher = fakeGithub();
    const phases: string[] = [];
    const result = await analyzePublicPullRequest(repository, 42, { fetcher, onProgress: (phase) => phases.push(phase) });

    expect(result.base.sha).toBe(baseSha);
    expect(result.head.sha).toBe(headSha);
    expect(result.report.pullRequest.baseSha).toBe(baseSha);
    expect(result.report.pullRequest.headSha).toBe(headSha);

    const baseCore = result.base.files.find((file) => file.path === "src/core.ts");
    const headCore = result.head.files.find((file) => file.path === "src/core.ts");
    expect(decode(baseCore?.bytes)).toBe("export const core = 1;");
    expect(decode(headCore?.bytes)).toBe("export const core = 2;");
    expect(baseCore?.sha256).not.toBe(headCore?.sha256);
    expect(decode(result.head.files.find((file) => file.path === "src/util.ts")?.bytes)).toBe(utilSource);

    const urls = fetcher.mock.calls.map((call) => String(call[0]));
    expect(urls.some((url) => url.includes(`/zipball/${baseSha}`))).toBe(true);
    expect(urls.some((url) => url.includes(`/zipball/${headSha}`))).toBe(true);
    expect(phases).toEqual(["resolve_pr", "list_files", "download_base", "download_head", "extract_base", "extract_head", "parse_base", "parse_head", "analyze"]);
    for (const phase of ["resolve_pr", "list_files", "download_base", "download_head", "extract_base", "extract_head", "parse_base", "parse_head", "analysis"]) {
      expect(result.report.diagnostics.durationsMs[phase]).toBeTypeOf("number");
      expect(result.report.diagnostics.durationsMs[phase]).toBeGreaterThanOrEqual(0);
    }
  });

  it("rejects a truncated archive stream with ARCHIVE_INVALID and produces no partial report (CT-012)", async () => {
    const truncated = headArchive.slice(0, headArchive.length - 12);
    const fetcher = fakeGithub({ headArchive: truncated });
    await expect(analyzePublicPullRequest(repository, 42, { fetcher })).rejects.toMatchObject({ code: "ARCHIVE_INVALID" });
    expect(fetcher.mock.calls.some((call) => String(call[0]).includes(`/zipball/${baseSha}`))).toBe(true);
  });

  it("explains an anonymous 404 as public-only with a single unauthenticated request (CT-053)", async () => {
    const fetcher = vi.fn<typeof fetch>().mockResolvedValue(new Response("Not Found", { status: 404 }));
    const error: unknown = await analyzePublicPullRequest(repository, 42, { fetcher }).catch((cause: unknown) => cause);
    expect(error).toMatchObject({ code: "REPOSITORY_NOT_FOUND_OR_PRIVATE" });
    expect(error).toBeInstanceOf(Error);
    expect((error as Error).message).toContain("public mode");
    expect(fetcher).toHaveBeenCalledTimes(1);
    const [url, init] = fetcher.mock.calls[0]!;
    expect(String(url)).toContain("/pulls/42");
    expect(Object.keys((init as RequestInit).headers ?? {})).not.toContain("Authorization");
  });

  it("keeps analyzing at the configured file cap and marks completeness PARTIAL with the limit reason (CT-010)", async () => {
    const fetcher = fakeGithub({ files: [...filesPayload, { filename: "docs/notes.md", status: "modified", additions: 1, deletions: 0, changes: 1 }] });
    const result = await analyzePublicPullRequest(repository, 42, { fetcher, maxFiles: 1 });
    expect(result.report.completeness.status).toBe("PARTIAL");
    expect(result.report.completeness.truncations).toContainEqual(expect.stringContaining("file cap"));
    expect(result.report.summary.changedFiles).toBeGreaterThan(0);
  });
});

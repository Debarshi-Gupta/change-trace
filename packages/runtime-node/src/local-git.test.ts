import { describe, expect, it } from "vitest";
import { analyzeLocalGitComparison } from "./local-git.js";

describe("local Git analysis", () => {
  it("analyzes immutable local commits through the shared report contract", async () => {
    const result = await analyzeLocalGitComparison(process.cwd(), "HEAD", "HEAD", { maxFiles: 100, maxBytes: 32 * 1024 * 1024 });
    expect(result.report.repository).toMatchObject({ host: "local", visibility: "local" });
    expect(result.report.pullRequest.baseSha).toMatch(/^[a-f0-9]{40}$/);
    expect(result.report.pullRequest.headSha).toBe(result.report.pullRequest.baseSha);
    expect(result.report.changes).toEqual([]);
    expect(result.report.completeness.limitations).toContain("The report was derived from immutable local Git objects; uncommitted working-tree changes are excluded.");
  }, 20_000);

  it("rejects missing revisions and honors cancellation before starting Git", async () => {
    await expect(analyzeLocalGitComparison(process.cwd(), "no-such-change-trace-ref")).rejects.toMatchObject({ code: "INVALID_REVISION" });
    const controller = new AbortController();
    controller.abort();
    await expect(analyzeLocalGitComparison(process.cwd(), "HEAD", "HEAD", { signal: controller.signal })).rejects.toMatchObject({ code: "CANCELLED" });
  });
});

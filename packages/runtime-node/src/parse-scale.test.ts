import { describe, expect, it } from "vitest";
import { parseSourcesInNodeWithStats } from "@changetrace/parser-adapters/node";
import { NODE_ARCHIVE_LIMITS } from "./index.js";

const sha = "a".repeat(40);

/** Verifies the Node/CLI/Action parse budget is the archive selection cap, not a silent lower slice. */
describe("node parse scale", () => {
  it("parses 10,000 selected source files with no budget-driven omission", async () => {
    const encoder = new TextEncoder();
    const files = Array.from({ length: NODE_ARCHIVE_LIMITS.maxSelectedFiles }, (_, index) => ({
      path: `src/Module${String(index).padStart(5, "0")}.ts`,
      bytes: encoder.encode(`export const value${index} = ${index};`)
    }));
    const startedAt = performance.now();
    const stats = await parseSourcesInNodeWithStats(files, sha, NODE_ARCHIVE_LIMITS.maxSelectedFiles);
    const elapsedMs = Math.round(performance.now() - startedAt);
    console.log(`[parse-scale] 10,000 files parsed in ${elapsedMs} ms`);
    expect(stats.candidates).toBe(10_000);
    expect(stats.parsed).toHaveLength(10_000);
    expect(stats.skippedByCap).toBe(0);
  }, 180_000);
});

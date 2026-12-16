import { describe, expect, it } from "vitest";
import { parseSourcesInBrowserWithStats } from "./browser.js";

const sha = "1".repeat(40);

describe("browser parser selection", () => {
  it("counts supported candidates and reports files skipped by a zero parse cap", async () => {
    const files = [
      { path: "src/z-last.ts", bytes: new TextEncoder().encode("export const last = true;") },
      { path: "src/a-first.ts", bytes: new TextEncoder().encode("export const first = true;") },
      { path: "README.md", bytes: new TextEncoder().encode("not source") }
    ];
    const result = await parseSourcesInBrowserWithStats(files, sha, 0, ["src/z-last.ts"]);
    expect(result).toEqual({ parsed: [], candidates: 2, skippedByCap: 2 });
  });
});

import { describe, expect, it } from "vitest";
import { analysisCacheKey, readCachedAnalysis } from "./analysis-cache.js";

const repository = { host: "github.com" as const, owner: "acme", name: "orders", canonicalUrl: "https://github.com/acme/orders" };
const shaA = "a".repeat(40), shaB = "b".repeat(40);

describe("browser-local report cache", () => {
  it("isolates cache keys by repository, revision pair, and pull request", async () => {
    const key = await analysisCacheKey(repository, shaA, shaB, 142);
    expect(key).toMatch(/^[a-f0-9]{64}$/);
    expect(await analysisCacheKey(repository, shaB, shaA, 142)).not.toBe(key);
    expect(await analysisCacheKey(repository, shaA, shaB, 143)).not.toBe(key);
    expect(await analysisCacheKey({ ...repository, name: "billing", canonicalUrl: "https://github.com/acme/billing" }, shaA, shaB, 142)).not.toBe(key);
  });

  it("degrades to uncached analysis when IndexedDB is unavailable", async () => {
    const result = await readCachedAnalysis(repository, shaA, shaB, 142);
    expect(result.report).toBeUndefined();
    expect(result.notice).toMatch(/storage is unavailable/i);
  });
});

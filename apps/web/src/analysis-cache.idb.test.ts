// @vitest-environment jsdom
import "fake-indexeddb/auto";
import { beforeEach, describe, expect, it } from "vitest";
import type { AnalysisReport } from "@changetrace/contracts";
import { analysisCacheKey, clearAnalysisCache, readCachedAnalysis, writeCachedAnalysis } from "./analysis-cache.js";

const repository = { host: "github.com" as const, owner: "acme", name: "orders", canonicalUrl: "https://github.com/acme/orders" };
const baseSha = "a".repeat(40), headSha = "b".repeat(40);

function report(overrides: Partial<AnalysisReport> = {}): AnalysisReport {
  return {
    schemaVersion: "1.0", reportId: "ct-acme-orders-pr7", generatedAt: "2026-12-11T00:00:00.000Z",
    engine: { version: "0.1.0", parserVersions: { "web-tree-sitter": "0.27.2", java: "0.23.5", typescript: "0.23.2", tsx: "0.23.2", javascript: "0.25.0" }, ruleSetVersion: "1.0" },
    repository: { host: "github.com", owner: "acme", name: "orders", url: "https://github.com/acme/orders", visibility: "public" },
    pullRequest: { number: 7, title: "Cache fixture", url: "https://github.com/acme/orders/pull/7", state: "open", draft: false, merged: false, baseSha, headSha, baseRef: "main", headRef: "feature" },
    completeness: { status: "PARTIAL", supportedLanguages: ["typescript"], unsupportedFiles: 0, ignoredFiles: 0, parserErrors: 0, truncations: [], limitations: [] },
    summary: { changedFiles: 1, changedSymbols: 1, impactedServices: 1, impactedNodes: 1, contractsChanged: 0, candidateTests: 0, findingsBySeverity: {} },
    changes: [{ id: "change:src/a.ts", status: "MODIFIED", oldPath: "src/a.ts", newPath: "src/a.ts", additions: 1, deletions: 1, patchAvailable: true, isGenerated: false, category: "SOURCE", symbolChanges: [], limitations: [] }],
    evidence: [{ evidenceId: "ev:a", snapshotSha: headSha, path: "src/a.ts", startLine: 2, evidenceKind: "AST_IMPORT" }],
    graph: { nodes: [{ id: "FILE:src/a.ts", type: "FILE", label: "a.ts", path: "src/a.ts", changed: true }], edges: [], impactPaths: [] },
    contracts: [], candidateTests: [], recommendedTests: [], testsExecuted: [], coverageEvidence: [], verificationGaps: [], findings: [],
    risk: { index: 0, recommendation: "READY_FOR_VERIFICATION", factors: [], caveat: "Heuristic." },
    diagnostics: { durationsMs: {}, counters: {}, warnings: [] },
    ...overrides
  };
}

beforeEach(async () => { await clearAnalysisCache(); });

describe("IndexedDB report cache isolation and retention (CT-063)", () => {
  it("round-trips a report for the exact repository, pull request and revision pair", async () => {
    await writeCachedAnalysis(repository, report());
    const hit = await readCachedAnalysis(repository, baseSha, headSha, 7);
    expect(hit.report?.reportId).toBe("ct-acme-orders-pr7");
    expect(await readCachedAnalysis(repository, headSha, baseSha, 7)).toEqual({});
    expect(await readCachedAnalysis(repository, baseSha, headSha, 8)).toEqual({});
    expect(await readCachedAnalysis({ ...repository, name: "billing", canonicalUrl: "https://github.com/acme/billing" }, baseSha, headSha, 7)).toEqual({});
  });

  it("clears every cached report and key when requested", async () => {
    await writeCachedAnalysis(repository, report());
    await clearAnalysisCache();
    expect(await readCachedAnalysis(repository, baseSha, headSha, 7)).toEqual({});
    const staleKey = await analysisCacheKey(repository, baseSha, headSha, 7);
    const db = await new Promise<IDBDatabase>((resolve, reject) => { const request = indexedDB.open("changetrace-cache"); request.onsuccess = () => resolve(request.result); request.onerror = () => reject(request.error); });
    const entry = await new Promise<unknown>((resolve, reject) => { const request = db.transaction("reports", "readonly").objectStore("reports").get(staleKey); request.onsuccess = () => resolve(request.result); request.onerror = () => reject(request.error); });
    db.close();
    expect(entry).toBeUndefined();
  });

  it("stores report metadata only and never source text", async () => {
    await writeCachedAnalysis(repository, report());
    const db = await new Promise<IDBDatabase>((resolve, reject) => { const request = indexedDB.open("changetrace-cache"); request.onsuccess = () => resolve(request.result); request.onerror = () => reject(request.error); });
    const entries = await new Promise<unknown[]>((resolve, reject) => { const request = db.transaction("reports", "readonly").objectStore("reports").getAll(); request.onsuccess = () => resolve(request.result); request.onerror = () => reject(request.error); });
    db.close();
    const payload = JSON.stringify(entries);
    expect(payload).toContain("src/a.ts");
    expect(payload).not.toContain("export function");
    expect(payload).not.toContain("const secret");
    expect(payload).not.toContain("sourceText");
  });

  it("expires entries older than seven days and removes the stale key", async () => {
    await writeCachedAnalysis(repository, report());
    const key = await analysisCacheKey(repository, baseSha, headSha, 7);
    const db = await new Promise<IDBDatabase>((resolve, reject) => { const request = indexedDB.open("changetrace-cache"); request.onsuccess = () => resolve(request.result); request.onerror = () => reject(request.error); });
    await new Promise<void>((resolve, reject) => {
      const transaction = db.transaction("reports", "readwrite");
      const store = transaction.objectStore("reports");
      const get = store.get(key);
      get.onsuccess = () => {
        const entry = get.result as { createdAt: number; lastUsedAt: number } | undefined;
        if (entry) { entry.createdAt = Date.now() - 8 * 24 * 60 * 60 * 1000; entry.lastUsedAt = entry.createdAt; store.put(entry); }
      };
      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error);
    });
    db.close();
    expect(await readCachedAnalysis(repository, baseSha, headSha, 7)).toEqual({});
  });
});

// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import type { AnalysisReport } from "@changetrace/contracts";
import { App } from "./App";

/** Shared stub state; hoisted so the module mock below can close over it. */
const mocks = vi.hoisted(() => ({
  getPullRequest: undefined as unknown as (...args: unknown[]) => Promise<unknown>,
  listPullRequestFiles: undefined as unknown as (...args: unknown[]) => Promise<unknown>,
  workerMode: "respond" as "respond" | "hang",
  workerTerminated: false,
  liveReport: undefined as unknown as () => AnalysisReport,
  metadata: undefined as unknown,
  files: undefined as unknown
}));

vi.mock("@changetrace/github-client", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@changetrace/github-client")>();
  class GitHubPublicClient {
    getPullRequest(...args: unknown[]) { return mocks.getPullRequest(...args); }
    listPullRequestFiles(...args: unknown[]) { return mocks.listPullRequestFiles(...args); }
  }
  return { ...actual, GitHubPublicClient } as typeof actual;
});

const baseSha = "a".repeat(40);
const headSha = "b".repeat(40);

/** Schema-valid live report with two changed files (one with patch, one without), two evidenced edges and one coverage record. */
function buildLiveReport(): AnalysisReport {
  return {
    schemaVersion: "1.0", reportId: "ct-acme-app-pr7", generatedAt: "2026-12-06T00:00:00.000Z",
    engine: { version: "0.1.0", parserVersions: { "web-tree-sitter": "0.27.2" }, ruleSetVersion: "1.0" },
    repository: { host: "github.com", owner: "acme", name: "app", url: "https://github.com/acme/app", visibility: "public" },
    pullRequest: { number: 7, title: "Update service", url: "https://github.com/acme/app/pull/7", state: "open", draft: false, merged: false, baseSha, headSha, baseRef: "main", headRef: "feature" },
    completeness: { status: "PARTIAL", supportedLanguages: ["typescript"], unsupportedFiles: 0, ignoredFiles: 0, parserErrors: 0, truncations: ["The changed-file list reached the documented GitHub or configured file cap; only the listed changed files were analyzed."], limitations: ["Static analysis only; tests were not executed."] },
    summary: { changedFiles: 2, changedSymbols: 1, impactedServices: 0, impactedNodes: 3, contractsChanged: 0, candidateTests: 0, findingsBySeverity: {} },
    changes: [
      { id: "change:src/service.ts", status: "MODIFIED", oldPath: "src/service.ts", newPath: "src/service.ts", additions: 1, deletions: 0, patchAvailable: true, isGenerated: false, category: "SOURCE", symbolChanges: [], limitations: [] },
      { id: "change:src/legacy.ts", status: "MODIFIED", oldPath: "src/legacy.ts", newPath: "src/legacy.ts", additions: 1, deletions: 0, patchAvailable: false, isGenerated: false, category: "SOURCE", symbolChanges: [], limitations: [] }
    ],
    evidence: [
      { evidenceId: "ev:service-import", snapshotSha: headSha, path: "src/service.ts", startLine: 4, startColumn: 1, evidenceKind: "AST_IMPORT" },
      { evidenceId: "ev:legacy-call", snapshotSha: headSha, path: "src/legacy.ts", startLine: 9, startColumn: 3, evidenceKind: "AST_CALL" }
    ],
    graph: {
      nodes: [
        { id: "FILE:src/service.ts", type: "FILE", label: "service.ts", path: "src/service.ts", changed: true },
        { id: "FILE:src/legacy.ts", type: "FILE", label: "legacy.ts", path: "src/legacy.ts", changed: true },
        { id: "FILE:src/other.ts", type: "FILE", label: "other.ts", path: "src/other.ts" }
      ],
      edges: [
        { id: "edge:service", from: "FILE:src/service.ts", to: "FILE:src/other.ts", type: "IMPORTS", confidence: "CONFIRMED", detector: "tree-sitter-local-import", ruleVersion: "1.0", evidence: [{ evidenceId: "ev:service-import", snapshotSha: headSha, path: "src/service.ts", startLine: 4, startColumn: 1, evidenceKind: "AST_IMPORT" }] },
        { id: "edge:legacy", from: "FILE:src/legacy.ts", to: "FILE:src/other.ts", type: "CALLS", confidence: "PROBABLE", detector: "tree-sitter-unique-local-call", ruleVersion: "1.0", evidence: [{ evidenceId: "ev:legacy-call", snapshotSha: headSha, path: "src/legacy.ts", startLine: 9, startColumn: 3, evidenceKind: "AST_CALL" }], limitations: ["Unique lexical match only; overload, dynamic dispatch, and runtime resolution are not established."] }
      ],
      impactPaths: [{ id: "path:1", seedNodeId: "FILE:src/service.ts", impactedNodeId: "FILE:src/other.ts", edgeIds: ["edge:service"], depth: 1, confidence: "CONFIRMED" }]
    },
    contracts: [], candidateTests: [], recommendedTests: [], testsExecuted: [],
    coverageEvidence: [{ id: "coverage:coverage/lcov.info", reportPath: "coverage/lcov.info", reportSha256: "1".repeat(64), revisionSha: headSha, revisionStatus: "CURRENT", changedFiles: ["src/service.ts"], hitLines: 1, evidenceIds: ["ev:coverage:head:coverage/lcov.info"], limitation: "Matching report revision; line hits identify changed executable lines only and do not establish assertion quality or test success." }],
    verificationGaps: [], findings: [],
    risk: { index: 12, recommendation: "CAUTION", factors: [{ ruleId: "PROBABLE_IMPACT", points: 4 }], caveat: "Deterministic review heuristic; not a calibrated probability of failure or release safety." },
    diagnostics: { durationsMs: {}, counters: {}, warnings: [] }
  };
}

async function runLiveAnalysis() {
  render(<App />);
  fireEvent.change(screen.getByLabelText("Repository or pull request URL"), { target: { value: "https://github.com/acme/app" } });
  fireEvent.change(screen.getByLabelText("Pull request number"), { target: { value: "7" } });
  fireEvent.click(screen.getAllByRole("button", { name: /analyze public pr/i })[0]!);
  await screen.findByText("LIVE ANALYSIS");
}

beforeEach(() => {
  window.history.replaceState({}, "", "/");
  mocks.metadata = { number: 7, title: "Update service", state: "open", draft: false, merged: false, htmlUrl: "https://github.com/acme/app/pull/7", baseSha, headSha, baseRef: "main", headRef: "feature", baseRepository: "acme/app", headRepository: "acme/app", isFork: false, updatedAt: "2026-12-06T00:00:00Z" };
  mocks.files = {
    files: [
      { filename: "src/service.ts", status: "modified", additions: 1, deletions: 0, changes: 1, patch: "@@ -1 +1,2 @@\n export const a = 1;\n+export const b = 2;" },
      { filename: "src/legacy.ts", status: "modified", additions: 1, deletions: 0, changes: 1 }
    ],
    truncated: false
  };
  mocks.getPullRequest = vi.fn(async () => mocks.metadata);
  mocks.listPullRequestFiles = vi.fn(async () => mocks.files);
  mocks.workerMode = "respond";
  mocks.workerTerminated = false;
  mocks.liveReport = buildLiveReport;
  vi.stubEnv("VITE_ARCHIVE_PROXY_URL", "https://archive-proxy.example.workers.dev");
  vi.stubGlobal("ResizeObserver", class { observe() { /* no-op */ } unobserve() { /* no-op */ } disconnect() { /* no-op */ } });
  const chunk = new Uint8Array([0x50, 0x4b, 0x03, 0x04]);
  vi.stubGlobal("fetch", vi.fn(async () => ({
    ok: true, status: 200, headers: { get: () => null },
    body: {
      getReader() {
        let sent = false;
        return {
          read: async () => (sent ? { done: true, value: undefined } : ((sent = true), { done: false, value: chunk })),
          releaseLock() { /* no-op */ },
          cancel: async () => { /* no-op */ }
        };
      }
    }
  } as unknown as Response)));
  class StubWorker {
    onmessage: ((event: MessageEvent) => void) | null = null;
    onerror: ((event: unknown) => void) | null = null;
    constructor(_url: unknown, _options?: unknown) {}
    postMessage(data: { id: string }) {
      if (mocks.workerMode === "hang") return;
      queueMicrotask(() => this.onmessage?.({ data: { id: data.id, kind: "result", report: mocks.liveReport() } } as MessageEvent));
    }
    terminate() { mocks.workerTerminated = true; }
  }
  vi.stubGlobal("Worker", StubWorker);
  if (typeof crypto.randomUUID !== "function") Object.defineProperty(crypto, "randomUUID", { value: () => "00000000-0000-4000-8000-000000000000", configurable: true });
});

afterEach(() => {
  cleanup();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("live report review surfaces (Session 08 delta)", () => {
  it("shows bounded patch hunks when a patch exists and a disclosed file-level fallback when it is absent (CT-049)", async () => {
    await runLiveAnalysis();
    fireEvent.click(screen.getByRole("button", { name: "Changes" }));
    const serviceButton = screen.getByRole("button", { name: /src\/service\.ts/ });
    const legacyButton = screen.getByRole("button", { name: /src\/legacy\.ts/ });
    expect(serviceButton.textContent).toContain("patch available");
    expect(legacyButton.textContent).toContain("patch unavailable");
    // First change is selected by default and its retained PR patch text renders in the bounded viewer.
    let preview = document.querySelector("section.patch-preview")!;
    expect(preview.getAttribute("aria-live")).toBe("polite");
    expect(preview.textContent).toContain("src/service.ts");
    expect(preview.textContent).toContain("@@ -1 +1,2 @@");
    expect(preview.textContent).toContain("+export const b = 2;");
    // Selecting the patch-absent file keeps status/category/line counts and discloses the missing patch instead of guessing.
    fireEvent.click(legacyButton);
    preview = document.querySelector("section.patch-preview")!;
    expect(preview.textContent).toContain("src/legacy.ts");
    expect(preview.textContent).toContain("No bounded PR patch text is available for this file. ChangeTrace still provides the file status, category, line counts, graph links, and source evidence.");
    expect(preview.querySelector("pre")).toBeNull();
    expect(legacyButton.textContent).toContain("+1 −0");
    // Patch text stays ephemeral: the disclaimer is visible and no patch leaks into the report preview elsewhere.
    expect(screen.getByText(/PR patch text stays in this page's temporary memory/i)).toBeTruthy();
  });

  it("opens a selectable edge evidence drawer with path, range, SHA, detector, confidence and limitations (CT-050)", async () => {
    await runLiveAnalysis();
    fireEvent.click(screen.getByRole("button", { name: "Impact graph" }));
    const panel = document.querySelector<HTMLElement>("aside.evidence-panel")!;
    expect(panel.getAttribute("aria-live")).toBe("polite");
    expect(panel.textContent).toContain("SELECTED EDGE EVIDENCE");
    // First edge is selected by default.
    expect(panel.querySelector("h3")?.textContent).toBe("service.ts → other.ts");
    expect(panel.textContent).toContain("src/service.ts:4:1");
    expect(panel.textContent).toContain(`Snapshot ${headSha}`);
    expect(panel.textContent).toContain("AST_IMPORT");
    expect(panel.textContent).toContain("IMPORTS · tree-sitter-local-import · rule 1.0 · CONFIRMED");
    const serviceEdgeButton = within(panel).getByRole("button", { name: /service\.ts → other\.ts/ });
    expect(serviceEdgeButton.getAttribute("aria-pressed")).toBe("true");
    // Selecting the second edge re-renders the drawer with that edge's evidence and limitations.
    const legacyEdgeButton = within(panel).getByRole("button", { name: /legacy\.ts → other\.ts/ });
    expect(legacyEdgeButton.getAttribute("aria-pressed")).toBe("false");
    fireEvent.click(legacyEdgeButton);
    expect(legacyEdgeButton.getAttribute("aria-pressed")).toBe("true");
    expect(panel.querySelector("h3")?.textContent).toBe("legacy.ts → other.ts");
    expect(panel.textContent).toContain("src/legacy.ts:9:3");
    expect(panel.textContent).toContain("CALLS · tree-sitter-unique-local-call · rule 1.0 · PROBABLE");
    expect(panel.textContent).toContain("Unique lexical match only; overload, dynamic dispatch, and runtime resolution are not established.");
    expect(within(panel).getByRole("button", { name: /legacy\.ts → other\.ts/ }).getAttribute("aria-pressed")).toBe("true");
  });

  it("lists coverage revision evidence with its revision status and report SHA in the live report", async () => {
    await runLiveAnalysis();
    fireEvent.click(screen.getByRole("button", { name: "Tests" }));
    expect(screen.getByText("Coverage revision evidence")).toBeTruthy();
    expect(screen.getByText("coverage/lcov.info")).toBeTruthy();
    expect(screen.getByText("CURRENT")).toBeTruthy();
    expect(screen.getByText(/1 changed-line hits · report SHA-256/)).toBeTruthy();
    expect(screen.getByText(/Matching report revision; line hits identify changed executable lines only/)).toBeTruthy();
  });

  it("surfaces engine configuration warnings in the completeness banner (WP-6.5)", async () => {
    const report = buildLiveReport();
    mocks.liveReport = () => ({ ...report, diagnostics: { ...report.diagnostics, warnings: ["test config: ignore.paths is not applied by this engine version; use the runtime ignore option."] } });
    await runLiveAnalysis();
    expect(screen.getByText(/ignore\.paths is not applied by this engine version/)).toBeTruthy();
  });

  it("displays the completeness status and the file-cap limit reason in the live coverage panel (CT-010)", async () => {
    await runLiveAnalysis();
    const panel = document.querySelector(".evidence-panel")!;
    expect(panel.querySelector("h3")?.textContent).toBe("PARTIAL");
    expect(panel.textContent).toContain("The changed-file list reached the documented GitHub or configured file cap; only the listed changed files were analyzed.");
  });

  it("rejects a pull request above the browser 100-file cap with no partial report (NFR-004)", async () => {
    mocks.files = { files: [{ filename: "src/service.ts", status: "modified", additions: 1, deletions: 0, changes: 1 }], truncated: true };
    render(<App />);
    fireEvent.change(screen.getByLabelText("Repository or pull request URL"), { target: { value: "https://github.com/acme/app" } });
    fireEvent.change(screen.getByLabelText("Pull request number"), { target: { value: "7" } });
    fireEvent.click(screen.getAllByRole("button", { name: /analyze public pr/i })[0]!);
    const alert = await screen.findByRole("alert");
    expect(alert.textContent).toContain("exceeds the browser limit of 100 changed files");
    expect(alert.textContent).toContain("No partial report was created");
    expect(screen.queryByText("LIVE ANALYSIS")).toBeNull();
    expect(mocks.workerTerminated).toBe(false);
  });

  it("cancels a running analysis with an explicit cancelled message and no complete-looking report (CT-054)", async () => {
    mocks.workerMode = "hang";
    render(<App />);
    fireEvent.change(screen.getByLabelText("Repository or pull request URL"), { target: { value: "https://github.com/acme/app" } });
    fireEvent.change(screen.getByLabelText("Pull request number"), { target: { value: "7" } });
    fireEvent.click(screen.getAllByRole("button", { name: /analyze public pr/i })[0]!);
    const cancelButton = await screen.findByRole("button", { name: "Cancel" });
    fireEvent.click(cancelButton);
    const alert = await screen.findByRole("alert");
    expect(alert.textContent).toContain("Analysis cancelled. No partial report was created.");
    expect(mocks.workerTerminated).toBe(true);
    expect(screen.queryByText("LIVE ANALYSIS")).toBeNull();
    expect(document.querySelector("section.patch-preview")).toBeNull();
    expect(document.querySelector("aside.evidence-panel")).toBeNull();
  });
});

import type { AnalysisReport } from "@changetrace/contracts";
import type { ParsedSourceFile } from "@changetrace/parser-adapters";
import type { SnapshotAnalysisInput } from "./index.js";

const BASE_SHA = "a".repeat(40);
const HEAD_SHA = "b".repeat(40);
const TEST_FILE = { path: "src/models/User.test.ts", text: "import { User } from './User'; describe('User', () => { it('has an id', () => { expect({ id: '1' } satisfies User).toBeTruthy(); }); });", sha256: "e".repeat(64) };
export const PARITY_FIXTURE = {
  repository: { host: "github.com" as const, owner: "fixture", name: "parity", canonicalUrl: "https://github.com/fixture/parity" },
  pullRequest: { number: 7, title: "Update user model", state: "open" as const, draft: false, merged: false, htmlUrl: "https://github.com/fixture/parity/pull/7", baseSha: BASE_SHA, headSha: HEAD_SHA, baseRef: "main", headRef: "feature", baseRepository: "fixture/parity", headRepository: "fixture/parity", isFork: false, updatedAt: "2026-12-05T00:00:00Z" },
  changedFiles: [{ filename: "src/models/User.ts", status: "modified", additions: 1, deletions: 0, changes: 1 }],
  base: [
    { path: "src/models/User.ts", text: "export interface User { id: string; }", sha256: "1".repeat(64) },
    { path: "src/services/user.ts", text: "import { User } from '../models/User'; export function readUser(user: User) { return user.id; }", sha256: "2".repeat(64) },
    { path: "src/controllers/user.ts", text: "import { readUser } from '../services/user'; export function getUser(user: { id: string }) { return readUser(user); }", sha256: "3".repeat(64) },
    TEST_FILE
  ],
  head: [
    { path: "src/models/User.ts", text: "export interface User { id: string; displayName: string; }", sha256: "4".repeat(64) },
    { path: "src/services/user.ts", text: "import { User } from '../models/User'; export function readUser(user: User) { return user.id; }", sha256: "2".repeat(64) },
    { path: "src/controllers/user.ts", text: "import { readUser } from '../services/user'; export function getUser(user: { id: string }) { return readUser(user); }", sha256: "3".repeat(64) },
    TEST_FILE
  ],
  generatedAt: "2026-12-05T00:00:00.000Z"
} as const;

export function createParityInput(parsedBase: readonly ParsedSourceFile[], parsedHead: readonly ParsedSourceFile[]): SnapshotAnalysisInput {
  const snapshot = (sha: string, files: readonly { path: string; text: string; sha256: string }[]) => {
    const encoded = files.map((file) => ({ path: file.path, bytes: new TextEncoder().encode(file.text), sha256: file.sha256 }));
    return { sha, files: encoded, skipped: [], stats: { compressedBytes: 123, entries: encoded.length, expandedBytes: encoded.reduce((sum, file) => sum + file.bytes.byteLength, 0), selectedBytes: encoded.reduce((sum, file) => sum + file.bytes.byteLength, 0), selectedFiles: encoded.length } };
  };
  return { repository: PARITY_FIXTURE.repository, pullRequest: PARITY_FIXTURE.pullRequest, changedFiles: PARITY_FIXTURE.changedFiles, base: snapshot(BASE_SHA, PARITY_FIXTURE.base), head: snapshot(HEAD_SHA, PARITY_FIXTURE.head), parsedBase, parsedHead, generatedAt: PARITY_FIXTURE.generatedAt, correlationId: "parity-fixture" };
}

export function canonicalParityReport(report: AnalysisReport): Omit<AnalysisReport, "diagnostics"> & { diagnostics: Omit<AnalysisReport["diagnostics"], "durationsMs" | "correlationId"> & { durationsMs: Record<string, number> } } {
  const { correlationId: _correlationId, ...diagnostics } = report.diagnostics;
  return { ...report, diagnostics: { ...diagnostics, durationsMs: {} } };
}

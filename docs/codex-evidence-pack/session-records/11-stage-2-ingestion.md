# Session Record 11 — Stage 2 ingestion completeness

Date: 7 December 2026 (Asia/Kolkata)
Prompt: continued under [`12-proceed-with-execution.md`](../prompts/12-proceed-with-execution.md) (SHA-256 `514B29E61C0DBC08BBBFDD26BB9248E1542FFAE3BBE128C15D217D870674B281`) — no new participant prompt was supplied for this stage
Agent / model / mode: **Codex**, **GPT 6 Luna**, **High** reasoning mode (participant-reported; not telemetry-verified)
Authoritative specification: [`docs/changetrace-lld.md`](../../changetrace-lld.md) SHA-256 `35927063D230A301DF2330EE439EECE972EBE59458CA119E483F1B5C2029A3E7`
Roadmap: [`docs/implementation-plan.md`](../../implementation-plan.md) v1.0, Stage 2 (tasks 2.1–2.10)

## Starting state and objective

HEAD `448a2527fa18719dd1d3912f4629658939931f18`, branch `main`, equal to `origin/main`; Session 09–10 documentation edits present and unstaged. Objective: execute roadmap **Stage 2 (Ingestion, Workstream A 70% → 95%)** — close every open FR-001–005 acceptance gap with named tests, validate the browser caps against a benchmark fixture, run full validation, and refresh all status/evidence documentation. No deployment, publication, staging, commit, push, tag, release or PR was authorized or performed.

## Tasks 2.1–2.10 (all DONE)

| Task | What was implemented | Named evidence (all green, Node v24.23.0) |
|---|---|---|
| 2.1 Paired archives | New `packages/runtime-node/src/public-pr.test.ts` fetches base and head zipballs at exact immutable SHAs through `analyzePublicPullRequest` | "receives both immutable SHA snapshots and matches the expected content map (CT-011)" — content map `core.ts` 1→2, `util.ts` identical, distinct sha256, full phase list |
| 2.2 Truncated stream | Same file: head zipball sliced 12 bytes short | "rejects a truncated archive stream with ARCHIVE_INVALID and produces no partial report (CT-012)" |
| 2.3 Rename confidence | `analysis-core` classification now checks GitHub `renamed` status then content hashes; new optional `FileChange.confidence` in contracts (additive vs LLD §9.4) | "confirms an exact-content rename and downgrades an altered move to Possible (CT-019)" — `RENAMED`/`CONFIRMED` vs `MOVED`/`POSSIBLE` |
| 2.4 Binary inventory | Deterministic binary-extension regex → `BINARY` category + `diagnostics.counters.binaryFiles` (also counted in `unsupportedFiles`) | "surfaces binary and unsupported-language change counts (CT-020)" — PNG + `.py` fixture |
| 2.5 Migration wording | `MIGRATION` classification with deferred-semantics limitation; finding recommends schema review and states "no semantic compatibility claim" | "classifies a Flyway migration and recommends schema review without a semantic claim (CT-061)" |
| 2.6 Private 404 | `public-pr.test.ts`: stubbed 404 → typed error with public-mode wording | "explains an anonymous 404 as public-only with a single unauthenticated request (CT-053)" — exactly 1 fetch, no `Authorization` header |
| 2.7 3,000-file boundary | `listPullRequestFiles` truncation → `fileListIncomplete` → `completeness.status = PARTIAL` + truncation string (LLD L1403 "Report partial"); `analyzePublicPullRequest` no longer throws `PR_FILE_LIST_INCOMPLETE`; dead CLI exit-4 branch removed (exit 4 keeps `ARCHIVE_TOO_LARGE`/`REPOSITORY_LIMIT`); limit reason rendered in Markdown "## Completeness limits" and the web ANALYSIS COVERAGE panel | Three-layer: `github-client` 30-page/3,000-file cap test; `runtime-node` integration at `maxFiles: 1`; `analysis-core` unit; `reporting` + `web` display tests |
| 2.8 Submodule gitlink | ZIP central-directory external attributes mode 0160000 → `skipped: submodule_not_hydrated` | "marks an LFS pointer and a submodule gitlink as not hydrated in both snapshots with no false source content (CT-017)" |
| 2.9 Retry policy | `GitHubPublicClient.request()`: 5xx ≤2 retries, 500/1,500 ms × `(0.8 + random×0.4)` jitter, injectable `sleep`/`random`; rate-limit 403/429 and classified 4xx never retried (reset ISO time displayed); 422 → `GITHUB_API_ERROR` "instead of retrying"; archive fetch: single 502/503 retry (6th param `sleep`) | `github-client` 4 tests — "bounded transient retry policy (CT-059)"; `runtime-node` archive retry incl. 404-never-retried |
| 2.10 Caps benchmark | New `packages/runtime-browser/src/caps-benchmark.test.ts` + **new `docs/performance-benchmark.md`** | All six NFR-002 caps timed parse-only on a named machine (i5-10210U, Win NT 10.0.26300, Node v24.23.0): 15 MiB+1 → 5 ms; 20,000 entries → 321 ms / 20,001 → 4 ms; 1,500 files → 207 ms / 1,501 → 198 ms; 20 MiB text → 1,662 ms / +1 file → 1,618 ms; 512 KiB+1 → 0 ms. NFR-004 100-file browser cap asserted behaviorally in `apps/web`. Caps unchanged; **no performance claims** (single run, no median/p95) |

## Stage 2 gate (DONE — met)

Gate: **all CT in FR-001–005 = `Pass`.** CT-018 ("Added/removed/modified classify / unit / Critical") was still Partial for "added/removed together not covered". Rather than loosening the gate, "classifies added and deleted files together in one snapshot pair (CT-018)" was added (one added, one removed, one modified file → all three `FileChange` statuses accurate) and passed. FR-001–005 CT cases (CT-001–020, CT-061) are now all `Pass`.

## Rework recorded (not hidden)

1. **Caps-benchmark fixture (task 2.10, first run failed).** The 20 MiB selected-text fixture used incompressible pseudo-random text; the ZIP compressed ≈1:1 and tripped the 15 MiB *compressed* cap first, so `maxSelectedTextBytes` was never exercised. Fixed with moderate-entropy source-like text (per-entry ratio ≈4, under the 100:1 guard) and `zipSync` moved outside the timers. Fixture design only — **no production cap changed**.
2. **CT-010 integration fixture (first run `INSUFFICIENT`).** The fixture's changed files had no dependency edge, so the risk heuristic forced insufficient evidence. Fixed so `util.ts` imports `core.ts` in both snapshots (plus an extra file in the list); final run green.
3. **E2E first navigation (Session 11 attempt 1).** `pnpm test:e2e` failed with `net::ERR_ABORTED` on `page.goto("/")` (30 s timeout); tests 2–3 passed. Same test passed in isolation in 3.2 s; full re-run **3/3 Chromium** in 15.7 s. Transient dev-server warm-up race — environment, recorded as rework; the re-run is the evidence.
4. **Test-assertion corrections during development** (e.g. the alert displays only the message text, not the error code) were fixed in the assertion, not by changing behavior.

## Validation (all exit 0, Node v24.23.0 / pnpm 10.34.9)

| Command | Result |
|---|---|
| `pnpm lint` | Pass, no errors/warnings |
| `pnpm typecheck` | Pass, 11 projects |
| `pnpm test` | Pass, **115 tests / 16 files** (was 90/14) — analysis-core 40, github-client 19, runtime-browser 12, runtime-node 12, web 11, reporting 5, contracts 2, archive-worker 4, parser-adapters 5, action 2, cli 3 |
| `pnpm test:e2e` | Attempt 1: 1 failed (`net::ERR_ABORTED`, environment); isolated pass 3.2 s; attempt 2: **3/3 Chromium** |
| `pnpm build` | Pass; Action bundle regenerated, Worker `--dry-run` |

## Status changes

- **CT matrix: 42 Pass / 14 Partial / 9 Unverified → 52 Pass / 10 Partial / 3 Unverified = 80.0% strict.** Upgrades (each mapped to a named green test): CT-010, CT-011, CT-012, CT-017, CT-018, CT-019, CT-020, CT-053, CT-059, CT-061. Remaining Partial: CT-025, CT-028, CT-048, CT-054, CT-056, CT-058, CT-060, CT-062, CT-063, CT-064. Remaining Unverified: CT-052, CT-057, CT-065 (each requires an external/live run).
- **Rubric: A 70→95, D 70→72, E 48→50, G 60→67, H 62→70 → ≈66% complete / ≈34% pending** (weighted cross-check 66.0%). A stops at 95 because live non-stubbed ingestion (CT-052) is still Unverified. Reported separately from the strict CT pass rate; never averaged with historical estimates.
- The ≥40 Pass contest threshold holds; **Critical/High cases CT-052/057/065 remain open, so the contest-release gate is not met.**

## Decisions (see `03-decision-log.md`, Session 11)

Report partial instead of failing at the file-list cap; rename confidence from content hash (new additive `FileChange.confidence`); binary classification as a deterministic extension inventory; migration wording keeps semantics deferred; injectable bounded retry policy by error class; gitlinks skipped, not rejected; force the gate with a CT-018 test rather than loosening it; benchmark fixture rework over cap tuning; single-run numbers with no claims; E2E first-run failure treated as environment then re-verified.

## End state

HEAD unchanged (`448a2527…`, equal to `origin/main`); all changes unstaged (38 dirty paths observed read-only). Nothing staged, committed, pushed, deployed, published, tagged or released by Codex. Next roadmap stage: **Stage 3 (Parsing/graph, Workstream B 68% → 95%)**, tasks 3.1–3.7.

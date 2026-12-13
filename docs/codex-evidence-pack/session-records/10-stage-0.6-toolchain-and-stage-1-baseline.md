# Session Record 10 — Stage 0.6 toolchain and Stage 1 baseline validation

Date: 6 December 2026 (Asia/Kolkata)
Prompt: [`12-proceed-with-execution.md`](../prompts/12-proceed-with-execution.md) (SHA-256 `514B29E61C0DBC08BBBFDD26BB9248E1542FFAE3BBE128C15D217D870674B281`)
Agent / model / mode: **Codex**, **GPT 6 Luna**, **High** reasoning mode (participant-reported; not telemetry-verified)
Authoritative specification: [`docs/changetrace-lld.md`](../../changetrace-lld.md) SHA-256 `35927063D230A301DF2330EE439EECE972EBE59458CA119E483F1B5C2029A3E7`
Roadmap: [`docs/implementation-plan.md`](../../implementation-plan.md) v1.0, Stages 0.6 and 1

## Starting state and objective

HEAD `448a2527fa18719dd1d3912f4629658939931f18`, branch `main`. Documentation edits from Session 09 present and unstaged. Objective: execute roadmap task 0.6 (pinned Node 24 + pnpm 10.34.9 toolchain) and Stage 1 (full validation on pinned toolchain, CT-001–065 re-audit, acceptance tests for the untested Session 08 delta, documentation refresh). No deployment, publication, staging, commit, push, tag, release or PR was authorized or performed.

## Task 0.6 — pinned toolchain (DONE)

- Surveyed the machine: default `node` is `D:\nodejs\node.exe` v26.14.0 (engine mismatch); pnpm `10.34.9` (matches `packageManager`); package manager tools present: winget, scoop (absent), nvm (absent), **fnm 1.39.0** (winget-installed, `FNM_DIR=C:\Users\Fallen Angel\AppData\Roaming\fnm`), no Node versions installed through fnm (`fnm list` showed only `system`).
- `fnm install 24` downloaded and installed **Node v24.23.0 (x64)** and set it as the default alias. (PowerShell surfaced fnm's progress-on-stderr as a `NativeCommandError` wrapper; `fnm list` confirmed `* v24.23.0 default` — install succeeded.)
- Session activation pattern used for every subsequent command: `fnm env --shell powershell | Out-String | Invoke-Expression; fnm use 24`.
- Verified: `node -v` → `v24.23.0` (satisfies `engines: >=24 <25`), `pnpm -v` → `10.34.9`.
- `engine-strict=true` in the repo `.npmrc` now passes instead of failing with `ERR_PNPM_UNSUPPORTED_ENGINE`.

## Stage 1.1 — full validation on pinned Node 24 (DONE)

| Command | Result | Notes |
|---|---|---|
| `pnpm install --frozen-lockfile` | **Pass** (exit 0, 4.5s) | 12 workspace projects; lockfile up to date; `node_modules` already current. pnpm noted ignored build scripts (esbuild, sharp, tree-sitter grammars, workerd) — pre-existing condition; builds/tests still pass. |
| `pnpm lint` | **Pass** (exit 0) | `eslint .` with no output — no errors and no warnings (previously reported 6 warnings in an earlier session). |
| `pnpm typecheck` | **Pass** (exit 0) | `tsc --noEmit` green across all 11 typechecking projects (contracts, analysis-core, parser-adapters, github-client, reporting, runtime-browser, runtime-node, cli, action, apps/web, apps/archive-worker). |
| `pnpm test` | **Pass** (exit 0) | **83 tests in 13 test files across 11 projects, 0 failures.** Per project: contracts 2, archive-worker 4, parser-adapters 5, github-client 14, reporting 4, runtime-browser 6, analysis-core 32, runtime-node 6, apps/web 5, action 2, cli 3. |
| `pnpm test:e2e` (attempt 1) | **Fail** (exit 1) | 3 failed: Playwright reported "Playwright Test or Playwright was just installed… run `playwright install`" — missing browser binaries in this environment, not a code failure. Recorded as rework. |
| `pnpm --filter @changetrace/web exec playwright install chromium` | **Pass** (exit 0) | Downloaded Chromium Headless Shell 138.0.7204.23 (playwright build v1179) and Winldd to `C:\Users\Fallen Angel\AppData\Local\ms-playwright`. |
| `pnpm test:e2e` (attempt 2) | **Pass** (exit 0) | 3/3 Chromium tests passed in 14.7s: offline sample separation, invalid repository host rejection, browser/Node fixture-report parity. |
| `pnpm build` | **Pass** (exit 0) | All projects built: analysis packages, apps/web, packages/cli, action bundle regenerated, archive-worker `--dry-run` producing the Worker bundle. |

The Session 08 code delta (coverage revision gating, UNKNOWN graph edges, edge-evidence UI, patch viewer) now sits behind a **green full suite** — but no test specifically exercises those features, so no CT status was upgraded by this run.

## Stage 1.2 — CT-001–CT-065 re-audit (DONE)

- Extracted the complete named-test inventory from all 13 source test files (excluding `node_modules` symlink copies): every `it(`/`test(` name across the workspace.
- Matched each `Pass` row of `docs/implementation-audit.md` to a named test that exists in source and ran green today (e.g. CT-009 → `github-client` "follows a three-page changed-file response without dropping entries"; CT-027 → `analysis-core` "resolves actual TS local imports and traces direct and transitive impact with evidence"; CT-047 → `reporting` "includes contracts, path, tests, gaps, risk and evidence metadata without source excerpts"; CT-051/CT-055 → the three passing Chromium E2E tests).
- Re-examined every `Partial`/`Unverified` row against current source: each stated gap (paired archive E2E, 3,000-file boundary, rename confidence, coverage SHA, cancel, private-404, rate-limit, migration, dispatch, parity, etc.) is still genuinely unmet — no downgrade and no unsupported upgrade.
- **Re-audit result: 39 Pass / 14 Partial / 12 Unverified (unchanged), strict pass rate 60.0% (39/65).** Now backed by today's executed Node 24 runs rather than carried-forward Session 07 numbers.

## Stage 1.3 — Session 08 delta acceptance tests (DONE)

Seven named tests were added; the workspace suite went from **83 tests / 13 files → 90 tests / 14 files**, all green on Node v24.23.0.

**`packages/analysis-core/src/index.test.ts` (+3, now 35 tests):**

1. *"counts coverage line hits only for an exact head-SHA revision and excludes stale or unknown reports from risk (CT-042)"* — three LCOV reports in one head snapshot: CURRENT (`head_sha:` = head) yields `hitLines: 1`, `ev:coverage:` evidence, `VERIFIED_CHANGED_LINE_COVERAGE` −3 risk factor and the exact "Matching report revision…" limitation; STALE declaring the **base** SHA (literal CT-042 wording) yields 0 hits, excluded-from-risk limitation; UNKNOWN (no revision line) yields 0 hits with its own limitation. Report SHA-256 and changed-file scoping asserted.
2. *"omits the verified-coverage risk factor when every coverage report is stale or unknown"* — no `VERIFIED_CHANGED_LINE_COVERAGE` factor when nothing is CURRENT.
3. *"emits explicit UNKNOWN unresolved-import edges with evidence instead of fabricating a relationship"* — ambiguous `./widget` import produces exactly one `UNRESOLVED` edge, `confidence: UNKNOWN`, `detector: bounded-static-resolution`, evidence refs `[baseSha, headSha]`, a "2 in-snapshot targets matched" limitation, **no** fabricated `IMPORTS` edge, and no impact path through an `UNRESOLVED:` node.

**`apps/web/src/ui/live-results.test.tsx` (new file, +4, web suite now 9 tests):** drives the real `LiveResults` UI with mocked `@changetrace/github-client`, `fetch`, `Worker` and `VITE_ARCHIVE_PROXY_URL` against a schema-valid `buildLiveReport()` fixture (2 changes — one with patch, one without; 2 evidenced edges; 1 CURRENT coverage record):

4. CT-049 — bounded `@@` hunk viewer for the patched file; file-level fallback ("No bounded PR patch text is available…", status/category/`+1 −0`, no `<pre>`) for the patch-absent file.
5. CT-050 — edge evidence drawer: `path:line:column`, `Snapshot <head SHA>`, evidence kind, `detector · rule · confidence`, limitations, and `aria-pressed` selection switching the drawer content.
6. Coverage revision evidence in the Tests tab (CURRENT badge, hit count, report SHA-256, limitation text).
7. CT-054 — cancel a never-responding analysis: "Analysis cancelled. No partial report was created.", `Worker.terminate()` asserted, no `LIVE ANALYSIS` report, no patch/evidence panels.

**Rework (recorded, not hidden):** the first UNKNOWN-edge test failed — the edge carries **two** evidence refs (base + head provenance), not one. A temporary `debug-unresolved.test.ts` was created to observe the real shape, the assertion was corrected to `toEqual([baseSha, headSha])`, and the debug file was deleted. Two fidelity refinements followed: the STALE fixture now declares the **base** SHA (CT-042's exact wording), and the CT-054 test now asserts worker termination.

## Stage 1.4 — status and documentation refresh (DONE)

- **CT changes on executed evidence:** CT-042 Unverified→**Pass**, CT-049 Unverified→**Pass**, CT-050 Partial→**Pass** (each maps to a named green test), CT-054 Unverified→**Partial** (jsdom test, but its acceptance type is E2E and buffer-release is only implied). **New matrix: 42 Pass / 14 Partial / 9 Unverified = 64.6% strict.**
- **Rubric:** D 68→70, E 45→48, H 55→62 → **≈60% complete / ≈40% pending** (weighted 60.45%), reported separately from the strict CT rate and never averaged with historical estimates.
- **Docs refreshed:** `implementation-audit.md` (4 CT rows, status line, current rubric column, Session 10 section), `implementation-status.md` (snapshot, FR-017/018, FR-021–023, FR-031 notes, Session 10 note), `implementation-plan.md` (1.3/1.4 DONE, §0 current column, Stage 0 gate note for the unanswered 0.4, Stage 1 movement note), pack §02/§03/§04/§05/§06/§07, README, `evidence-pack.json`, `MANIFEST.sha256`.

## Decisions (see `03-decision-log.md`, Session 10)

1. Use the machine's existing fnm to install Node 24.23.0 rather than downloading a portable zip — less invasive, reversible, and reproducible.
2. Record the first E2E failure as an environment/tooling failure with the exact cause (missing Playwright browsers), not a code failure, and keep the re-run as the passing evidence.
3. Treat the Stage 1.2 re-audit as confirmation only: CT statuses were neither upgraded nor downgraded, because no new acceptance test ran.
4. Ignored pnpm build scripts (esbuild, sharp, tree-sitter grammars, workerd) documented as an observation, candidate for Stage 9 audit.
5. Git provenance stated from repository evidence (`git log`/`ls-remote`), not session memory; closes task 0.5 via `06-integrity-and-provenance.md` §11.
6. Stage 1.3 upgrades only to what the tests prove: CT-054 stops at **Partial** because its acceptance type is E2E; ≥40 Pass threshold met but Critical/High cases remain open.
7. Adapt the test assertion to correct behavior (two provenance refs), never the behavior to the assertion; failure + rework recorded in the validation ledger.
8. Stage 1.3 uses jsdom interaction tests with the Playwright E2E gap explicitly kept open for CT-054/Stage 6.
9. The Stage 0.4 stack question was asked and came back **Unanswered** — silence is not a decision; task 0.4 stays PENDING and Stage 6 stays blocked.

## End state (updated incrementally)

HEAD unchanged (`448a2527…`, equal to `origin/main`); all changes unstaged — docs plus the 7 new/edited test files. Nothing staged, committed, pushed, deployed, published, tagged or released by Codex. Next roadmap stage: **Stage 2 (Ingestion, Workstream A 70% → 95%)**, tasks 2.1–2.10.

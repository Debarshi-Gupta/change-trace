# 04 — Validation Ledger

All results below are **reported by Codex in participant-supplied responses/progress messages**. No raw terminal logs, workflow run IDs, HTML test reports, coverage XML, or screenshots were supplied for independent reproduction in this pack. Results are recorded per pass; counts from different passes are not cumulative.

| Pass | Runtime / tool versions | Command or check | Result reported | Qualification |
|---|---|---|---|---|
| Initial foundation | Node 26.14.0; engine override used | `pnpm typecheck` | Pass | Not valid evidence for required Node 24 compatibility |
| Initial foundation | Node 26.14.0 | Workspace build | Pass | Engine override present |
| Initial foundation | Node 26.14.0 | `pnpm test` | 36 unit tests passed | Acceptance cases were not individually audited |
| Initial foundation | Node 26.14.0 | `pnpm lint` | Passed with 6 warnings | Warnings needed review |
| Initial foundation | — | Playwright | Runner stalled before Vite ready | Not a pass |
| Initial foundation | — | Wrangler dry-run | Bundle produced; environment permission error writing outside workspace | Partial; deployment not run |
| Parser/UI pass | Node 24.22.1; pnpm 10.34.9 | `pnpm typecheck` | Pass | Native required runtime, no engine override |
| Parser/UI pass | Node 24.22.1 | `pnpm test` | 50 tests passed | Unit test count, not CT count |
| Parser/UI pass | Node 24.22.1 | `pnpm test:e2e` | 3 Chromium tests passed | Limited E2E surface |
| Parser/UI pass | Node 24.22.1 | `pnpm lint` | Pass, zero warnings | Two upstream `eval` warnings from `web-tree-sitter` appeared during Vite/build context, not lint |
| Parser/UI pass | Node 24.22.1 | `pnpm build` | Pass | Wrangler local dry-run build only |
| Parser/UI pass | Node 24.22.1 | CLI config-validation and capabilities smoke checks | Pass | Did not establish local Git mode |
| Parser/UI pass | — | Real external public PR, GitHub Action, security fuzzing, performance benchmarks, GitHub-hosted CI | Not run | Explicitly unverified |
| Graph/OpenAPI pass | Node 24.22.1; npm 12.2.3; pnpm 10.34.9; Git 2.32.0.windows.2; Java 20.0.1 | `pnpm typecheck` | Pass | Codex said Java 21 not required by selected LLD baseline |
| Graph/OpenAPI pass | Same | `pnpm test` | 55 tests passed | Unit suite, not all 65 CT cases |
| Graph/OpenAPI pass | Same | `pnpm lint` | Pass | Zero warnings reported |
| Graph/OpenAPI pass | Same | `pnpm build` | Pass | Build updated tracked `action/dist/index.js` |
| Graph/OpenAPI pass | Same | `pnpm test:e2e` | 3 Chromium tests passed | Does not prove external GitHub / Action flow |
| Graph/OpenAPI pass | Same | `git diff --check` | Pass | Whitespace/conflict-marker check only |
| Graph/OpenAPI pass | — | CT audit | 21 Pass, 16 Partial, 28 Unverified | Strict pass 21/65 = 32.3% |
| Local Git/cache pass | Node 24.22.1; pnpm 10.34.9 | Targeted runtime-node tests | 6 passed | Specific local Git path tests |
| Local Git/cache pass | Same | Root `pnpm test` | 58 tests passed at one point | Later parallel run exposed test harness timeout; do not treat as final suite result |
| Local Git/cache pass | Same | `pnpm lint` | Pass, clean | Reported before final serial rerun |
| Local Git/cache pass | Same | Built CLI, `HEAD^` → `HEAD` local Git smoke | Pass; JSON/Markdown generated, exact SHAs, 7 changed files, exit 0 | Confirms one local fixture invocation, not full CLI portability matrix |
| Local Git/cache pass | Same | IndexedDB behavior | Implemented; final cache acceptance remains Partial | Quota/corruption/cache-hit integration not all verified |
| Local Git/cache pass | Same | Final full serial test rerun | Started after changing a 5-second test timeout to 20 seconds | Session ended due usage limit; final result unavailable |
| Local Git/cache pass | Same | Final full build/E2E after cache opt-in change | Re-run was started | Final completion result not supplied |

## Test audit snapshot

Latest complete CT audit before local-Git/cache pass:

- Pass: 21
- Partial: 16
- Unverified: 28
- Fail: 0
- N/A: 0
- Strict pass: 21 / 65 = **32.3%**

This is not the current final test status after subsequent modifications. The newest audit must be regenerated after the interrupted run completes. **Current (Session 13):** 54 Pass / 8 Partial / 3 Unverified (83.1% strict); see the Session 13 rows at the end of this file.

## Required evidence to attach later

For a stronger submission, add (without secret values):

- `pnpm` terminal logs or text transcripts per validation run.
- JUnit/Vitest result files and coverage summary.
- Playwright HTML report / screenshots / trace for key user journeys.
- GitHub Actions run URL and artifact link for a controlled public test repository.
- A reproducible live public PR test record (repository URL, PR number, exact base/head SHAs, run date; avoid source/private data).
- Benchmark report with machine/runtime details and p50/p95 results.
- Security test/fuzz summary including seed/corpus identifier and rejected input categories.
- Final `git status --short --branch` and `git diff --stat`; the user should perform this check after resuming Codex.

## Latest local validation — 6 December 2026

Source: [Session Record 05](session-records/05-master-p0-p1-audit-and-openapi-slice.md). Runtime was Node 24.22.1 and pnpm 10.34.9.

- Frozen install: sandbox `EPERM` while creating pnpm state symlink; elevated rerun passed, lockfile unchanged.
- `pnpm lint`, `pnpm typecheck`, `pnpm test`, focused analysis-core tests and `pnpm build`: pass. Full unit suite: 66 tests; focused core: 22 tests. Wrangler build used `--dry-run`; Vite emitted two upstream `web-tree-sitter` `eval` warnings.
- Sandbox Playwright invocations stalled after Vite startup. Elevated `pnpm --filter @changetrace/web exec playwright test --reporter=line --timeout=15000`: 3 Chromium tests passed in 24.3 seconds.
- No CLI smoke, live public PR, Action execution/parity, security fuzzing, coverage measurement, benchmarks or production checks were run.

## Session 06 validation — 6 December 2026

Runtime: bundled Node `v24.22.1`; pnpm `10.34.9`. Exact continuation prompt 07 has SHA-256 `0225C7D685E8E769F20D460CD77E42843BBB634D138D40C67403253D792352EA`.

| Command / check | Result |
|---|---|
| `pnpm --filter @changetrace/analysis-core test` | Pass, 25 tests. Includes JUnit import association, Vitest import association and indexed-scope missing-test evidence. |
| `pnpm --filter @changetrace/analysis-core typecheck` | Pass. |
| `pnpm test` | Pass, 69 workspace tests, including 25 analysis-core tests. |
| `pnpm lint` | Pass, exit 0 after removing an unused helper noticed in the first lint run. |
| `pnpm typecheck` | Pass, exit 0. |
| `pnpm build` | Pass, exit 0; Wrangler Worker build used `--dry-run`; Vite emitted two upstream `web-tree-sitter` eval warnings; Action bundle regenerated. |
| `pnpm capabilities` | Pass; capability output inspected. |
| `pnpm test:e2e` | Sandbox invocation stalled after Vite startup. Elevated `pnpm --filter @changetrace/web exec playwright test --reporter=line --timeout=15000` passed 3 Chromium tests in 22.3 seconds. |

An initial focused test run exposed Java test filename matching that omitted `.java`; the matcher was fixed, and subsequent focused and full runs passed. No live public PR, external GitHub Action parity run, coverage-SHA test, fuzzing or benchmark measurement was performed. These are not inferred from the successful suite/build.

## Session 07 validation — 6 December 2026

Runtime: bundled Node `v24.22.1`; pnpm `10.34.9`. Prompt 08 is recorded verbatim and SHA-256-verified in the prompt register.

| Command / check | Result |
|---|---|
| `pnpm --filter @changetrace/analysis-core test` | Pass, 32 tests. |
| `pnpm --filter @changetrace/runtime-browser test` | Pass, 6 tests. |
| `pnpm --filter @changetrace/github-client test` | Pass, 14 tests. |
| `pnpm --filter @changetrace/reporting test` | Pass, 4 tests. |
| `pnpm lint` | Pass, exit 0. |
| `pnpm typecheck` | Pass across the workspace, exit 0. |
| `pnpm test` | Pass, exit 0, 83 tests across workspace packages. |
| `pnpm test:e2e` | Sandbox run stalled after Vite startup and was interrupted. Elevated `pnpm --filter @changetrace/web exec playwright test --reporter=line --timeout=15000`: 3 Chromium tests passed in 27.6 seconds. |
| `pnpm build` | Pass, exit 0; Wrangler Worker used `--dry-run`; two upstream `web-tree-sitter` eval warnings; Action bundle regenerated. |

No live PR, Action parity run, coverage SHA input, fuzzing, benchmark, or deployed-service check was performed.

## Session 08 build — 6 December 2026

Runtime: Node `v24.22.1`; pnpm `10.34.9`.

| Command / check | Result |
|---|---|
| `pnpm build` under system Node `v26.14.0` | Rejected by the repository's `>=24 <25` engine requirement; no build ran under the wrong runtime. |
| `pnpm build` under Node `v24.22.1` | Pass. Worker used Wrangler `--dry-run`; web, CLI and Action bundles built. Two upstream `web-tree-sitter` eval warnings appeared. |
| `pnpm typecheck` under Node `v24.22.1` | Pass across the workspace after correcting one coverage parser input type mismatch. |
| `pnpm lint` under Node `v24.22.1` | Pass, exit 0. |
| Tests and E2E | Not run in this session. |
| External PR, Action parity, coverage revision fixture | Not run. |

## Session 09 validation — 6 December 2026 (assessment and planning session)

Agent/model: Codex, GPT 6 Luna, High mode (participant-reported). No product code was changed; this session produced documentation only.

| Command / check | Result |
|---|---|
| `pnpm test` (first attempt) | **Failed:** `ERR_PNPM_UNSUPPORTED_ENGINE — Expected >=24 <25, Got v26.14.0`. The machine default `D:\nodejs\node.exe` is Node v26.14.0 and no Node 24 installation was located. Recorded as roadmap task 0.6 (toolchain blocker) and Stage 1 prerequisite. |
| `git status --short --branch`, `git log -1` | Pass/reported: `## main...origin/main`, HEAD `448a2527fa18719dd1d3912f4629658939931f18` ("Commit #9"), clean tree at session start. |
| `Get-FileHash` on `docs/changetrace-lld.md` and `docs/changetrace-free-deployment-plan.md` | Verified: `35927063D230A301DF2330EE439EECE972EBE59458CA119E483F1B5C2029A3E7` and `85C9AF66160A6C5962B7BD2A47E7981CC28AEF5B85159320121FCE487607A7D7`, matching `06-integrity-and-provenance.md`. Supplied Downloads originals hash to `2F575E4A…A6B4` and `14B4964E…9397` as recorded. |
| Static source inspection | Performed: package/test/workflow/doc inventory, `App.tsx` read in full, CLI flag grep, `action.yml` and package manifests read. |
| `pnpm lint` / `pnpm typecheck` / `pnpm test` / `pnpm test:e2e` / `pnpm build` | **Not run** — blocked by the Node 24 toolchain gap. |
| CT-001–CT-065 status | Unchanged: 39 Pass, 14 Partial, 12 Unverified (strict 60.0%). No status was upgraded because no check was executed. |
| Percentages reported | ≈59% complete / ≈41% pending under the new fixed A–I rubric — a source-inspection estimate, not a measured metric and not release readiness. |

## Session 10 validation — 6 December 2026 (Stage 0.6 + Stage 1 baseline)

Agent/model: Codex, GPT 6 Luna, High mode (participant-reported). Runtime: **Node v24.23.0 (fnm-installed, satisfies `>=24 <25`)**, pnpm 10.34.9, Windows. Commands run from `D:\change-trace`.

| # | Command / check | Result | Qualification |
|---:|---|---|---|
| 1 | `fnm list` / `fnm install 24` | Pass — Node **v24.23.0 (x64)** installed and set default; `node -v` = `v24.23.0`, `pnpm -v` = `10.34.9` | Closes roadmap task 0.6. PowerShell wrapped fnm's stderr progress output in a `NativeCommandError`; `fnm list` confirmed success. |
| 2 | `pnpm install --frozen-lockfile` | Pass (exit 0, 4.5s), 12 workspace projects, lockfile up to date | pnpm warned about ignored build scripts (esbuild, sharp, tree-sitter grammars, workerd) — pre-existing repo condition, not introduced here; all builds/tests below still pass. |
| 3 | `pnpm lint` | Pass (exit 0), no errors, no warnings | Earlier sessions reported 6 warnings; current tree is clean. |
| 4 | `pnpm typecheck` | Pass (exit 0), `tsc --noEmit` green in all 11 typechecking projects | Proves type-level correctness only. |
| 5 | `pnpm test` | Pass (exit 0): **83 tests / 13 test files / 11 projects, 0 failures** (contracts 2, archive-worker 4, parser-adapters 5, github-client 14, reporting 4, runtime-browser 6, analysis-core 32, runtime-node 6, web 5, action 2, cli 3) | First full test pass on the required Node 24 runtime. Does not by itself prove any CT acceptance case beyond the named tests listed. |
| 6 | `pnpm test:e2e` (attempt 1) | **Fail** (exit 1): all 3 Chromium tests errored — "Playwright was just installed or updated… run `playwright install`" | Environment failure (missing browser binaries), not a code failure. Recorded as rework. |
| 7 | `pnpm --filter @changetrace/web exec playwright install chromium` | Pass (exit 0): Chromium Headless Shell 138.0.7204.23 (build v1179) + Winldd downloaded to `ms-playwright` cache | Tooling setup, not test evidence. |
| 8 | `pnpm test:e2e` (attempt 2) | Pass (exit 0): **3/3 in 14.7s** — offline sample separation, invalid repository host rejection, browser/Node fixture-report parity (CT-051, CT-003-adjacent, CT-055) | Chromium only; live public-PR E2E (CT-052) still not covered. |
| 9 | `pnpm build` | Pass (exit 0): all packages, apps/web, packages/cli, regenerated Action bundle, archive-worker dry-run bundle | Bundle presence only; no deployment or publication performed. |
| 10 | CT-001–065 re-audit vs named-test inventory | Pass (confirmation): every `Pass` row maps to a named test that exists and ran green today; every `Partial`/`Unverified` row's stated gap confirmed still open | **Status unchanged: 39 Pass / 14 Partial / 12 Unverified (60.0% strict).** No upgrade without a new acceptance check. |

### Stage 1.3 — Session 08 delta acceptance tests (added 6 December 2026, Session 10)

| # | Command / check | Result | Qualification |
|---:|---|---|---|
| 11 | `pnpm --filter @changetrace/analysis-core test` (after adding 3 tests) | **Fail** (exit 1): 34 passed, 1 failed — “emits explicit UNKNOWN unresolved-import edges…” expected `evidence` length 1, received 2 | **Rework, recorded honestly.** Assertion error, not a code defect: the unresolved edge correctly carries *two* evidence refs (base-SHA + head-SHA provenance). Temporary `debug-unresolved.test.ts` created to inspect the shape, assertion corrected to `toEqual([baseSha, headSha])`, debug file deleted. |
| 12 | `pnpm --filter @changetrace/web test` (new `live-results.test.tsx`, 4 tests) | Pass (exit 0): web suite 9/9 (3 files) — CT-049 patch fallback, CT-050 evidence drawer, coverage UI, CT-054 cancel | jsdom interaction tests with mocked GitHub client/fetch/Worker; not Playwright E2E. |
| 13 | `pnpm --filter @changetrace/analysis-core --filter @changetrace/web test` (after CT-042 base-SHA fixture + CT-054 `terminate()` refinements) | Pass (exit 0): analysis-core **35/35**, web **9/9** | Refinements made the fixtures literal to the LLD: stale revision = **base** SHA (CT-042 wording); worker termination now asserted (CT-054 “worker terminated”). |
| 14 | `pnpm lint` (post-1.3) | Pass (exit 0), no errors/warnings | Includes the new test files. |
| 15 | `pnpm typecheck` (post-1.3) | Pass (exit 0), all 11 projects | Includes `live-results.test.tsx`. |
| 16 | `pnpm test` (full suite, post-1.3) | Pass (exit 0): **90 tests / 14 test files** (was 83/13) — contracts 2, archive-worker 4, parser-adapters 5, github-client 14, reporting 4, runtime-browser 6, analysis-core 35, runtime-node 6, web 9, action 2, cli 3 | This run is the evidence for the Stage 1.3 CT upgrades (CT-042, CT-049, CT-050 → Pass; CT-054 → Partial). It does **not** cover CT-054's E2E type or any other open case. |
| 17 | `pnpm build` (post-1.3) | Pass (exit 0): all projects incl. Action bundle + Worker dry-run | Bundle presence only. |
| 18 | CT status changes derived from 11–16 | CT-042 Unverified→**Pass**, CT-049 Unverified→**Pass**, CT-050 Partial→**Pass**, CT-054 Unverified→**Partial** | New matrix: **42 Pass / 14 Partial / 9 Unverified = 64.6% strict**; rubric D 68→70, E 45→48, H 55→62 → **≈60% complete / ≈40% pending**. Each upgrade maps to the named test in rows 12–16; CT-054 stops at Partial because its acceptance type is E2E and buffer-release is only implied. |

## Session 11 validation — 7 December 2026 (Stage 2 ingestion)

Agent/model: Codex, GPT 6 Luna, High mode (participant-reported). Runtime: **Node v24.23.0 (fnm)**, pnpm 10.34.9, Windows, `D:\change-trace`.

| # | Command / check | Result | Qualification |
|---:|---|---|---|
| 1 | `pnpm --filter @changetrace/runtime-node test` (new `public-pr.test.ts`) | Pass: **9/9** initially — CT-011 paired snapshots, CT-012 truncated stream, CT-053 anonymous 404 | Stubbed GitHub (`fetch` mock); not a live run. |
| 2 | `pnpm --filter @changetrace/analysis-core test` (after CT-019/020/061/010 unit tests) | Pass: **39/39** | Rename/binary/migration/file-cap classification unit coverage. |
| 3 | `pnpm --filter @changetrace/github-client --filter @changetrace/runtime-browser --filter @changetrace/runtime-node test` | Pass: github-client **19/19**, runtime-browser **7/7** core + benchmark 4/5, runtime-node 12/12 after later additions | First caps-benchmark run: **1 of 5 failed** — see row 7 rework. |
| 4 | `pnpm --filter @changetrace/runtime-browser test` (benchmark fixture corrected) | Pass: **12/12** (7 core + 5 benchmark), benchmark timings printed | Selected-text cap now reachable with source-like fixture. |
| 5 | `pnpm --filter @changetrace/runtime-node test` (CT-010 integration added) | **Fail then Pass:** first CT-010 run reported `INSUFFICIENT` (fixture had no dependency edge → risk heuristic forced insufficient evidence); fixture fixed so `util.ts` imports `core.ts` in both snapshots and the file list carries an extra file | **Rework, recorded honestly.** Test-design issue, not a product defect; final run **12/12**. |
| 6 | `pnpm --filter @changetrace/web test` (CT-010 display + NFR-004 cap tests) | Pass: **11/11** (3 files) — coverage-panel truncation display, 100-file browser-cap rejection with no partial report | jsdom interaction tests with mocked client/fetch/Worker. |
| 7 | Caps benchmark (first attempt, inside row 3 run) | **Fail:** 20 MiB selected-text case rejected `ARCHIVE_TOO_LARGE` at ~15.8 MiB compressed | **Rework, recorded honestly.** Incompressible fixture compressed ≈1:1 so the *compressed* cap tripped first; replaced with moderate-entropy source-like text (ratio ≈4) and `zipSync` moved outside timers. No production cap changed. |
| 8 | `pnpm --filter @changetrace/reporting test` (truncations section) | Pass: **5/5** — Markdown “## Completeness limits” renders when truncations exist and is absent otherwise | Display requirement for CT-010 in report output. |
| 9 | `pnpm lint` | Pass (exit 0), no errors/warnings | Includes all new/changed files. |
| 10 | `pnpm typecheck` | Pass (exit 0), all 11 projects | — |
| 11 | `pnpm test` (full suite) | Pass (exit 0): **115 tests / 16 test files** (was 90/14) — contracts 2, archive-worker 4, parser-adapters 5, github-client 19, reporting 5, runtime-browser 12, analysis-core 40, runtime-node 12, web 11, action 2, cli 3 | Evidence for the Stage 2 CT upgrades below. Does not cover live/external cases (CT-052/057/065). |
| 12 | `pnpm test:e2e` (attempt 1) | **Fail** (exit 1): test 1 `page.goto("/")` → `net::ERR_ABORTED` on first navigation (30 s timeout); tests 2–3 passed | Transient dev-server warm-up race (environment), not a product defect. Recorded as rework. |
| 13 | `pnpm --filter @changetrace/web exec playwright test e2e/home.spec.ts:10` | Pass: 1/1 in 3.2 s | Same test, isolated — confirms environmental. |
| 14 | `pnpm test:e2e` (attempt 2, full) | Pass (exit 0): **3/3 Chromium in 15.7 s** — offline sample separation, invalid host rejection, browser/Node parity (CT-051, CT-055-adjacent) | The passing re-run is the E2E evidence; the failure stays recorded above. |
| 15 | `pnpm build` | Pass (exit 0): all packages, apps/web, CLI, regenerated Action bundle, archive-worker `--dry-run` | Bundle presence only; nothing deployed/published. |
| 16 | CT status changes derived from rows 1–15 | CT-010, CT-011, CT-012, CT-017, CT-018, CT-019, CT-020, CT-053, CT-059, CT-061 → **Pass** (each maps to a named test in rows 1–8, 11) | New matrix: **52 Pass / 10 Partial / 3 Unverified = 80.0% strict**; rubric A 70→95, D 70→72, E 48→50, G 60→67, H 62→70 → **≈66% complete / ≈34% pending**. Stage 2 gate (all FR-001–005 CTs Pass) met. |

## Session 12 validation — 8 December 2026 (Stage 3 parsing/graph)

Agent/model: Codex, GPT 6 Luna, High mode (participant-reported). Runtime: **Node v24.23.0 (fnm)**, pnpm 10.34.9, Windows, `D:\change-trace`.

| # | Command / check | Result | Qualification |
|---:|---|---|---|
| 1 | `pnpm --filter @changetrace/parser-adapters test` (after `declaredType`/`bodyHash`/`declarationHash`) | Pass: **5/5** | Parser facts only; syntax-aware, no compiler semantics. |
| 2 | `pnpm --filter @changetrace/analysis-core test` (CT-025 candidate-set evidence) | Pass: **53/53** across 2 files after the §9.3 rework (initial run was 52/53 — see row 3) | Named test asserts zero fabricated `CALLS` edges; overload and non-`this`/`super` receiver calls produce `UNRESOLVED`/`UNKNOWN` with `AST_CALL` evidence and receiver limitation. |
| 3 | `pnpm --filter @changetrace/analysis-core test` (first §9.3 suite run) | **Fail** (1 of 49): class-body edit did not classify as expected because the class body was included in the header hash | **Rework, recorded honestly.** Only callables had been split into body/header; corrected so any declaration with a body excludes the body from `declarationHash`. Body/header whitespace normalization added outside string literals. |
| 4 | `pnpm --filter @changetrace/analysis-core test` (field add/remove) | **Fail** (1 of 49): removed/added Java primitive fields were not recognized | **Rework, recorded honestly.** Field names live on `variable_declarator`; added `fieldNameNode` and removed the obsolete anonymous-variable guard. Final **54/54**. |
| 5 | `pnpm --filter @changetrace/analysis-core test` (baseline seeds, task 3.7) | **Fail then Pass:** the first seeding iteration traced `SIGNATURE_CHANGED` against base, and an earlier file-impact assertion expected only file nodes | **Rework, recorded honestly.** Removed symbols seed base; added/re-signatured symbols seed head; assertion updated to include the newly seeded symbol nodes. Final **54/54** (50 unit + 4 properties). |
| 6 | `packages/analysis-core/src/graph-properties.test.ts` (`fast-check` 4.11.0) | Pass: **4/4** properties | First property run exposed a test bug: `maxPaths` is not an option (silent default 100); corrected to `maxPathsPerSeed` so the real budget is exercised. |
| 7 | Stage 3 focused suites | Pass: parser-adapters **5/5**, analysis-core **54/54** | Evidence for CT-025/CT-028 and §9.3/3.7 behavior. |
| 8 | `pnpm lint` | Pass (exit 0), no errors/warnings | Includes all new/changed files. |
| 9 | `pnpm typecheck` | Pass (exit 0), all 11 projects | — |
| 10 | `pnpm test` (full suite) | Pass (exit 0): **129 tests / 17 test files** (was 115/16) — contracts 2, archive-worker 4, parser-adapters 5, github-client 19, reporting 5, runtime-browser 12, analysis-core 54, runtime-node 12, web 11, action 2, cli 3 | Evidence for the Stage 3 CT upgrades. Does not cover live/external cases (CT-052/057/065). |
| 11 | `pnpm test:e2e` (attempt 1) | **Fail** (exit 1): 2 passed, 1 failed at `page.goto("/")` (offline sample test) | Transient dev-server warm-up race (environment), same class as Session 11. Recorded as rework. |
| 12 | `pnpm --filter @changetrace/web exec playwright test --reporter=line --timeout=15000` | Pass (exit 0): **3/3 Chromium in 15.7 s** — offline sample separation, invalid host rejection, browser/Node parity | The passing re-run is the E2E evidence; the failure stays recorded. |
| 13 | `pnpm build` | Pass (exit 0): all packages, apps/web, CLI, regenerated Action bundle, archive-worker `--dry-run` | Bundle presence only; nothing deployed/published. |
| 14 | CT status changes derived from rows 1–13 | CT-025 and CT-028 → **Pass** (each maps to a named test in rows 2/7) | New matrix: **54 Pass / 8 Partial / 3 Unverified = 83.1% strict**; rubric B 68→95 → **≈71% complete / ≈29% pending** (weighted 70.9%). Stage 3 gate (all FR-006–013 CTs Pass) met. |

**Session 12 rework summary:** `maxPaths` → `maxPathsPerSeed` (property budget was not exercised); class/body hash split extended from callables to all body-bearing declarations; Java `variable_declarator` field names fixed; signature changes seed head while only removed symbols seed base; first E2E navigation failed transiently and passed 3/3 on re-run. No production limit or gate was loosened.

## Session 13 validation — 8–9 December 2026 (Stage 4 contract completeness)

Agent/model: Codex, GPT 6 Luna, High mode (participant-reported). Runtime: **Node v24.23.0 (fnm)**, pnpm 10.34.9, Windows, `D:\change-trace`.

| # | Command / check | Result | Qualification |
|---:|---|---|---|
| 1 | `pnpm --filter @changetrace/analysis-core typecheck` (after comparator/discovery edits) | **Fail** (exit 2): `ParsedImport.path` does not exist; two `exactOptionalPropertyTypes` errors for `consumes` entries | **Rework, recorded honestly.** Parser contract exposes `import.source`; optional `operation` is now added conditionally rather than as `undefined`. Re-run passed. |
| 2 | `pnpm --filter @changetrace/analysis-core test` (first Stage 4 rule fixture) | **Fail**: range/pattern test returned zero findings | **Rework, recorded honestly.** `String.replace` interpreted the `$'` sequence at the end of `'^[a-z]+$'` in the replacement, corrupting the fixture. Patterns no longer end with `$`; the comparator was not changed. |
| 3 | `pnpm --filter @changetrace/analysis-core test` (rules only) | Pass: **62/62** across 2 files | 8 new tests for 4.1/4.2/4.3/4.4 pass; existing 54 stay green. |
| 4 | `pnpm --filter @changetrace/analysis-core test` (after 4.5 degradation suite) | Pass: **65/65** (61 unit + 4 properties) | Adds invalid YAML, version mismatch, duplicate `operationId` and cyclic `$ref` fixtures. |
| 5 | `pnpm lint` | Pass (exit 0), no errors/warnings | Includes all Stage 4 files. |
| 6 | `pnpm typecheck` | Pass (exit 0), all 11 projects | — |
| 7 | `pnpm test` (full suite) | Pass (exit 0): **140 tests / 17 test files** (was 129/17) — contracts 2, archive-worker 4, parser-adapters 5, github-client 19, reporting 5, runtime-browser 12, analysis-core 65, runtime-node 12, web 11, action 2, cli 3 | Evidence for Stage 4 rule/discovery/precedence re-verification. Does not cover live/external cases (CT-052/057/065). |
| 8 | `pnpm test:e2e` | Pass (exit 0) on first run: **3/3 Chromium in 20.4 s** — offline sample separation, invalid host rejection, browser/Node parity | No transient failure this session; the previous session’s recorded race did not recur. |
| 9 | `pnpm build` | Pass (exit 0): all packages, apps/web, CLI, regenerated Action bundle, archive-worker `--dry-run` | Bundle presence only; nothing deployed/published. |
| 10 | `git rev-parse HEAD`, `git branch --show-current`, `git tag --list`, `git status --porcelain` (read-only) | HEAD `448a2527fa18719dd1d3912f4629658939931f18`; branch `main`; **0 tags**; **44 dirty paths** | Provenance only; nothing staged/committed/pushed. |
| 11 | CT status check from rows 1–10 | CT-030–038 re-verified `Pass`; **no status change** → **54 Pass / 8 Partial / 3 Unverified = 83.1% strict** | Stage 4 gate (CT-030–038 Pass, contract golden suite documented) met. |
| 12 | Rubric recomputation | C 60→95 → **≈74% complete / ≈26% pending** (weighted 74.4%) | Reported separately from the strict CT rate; never averaged. |

**Session 13 rework summary:** `ParsedImport.path` → `.source`; `exactOptionalPropertyTypes`-safe `consumes` construction; fixture replacement-string `$'` bug (test-only); a spliced `compareResponseSchema` header introduced by an intermediate edit was restored before validation. No production limit, comparator rule or gate was loosened.

## Session 14 validation — 9 December 2026 (Stage 5 verification/risk/report)

Agent/model: Codex, GPT 6 Luna, High mode (participant-reported). Runtime: **Node v24.23.0 (fnm)**, pnpm 10.34.9, Windows, `D:\change-trace`.

| # | Command / check | Result | Qualification |
|---:|---|---|---|
| 1 | `pnpm --filter @changetrace/reporting test` (first golden run) | **Fail**: fixture JSON contained `"0".repeat(64)` / `"1".repeat(64)` expressions and did not parse | **Rework, recorded honestly.** Replaced with actual 64-character digests; schema/tests unchanged. |
| 2 | `pnpm --filter @changetrace/analysis-core test` (declared-current fixture) | **Fail**: expected `hitLines: 1`, got `0` | **Rework, recorded honestly.** Fixture asserted line 4 while the hunk parser correctly marks the inserted first line as line 1. Fixture changed to `DA:1,5`; no production rule changed. |
| 3 | `pnpm --filter @changetrace/analysis-core test` (after fixes) | Pass: **69/69** (65 unit + 4 `fast-check` properties; was 65) | Adds third-SHA coverage rejection, config-declared-current coverage + missing-path warning, recommendation ranking, and risk cap/gate/recommendation parity. |
| 4 | `pnpm --filter @changetrace/reporting test` (after fixes) | Pass: **8/8** (was 5) | Adds ranked-recommendation rendering/test-list export, golden JSON schema/round-trip, and Markdown file-snapshot (written once, then compared). |
| 5 | `pnpm lint` | Pass (exit 0), no errors/warnings | Includes all Stage 5 files and fixtures. |
| 6 | `pnpm typecheck` | Pass (exit 0), all 11 projects | — |
| 7 | `pnpm test` (full suite) | Pass (exit 0): **147 tests / 17 test files** (was 140/17) — contracts 2, archive-worker 4, parser-adapters 5, github-client 19, reporting 8, runtime-browser 12, analysis-core 69, runtime-node 12, web 11, action 2, cli 3 | Evidence for Stage 5 re-verification. Does not cover live/external cases (CT-052/057/065). |
| 8 | `pnpm test:e2e` | Pass (exit 0) on first run: **3/3 Chromium in 23.8 s** — offline sample separation, invalid host rejection, browser/Node parity | No transient failure this session. |
| 9 | `pnpm build` | Pass (exit 0): all packages, web bundle (Vite), CLI, regenerated Action bundle, archive-worker `--dry-run` | Bundle presence only; nothing deployed/published. |
| 10 | `git rev-parse HEAD`, `git branch --show-current`, `git tag --list`, `git status --porcelain` (read-only) | HEAD `448a2527fa18719dd1d3912f4629658939931f18`; branch `main`; **0 tags**; all changes unstaged | Provenance only; nothing staged/committed/pushed. |
| 11 | CT status check from rows 3–10 | CT-039–047 re-verified `Pass`; **no status change** → **54 Pass / 8 Partial / 3 Unverified = 83.1% strict** | Stage 5 gate (CT-039–047 Pass, golden files committed) met. |
| 12 | Rubric recomputation | D 72→95 → **≈77% complete / ≈23% pending** (weighted 77.4%) | Reported separately from the strict CT rate; never averaged. |

**Session 14 rework summary:** the golden JSON fixture was authored with JavaScript string expressions (invalid JSON) and the declared-current coverage fixture used the wrong changed line; both were fixture-only corrections. No production limit, risk weight, schema constraint or gate was loosened.

## Session 15 validation — 9 December 2026 (Stage 7 CLI/Action parity)

Agent/model: Codex, GPT 6 Luna, High mode (participant-reported). Runtime: **Node v24.23.0 (fnm)**, pnpm 10.34.9, Windows, `D:\change-trace`.

| # | Command / check | Result | Qualification |
|---:|---|---|---|
| 1 | `pnpm --filter @changetrace/runtime-node test` (first selection/cache run) | Pass: **21/21** after adding 6 selection tests and 3 local-git tests | Covers ignore/language reasons, config override, corrupt-cache recovery. |
| 2 | `pnpm --filter @changetrace/cli test` (first subprocess run) | **Fail**: `ENOENT` writing `reports/impact.json.*.tmp` because the output directory did not exist | **Rework, recorded honestly.** `runCli` now creates `dirname(path)` before the atomic write; no assertion was weakened. |
| 3 | `pnpm --filter @changetrace/cli test` (after fix) | Pass: **21/21** (5 options + 11 runner + 5 subprocess) | Includes exact-SHA Git fixture, overwrite/limit/revision exit codes, config/ignore forwarding and parity hash. |
| 4 | `pnpm --filter @changetrace/action test` | Pass: **10/10** (5 inputs + 5 runner) | Missing inputs, bounds, workspace-relative config, artifact formats, fail-on and canonical parity. |
| 5 | `pnpm --filter @changetrace/analysis-core test` | Pass: **73/73** (69 unit + 4 `fast-check` properties) | Adds config-override disclosure (3 tests) and parity-hash stability. |
| 6 | `pnpm lint` | Pass (exit 0), no errors/warnings; `scripts/check-workflows.mjs` passed | 4 workflows, action metadata and README SHA-pin invariants. |
| 7 | actionlint v1.7.7 (official Windows binary, repo root) | Pass: **0 issues** across all 4 workflows | Binary was not on PATH; run from `%TEMP%\actionlint-dl\actionlint.exe`. CI now pins v1.7.7. |
| 8 | `pnpm typecheck` | Pass (exit 0), all 11 projects | Includes new CLI/Action/runtime-node sources and tests. |
| 9 | `pnpm test` (full suite) | Pass (exit 0): **186 tests / 21 test files** (was 147/17) — contracts 2, archive-worker 4, parser-adapters 5, github-client 19, reporting 8, runtime-browser 12, analysis-core 73, runtime-node 21, web 11, action 10, cli 21 | Evidence for Stage 7. Does not cover live/external cases (CT-052/058/065). |
| 10 | `pnpm test:e2e` | Pass (exit 0): **3/3 Chromium** (7.7 s earlier run; 16.5 s final re-run) - offline sample, invalid host, browser/Node parity | No transient failure this session. |
| 11 | `pnpm build` | Pass (exit 0): web bundle, CLI bundle 747.8 kB, Action bundle 1.5 MB, archive-worker `--dry-run` | Bundle presence only; nothing deployed/published. |
| 12 | `pnpm --filter @changetrace/cli pack` | Pass: tarball contains `package.json` + `dist/changetrace.cjs`, `dist/changetrace.mjs` (legacy, unreferenced), five WASM files; no `src/`, tests, `tsconfig.json`, fixtures or source maps | `files: ["dist"]` added; listing recorded in the README/session record. |
| 13 | Three-surface parity check | Pass: browser E2E, CLI and Action canonical reports match the shared fixture; SHA-256 `478f8e2f947210f6f2c94003ac08d67ef13f30de4cd46e334a60dd0f5a4e19bf` | `durationsMs` normalized to `{}`; environment metadata may differ. |
| 14 | `git rev-parse HEAD`, `git branch --show-current`, `git tag --list`, `git status --porcelain` (read-only) | HEAD `448a2527fa18719dd1d3912f4629658939931f18`; branch `main`; **0 tags**; 69 dirty paths, all unstaged | Provenance only; nothing staged/committed/pushed. |
| 15 | CT status check from rows 1–13 | CT-056/057 `Pass`, CT-065 `Partial` → **56 Pass / 8 Partial / 1 Unverified = 86.2% strict** | Task 7.6 and the CT-058/065 hosted run are not credited. |
| 16 | Rubric recomputation | F 60→90, H 70→78 → **≈81% complete / ≈19% pending** (weighted 80.99%) | Reported separately from the strict CT rate; never averaged. |

**Session 15 rework summary:** output-directory creation (`ENOENT`), Action analyzer injection typing, CLI local-mode serializer fixture choice, `files: ["dist"]` packaging filter, and a temp-downloaded actionlint binary. No production limit, exit-code classification, permission rule or parity assertion was loosened.

## Session 17 validation - 13 December 2026 (remediation closeout and real-PR evidence)

Agent/model: OpenCode, DeepSeek V4.1 Flash (participant-directed). Runtime: **Node v24.23.0 (fnm)**, pnpm 10.34.9, Windows, `D:\change-trace`. Session Record 16 covers the preceding correctness-response pass.

| # | Command / check | Result | Qualification |
|---:|---|---|---|
| 1 | `pnpm --filter @changetrace/cli test` after the D-12 bundle fix | Pass: **21/21** (3 files: options, runner, subprocess) | The subprocess fixture now asserts `parserErrors === 0`, `supportedLanguages` includes TypeScript, no `SYMBOL_MAPPING_UNRESOLVED`, and real symbol changes. |
| 2 | `pnpm --filter @changetrace/action test` | Pass: **13/13** (3 files: inputs, runner, dist-smoke) | Includes the bundle-format/import.meta guard and canonical parity. |
| 3 | `node scripts/check-action-dist.mjs` | Pass: **6 files, sha256 verified** against a fresh build | Uses the same `--define:import.meta.url=__filename` flag as the build. |
| 4 | `pnpm verify` | Pass (exit 0): lint, 4-workflow invariants, typecheck (11 projects), **256 tests / 32 files**, Action dist fresh-build check | Full gate. Counts are not cumulative with earlier sessions. |
| 5 | `pnpm test:e2e` | Pass (exit 0): **14/14 Chromium in 39.4 s** (final re-run 30.7 s) | Covers routes, findings, graph/list, diff, evidence, capabilities, downloads, cancellation, malicious source, cache clear, responsive and axe checks. |
| 6 | `pnpm build` | Pass (exit 0): web, CLI, Action and Worker dry-run | Action `dist/index.js` SHA-256 `162A506596D6F0EDC0533F2CBB7A4E22495615C8299414D93A1A3477BF9394B6`; CLI `dist/changetrace.cjs` `4CF9F80673E83FD36811C014F6999F4642A97167601F8842483105BFAA11810A`. |
| 7 | Real public PR through the shipped CLI: `sindresorhus/slugify#78` | `COMPLETE`: base `7c318bd1aa4b4affab29761f15a9604323fe2a3b`, head `9f31d620a761e3a6c5dcea2766c98d9044d1b9c1`; 4 changed / 4 parsed files, 6 changed symbols, 438 nodes, 434 edges, 1 impact path, 1 candidate test, 0 parser errors, 0 findings | No fixture identifier appears. CLI JSON SHA-256 `D63D767DEC62AC18A4EA430240614B7579F6DC35CEBF24B654B65D063C36AE07`; Markdown `9DA13FECE9772CF752C161D6F43AC65114EC1906D63E1981655EE8BE100AD32D`. |
| 8 | Same PR through the shipped Action bundle | Same report content; artifacts written and step summary produced | Action JSON `DAA6A5AA19F8C486D7B56550846F592BF6BF58371EF6A62AD4E31F6B9A3F2B0C`; Markdown byte-identical to the CLI output. |
| 9 | Canonical CLI/Action equality after removing `generatedAt`, `diagnostics.correlationId` and `diagnostics.durationsMs` | Pass: SHA-256 `5be392a49d19d531adb402de9ce81386f7308b08d31c2e36b3025f1fb17f069b` | Provenance/environment fields excluded exactly as documented; fixture parity hash `fdd823fc0ea9024aadb78aaaf1baf6f5d5a3515fadfa59a100feb5c3ba20a734` is unchanged. |
| 10 | Pre-fix shipped-bundle run (same PR) | **Fail**: 8 parser errors, empty `supportedLanguages`, all changed files `SYMBOL_MAPPING_UNRESOLVED`, `INSUFFICIENT` | **D-12, recorded honestly.** Root cause: esbuild CJS shim replaced `import.meta` with `{}`; `web-tree-sitter` called `createRequire(import.meta.url)` and threw. The wrong report and its hashes were discarded, not reported as evidence. |
| 11 | ZIP truncation fuzz (>50 truncations) and parser 120k-nesting regression | Pass | Bounded parsing, no hang/crash; stack-based traversal. |
| 12 | Chromium axe checks on landing/capabilities/report | Pass: zero critical/serious issues | Automated only; CT-048 manual screen-reader record still needs a human. |
| 13 | CT status check from rows 1-12 | CT-052/054/060/062/063/064 -> `Pass` -> **62 Pass / 3 Partial / 0 Unverified (95.4% strict)** | Remaining: CT-048 (manual), CT-058 and CT-065 (hosted Actions). |
| 14 | Rubric recomputation | A96/B95/C95/D95/E85/F90/G78/H88/I15 -> **~87.8% complete / ~12.2% pending** (weighted 87.75%) | Reported separately from the strict CT rate; never averaged. |
| 15 | `git rev-parse HEAD`, `git branch --show-current`, `git tag --list`, `git status --porcelain` (read-only) | HEAD `448a2527fa18719dd1d3912f4629658939931f18`; branch `main`; **0 tags**; all work unstaged | Provenance only; nothing staged/committed/pushed/deployed/published/released. |

**Session 17 rework summary:** the first real-PR report was wrong because of D-12 and was discarded; the Action harness initially failed because `GITHUB_OUTPUT`/`GITHUB_STEP_SUMMARY` files did not exist (harness setup, not the Action); the dist-smoke guard depends on esbuild's current `createRequire3(__filename)` shim name, while the `import_meta.url` absence check is the primary assertion. No production limit, confidence rule, schema constraint or acceptance gate was loosened.

## Session 18 validation — 14 December 2026 (CI setup failure diagnosis and workflow correction)

| Check | Result | Qualification |
|---|---|---|
| Supplied hosted GitHub Actions run 49272482164, job 151594040740 | **Fail before install** | Visible annotation: `Unable to locate executable file: pnpm...`. `setup-node@v4` attempted pnpm cache setup before the following `corepack enable` step. All later install/lint/typecheck/test/E2E/build/Action-bundle steps were skipped. [Run/job link](https://github.com/Debarshi-Gupta/change-trace/actions/runs/49272482164/job/151594040740). |
| Hosted warning | Warning, not failure cause | `actions/checkout@v4` and `actions/setup-node@v4` were reported as targeting Node 20 and forced to Node 24. No action-version upgrade was made in this fix. |
| Workflow review | Pass (static review) | `pnpm/action-setup@v4` for 10.34.9 precedes `setup-node@v4`; version guard precedes install; existing downstream steps remain. |
| `git diff --check` | Pass (exit 0) | Whitespace/conflict-marker review of the local change set; it does not execute or validate the hosted workflow. |
| actionlint availability | Not run | `Get-Command actionlint` found no executable; no download/install attempted. |
| Repository package scripts/tests/build | Not run | Per task boundary; no result is inferred from historical Session 17 validation. |
| Post-fix hosted CI | Pending | The supplied run predates the change. No push, commit or post-fix run was performed. |

## Session 19 validation — latest history evidence update (15 Dec 2026)

| Check | Result | Qualification |
|---|---|---|
| Git history/patch inspection | Pass (read-only) | Reviewed commits #12–#19 by full hash, commit date, changed paths and relevant diffs; current local HEAD is `c6e6d7958c752bddddce3aad60c21e0ed544806f`. No package execution. |
| Evidence JSON parse | Pass | Updated `evidence/evidence-pack.json` parses as JSON; this validates pack syntax only. |
| Manifest integrity | Pass | Refreshed `MANIFEST.sha256` covers pack files only; every listed SHA-256 was recomputed and verified. `.pnpm-store/` is excluded. |
| Whitespace check | Pass | `git diff --check` reports no whitespace errors; CRLF normalization advisories were handled. This does not validate application behavior. |
| Package scripts, unit/E2E tests, build | Not run | This request is a documentation update; no test outcome is inferred. |
| Post-commit #19 hosted GitHub Actions | Unverified | Commit patches and prior failure reports do not prove a later passing hosted run. |

## Session 20 validation — deployment docs and README (15 Dec 2026)

| Check | Result | Qualification |
|---|---|---|
| Production Pages root | HTTP 200 | Read-only reachability check; no full route/screen sweep. |
| Production bundle Worker endpoint | Found `https://changetrace-archive.debarshigupta47.workers.dev`; placeholder URL absent | Confirms compiled configuration only, not archive success. |
| Worker health | HTTP 200, `{"status":"ok","version":"0.1.0"}` | Does not test archive GET/redirect stream. |
| CORS preflight | Production Pages Origin returned 204 with exact `Access-Control-Allow-Origin` | No negative/disallowed-origin request in this check. |
| Sample route accessibility/content | Sample report displayed `PRECOMPUTED SAMPLE` and synthetic-scenario disclosure | Not a live PR; screenshot omitted due to personal Chrome chrome/bookmarks in capture. |
| Provider docs | Reviewed Cloudflare Workers pricing/limits, Pages limits, Pages Direct Upload and Wrangler Pages command links | Plan/quota details can change; link to canonical pages rather than claim indefinite terms. |
| Relative Markdown links | Pass across README, deployment guide, implementation status, implementation plan and remediation plan | Target-existence check; does not validate remote links. |
| `git diff --check` | Pass (exit 0) | Reports only Git's informational LF-to-CRLF normalization advisories for tracked files; no whitespace errors. |
| Package scripts, tests, build | Not run | Documentation-only scope. |
| Live PR analysis, hosted CI, account billing/quota | Unverified | Not implied by the endpoint checks. |

## Session 21 validation — accuracy audit (16 Dec 2026)

| Check | Result | Qualification |
|---|---|---|
| Runtime/toolchain | Node v24.24.0; pnpm 10.34.9 | Matches user-declared engine range and exact pnpm version. |
| `pnpm verify` | Pass: lint/workflow invariants, 11-project typecheck, 291 tests / 11 packages, Action distribution freshness | Final source/test state. Does not include E2E clean-exit evidence. |
| `pnpm build` | Pass: Worker Wrangler dry-run, web, CLI, Action | Upstream web-tree-sitter `eval` warning remains. |
| `pnpm test:e2e` | 14/14 Chromium test bodies observed passing | With installed Playwright cache; parent runner hung during shutdown and produced no clean suite exit. Count as incomplete command evidence. |
| Coverage — analysis-core | 95.78% lines, 88.23% branches, 97.14% functions | `index.ts` diff classifier 96.05% lines / 90.16% branch. Named graph/risk and classifier targets met. |
| Coverage — parser adapters | 82.69% lines, 76.88% branches, 78.78% functions | Package line target met; `browser.ts` itself has 54.9% statements, so browser-specific test depth remains a limitation. |
| Coverage — GitHub client / archive Worker | GitHub 100% lines / 90.07% branches; Worker 98.8% lines / 92.4% branches | Named critical-path/Worker targets met. |
| Five-run public PR benchmark | slugify#78: 3,496 / 2,183 / 1,939 / 2,007 / 1,851 ms; nearest-rank p50 2,007 ms, p95 3,496 ms (n=5) | All five runs COMPLETE with 4 changes, 1 candidate and zero parser errors. Hashes: `5A844DB0309F2657CDABDC9E697A94B4F3AB17FB37F6A669D7F6881150CF7C88`, `D0A48AAE26BECD415C65717E6CE42BF99B11BE215D3CEAC72EBA4183AA1E3A6A`, `81F36B129E1CE793D3605FE910CCB00DE199FA3BC3207DC4641CBE0AD3FB52ED`, `D4B289D63A34744A2DB0E7F8B5A7488636A98F42212A66C753143C0E5DADA015`, `F401E3CEFBFF215AF4028E537D7342FA292BFEF9F7AD9390F00F6B584E0C82C7`. |
| Parse scale | 10,000 files in 3.057 s | Local bounded parse benchmark; no repository build/test commands. |
| Archive/Worker scale and limits | compressed 15 MiB + 1 rejected 18 ms; 20,000 entries accepted 281 ms, 20,001 rejected 4 ms; 1,500 selected 220 ms, 1,501 rejected 174 ms; 20 MiB text 1,513 ms, 20 MiB + 1 rejected 1,655 ms; >512 KiB file skipped 0 ms | Observed local run. Values are environment-specific; boundary behavior is the evidence. |
| Worker streamed-body regression | Pass | Missing, understated, overstated, exact-limit and over-limit content-length cases; upstream cancellation on overflow; clear 413. |
| `sindresorhus/slugify#78` CLI | COMPLETE; base `7c318bd1aa4b4affab29761f15a9604323fe2a3b`, head `9f31d620a761e3a6c5dcea2766c98d9044d1b9c1`; 4 changes, 4 parsed, 6 symbols, 1 impact path, 1 test candidate, 0 findings/parser errors | JSON SHA `6D5EF869119AF85EF04D2D0F3D773D11021FB573702484A0ECA7E97884E57AA6`; Markdown `2DB4FBE99E4FCF64C7B140B6731465B29341FDA680C659163F5FD60638FB91DD`. |
| `egoist/tsup#1429` CLI | PARTIAL; base `6705d39dd6d2233077150376abccac32fba89f20`, head `4b8188575cceb2d1d08ef046366d28403d0ac904`; GitHub file list 2, snapshot-only divergence 16; 4 changed symbols, 48 parsed, 0 parser errors, 0 findings, 1 candidate | Branch is behind/diverged; report correctly limits PR scope and warns. JSON SHA `637000526ADF030DB157513CF5D1A4FAD17CF2F237A9EB0E9F269FCFBC5CE63B`; Markdown `0566D2E0CA454D685636ED86699D17AB641D035B875BBD1B9088C1CA6953921F`. |
| `spring-projects/spring-petclinic#2759` CLI | INSUFFICIENT; 3 changes, 2 changed symbols, 50 parsed, 0 parser errors, 1 finding, 2 candidates; corrected candidate list excludes `Visit.java` | PR head `9b8232ad8a956361a106857410630ac19ed69e21`. The base SHA was not retained in the current evidence scratch and must be re-captured from GitHub before treating this row as fully immutable input provenance. JSON SHA `74782DC24DADCF7541255B4E38CFA9C62A8C95D9F60783848C0275C00B0B7519`; Markdown `602888C8702193818070334235C5D88A69F1F9929AC5FDDBFA7390E7371DD0A3`. |
| Local CLI vs Action on slugify#78 | Pass: both COMPLETE; same SHAs/counts; canonical normalized SHA `3dd5610dd576799ab46333573ef61b0dca40a1f9d3f809fb6c6c9be2eb2c0602`; Markdown exact byte match; Action summary = Markdown + newline | Local bundle/harness only; not hosted Action evidence. Action JSON SHA `CBA5AF4B749EC04E6B5C9AE63DC3CA4826521C8DFE2FE7DE6673B2B2DD0C865F`; Markdown same as CLI; summary `72764670C94E1C46DDD109D53794E3CB0FD478DA9A93E73C184A7D0EAF40A5F3`. |
| Deployed browser live checks | slugify matched; tsup showed 18 snapshot changes instead of 2 PR paths; Petclinic offered false `Visit.java` candidate | Deployed app is stale versus corrected source; no deployment was performed or authorized. These are mismatches, not passes. |
| CT re-tally | 63 Pass / 2 Partial / 0 Unverified (96.9%) | CT-058 now Pass for automated dispatch input validation; CT-048 manual screen-reader and CT-065 hosted Action + browser parity remain Partial. This is separate from the unchanged conservative ~87.8% A–I estimate. |
| Hosted CI after fixes / hosted Action artifact URL | Pending / not run | No workflow trigger, repository mutation or hosted artifact is included. |
| Release status | Not release-ready | Deployment/publication/release are deferred to separately authorized work; deployed browser parity is a known blocker. |

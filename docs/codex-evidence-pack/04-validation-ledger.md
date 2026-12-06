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

This is not the current final test status after subsequent modifications. The newest audit must be regenerated after the interrupted run completes.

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

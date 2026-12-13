# Session Record 15 — Stage 7 CLI and Action parity

Date: 9 December 2026 (Asia/Kolkata)
Prompt: continued under [`12-proceed-with-execution.md`](../prompts/12-proceed-with-execution.md) (SHA-256 `514B29E61C0DBC08BBBFDD26BB9248E1542FFAE3BBE128C15D217D870674B281`) — no new participant prompt was supplied for this stage
Agent / model / mode: **Codex**, **GPT 6 Luna**, **High** reasoning mode (participant-reported; not telemetry-verified)
Authoritative specification: [`docs/changetrace-lld.md`](../../changetrace-lld.md) SHA-256 `35927063D230A301DF2330EE439EECE972EBE59458CA119E483F1B5C2029A3E7`
Roadmap: [`docs/implementation-plan.md`](../../implementation-plan.md) v1.0, Stage 7 (tasks 7.1–7.8)

## Starting state and objective

HEAD `448a2527fa18719dd1d3912f4629658939931f18`, branch `main`, equal to `origin/main`; Sessions 09–14 changes present and unstaged (48 dirty paths at session start). Objective: execute roadmap **Stage 7 (CLI and Action parity, Workstream F 60% → 95%)** — complete the LLD §17.2 CLI flag surface, test the full exit-code matrix, automate the local changed-commit fixture, add `actionlint` plus a workflow-permission audit, harden Action inputs, prove three-runtime canonical parity, and verify the CLI package tarball — then run full validation and refresh all status/evidence documentation. No deployment, publication, staging, commit, push, tag, release or PR was authorized or performed.

## Tasks 7.1–7.5, 7.7, 7.8 (DONE)

| Task | What was implemented | Named evidence (all green, Node v24.23.0) |
|---|---|---|
| 7.1 CLI flag surface | `packages/cli/src/options.ts` — typed `parseCliOptions` for `--config`, `--ignore`, `--languages`, `--no-cache`, `--cache-dir`, `--verbose`, `--quiet`, `--format`, `--fail-on`, `--max-files`, `--max-bytes`, `--max-depth`, `--overwrite`. Bounds and conflicts are validated per mode; `--config` is read under a 64 KiB bound, schema-validated and passed into the shared engine as `configOverride` (disclosed by a warning, local path never enters the report); `--ignore` is a bounded gitignore-subset file; `--languages` is a java/typescript/javascript allow-list; `--cache-dir` enables a parsed-facts-only cache and conflicts with `--no-cache` | `packages/cli/src/options.test.ts` (5 tests) plus runner/subprocess coverage |
| 7.2 Exit-code matrix | `packages/cli/src/run.ts` exposes injectable `runCli(argv, deps, io)`; `index.ts` is a thin process wrapper. Codes 0/1 (`--fail-on`)/2 (invalid input, config/ignore/output exists)/3 (GitHub/transport)/4 (limits/unsupported)/5 (internal/parser/Git)/130 (cancel) are mapped, and output is written atomically with a `wx` reservation so existing files are never overwritten | “maps the full exit-code matrix, including fail-on, cancellation and thrown values”; subprocess “protects existing output and maps repository limits and invalid revisions” |
| 7.3 Automated changed-commit fixture (CT-056) | `packages/cli/src/cli-subprocess.test.ts` bundles the CLI with esbuild, copies grammar WASM, creates a two-commit Git fixture, runs the real CLI as a subprocess over the exact base/head SHAs and asserts JSON/Markdown output, exit 0, ignore/language exclusion reasons, verbose SHAs and the opt-in cache | 5 subprocess tests, including the exact-SHA fixture and overwrite/limit/invalid-revision matrix |
| 7.4 `actionlint` + permission audit (CT-057) | actionlint v1.7.7 reports **0 issues** on all 4 workflows; `.github/workflows/ci.yml` now pins the same v1.7.7 download/step; `scripts/check-workflows.mjs` (run by `pnpm lint`) enforces explicit top-level permissions, rejects write permissions and `pull_request_target`, checks `node24`/`dist/index.js` and Action input/output metadata, and requires full-40-character SHA pins in README samples. README sample pins `448a2527fa18719dd1d3912f4629658939931f18` | actionlint output; `pnpm lint` workflow-invariant pass |
| 7.5 Action input/dispatch failures (CT-058) | `action/src/inputs.ts` validates `repository`, `pull-number`, `config`, format/fail-on, numeric bounds and workspace-relative config paths; `action/src/run.ts` is an injectable runner writing canonical JSON/Markdown and returning the step-summary Markdown plus `--fail-on` severity. Missing dispatch inputs never fall back to a default repository/branch scan | `action/src/inputs.test.ts` (5 tests) and `action/src/run.test.ts` (5 tests) |
| 7.7 Three-runtime parity (CT-055/065) | The shared `PARITY_FIXTURE` is analyzed by the browser E2E test, the CLI runner and the Action runner. `durationsMs` is normalized to `{}`, canonical reports must be equal, and each surface asserts canonical SHA-256 `478f8e2f947210f6f2c94003ac08d67ef13f30de4cd46e334a60dd0f5a4e19bf` | Browser E2E parity test; CLI “emits the same canonical parity report…” test; Action equivalent |
| 7.8 CLI packaging smoke | `packages/cli/package.json` sets `files: ["dist"]`. `pnpm --filter @changetrace/cli pack` contains `package.json` and `dist/` only (CLI bundle, four grammar WASM files, runtime WASM); no `src/`, tests, `tsconfig.json`, fixtures or source maps | Pack listing recorded in this session record and the validation ledger |

## Task 7.6 (PENDING)

The Action end-to-end run on a controlled public test repository (artifact + step summary) still requires a repository the participant controls. No `workflow_dispatch` run, artifact upload or hosted step-summary URL exists, so CT-058 stays `Partial` and CT-065 stays `Partial`. The Stage 7 gate is therefore **not** met even though seven of eight tasks are DONE.

## Rework recorded (not hidden)

1. **Output directory missing before the atomic write.** The first CLI subprocess run failed with `ENOENT` for `reports/impact.json.*.tmp`; `runCli` now creates `dirname(path)` before reserving and writing. No assertion was weakened.
2. **Action analyzer injection type was too narrow.** The runner accepted only a full analyzer result shape, which rejected partial test fixtures; replaced with an explicit `(repository, number, options) => Promise<{ report }>` type.
3. **CLI serializer-equality test compared the wrong fixture.** The first assertion compared a public-mode fixture against the local-mode report; corrected to compare the actual local report.
4. **`pnpm pack` initially included unwanted files.** The tarball carried `src/` tests and `tsconfig.json`; `files: ["dist"]` was added.
5. **actionlint was not on PATH.** The official v1.7.7 Windows release binary was downloaded and run from `%TEMP%`; CI pins the same version rather than relying on a preinstalled tool.

## Validation (all exit 0, Node v24.23.0 / pnpm 10.34.9)

| Command | Result |
|---|---|
| `pnpm --filter @changetrace/analysis-core test` | Pass; **73/73** (69 unit + 4 properties; adds 3 config-override and 1 parity-hash test) |
| `pnpm --filter @changetrace/runtime-node test` | Pass; **21/21** (adds 6 selection tests and 3 local-git tests) |
| `pnpm --filter @changetrace/cli test` | Pass; **21/21** (5 options + 11 runner + 5 subprocess) |
| `pnpm --filter @changetrace/action test` | Pass; **10/10** (5 inputs + 5 runner) |
| `pnpm lint` | Pass, no errors/warnings; `scripts/check-workflows.mjs` passed |
| `pnpm typecheck` | Pass, all 11 projects |
| `pnpm test` | Pass, **186 tests / 21 files** (was 147/17) |
| `pnpm test:e2e` | Pass: **3/3 Chromium** (7.7 s earlier run; 16.5 s final re-run after the parity tests) |
| `pnpm build` | Pass; web bundle, CLI bundle 747.8 kB, Action bundle 1.5 MB, Worker `--dry-run` |
| actionlint v1.7.7 (repo root) | Pass: **0 issues** across 4 workflows |
| `pnpm --filter @changetrace/cli pack` | Pass: `package.json` + `dist/` only |
| Three-surface parity | Pass: canonical reports equal; SHA-256 `478f8e2f947210f6f2c94003ac08d67ef13f30de4cd46e334a60dd0f5a4e19bf` |
| Read-only Git provenance | HEAD `448a2527fa18719dd1d3912f4629658939931f18`, branch `main`, 0 tags, 69 dirty paths before the doc refresh; nothing staged/committed/pushed by Codex |

## Status changes

- **CT-056** `Partial` → `Pass` (real subprocess changed-commit fixture plus overwrite/limit/revision assertions).
- **CT-057** `Unverified` → `Pass` (actionlint 0 issues, pinned CI step, permission/README/action-metadata audit).
- **CT-065** `Unverified` → `Partial` (three-surface canonical parity harness; the controlled public-repository execution in 7.6 is still missing).
- **CT-055** remains `Pass`, now with the recorded canonical parity hash.
- **CT-058** remains `Partial` (unit-level dispatch validation only; no live `workflow_dispatch`).
- Matrix: **56 Pass / 8 Partial / 1 Unverified (86.2% strict)**. CT-052 remains the only `Unverified` case.
- Rubric: F 60→90, H 70→78 → **≈81% complete / ≈19% pending** (weighted cross-check 80.99%). Only `DONE` Stage 7 tasks moved the estimate; task 7.6 and its CT-058/CT-065 residual are not credited. The implementation estimate is reported separately from the strict CT pass rate.

## Decisions

- **CLI config is an explicit engine override.** `--config` replaces rather than merges the snapshot `.changetrace.yml`, is schema-validated and disclosed by a warning; the report keeps repository-relative evidence paths.
- **Selection narrows immutable snapshots; it does not rewrite them.** `--ignore` and `--languages` are applied after discovery with explicit skip reasons and completeness limitations; non-source files are not dropped by the language allow-list.
- **The parse cache is opt-in and stores syntax facts only.** No raw source or archive bytes are persisted; cache miss/corruption cannot fail analysis.
- **Output is atomic and never overwrites.** Existing reports exit 2 with original bytes intact; exit codes are classified rather than collapsed.
- **The Action reuses the shared engine and renderer.** `runAction` is injectable, and its step summary is the same Markdown artifact; missing dispatch inputs never trigger a default scan.
- **Parity is a shared fixture plus a hash.** `durationsMs` is the only normalized timing field; environment metadata may differ and the canonical report is the contract.
- **Publishing ships `dist` only.** Grammar/runtime WASM stays in the tarball; source, tests, tsconfig, fixtures and source maps are excluded.
- **CT-057 can pass without a hosted run; CT-058/CT-065 cannot.** CT-057's method is actionlint plus review; CT-058 expects a dispatch workflow and CT-065 a controlled execution.

## End state

Working tree only; nothing staged, committed, pushed, tagged, released, published or deployed. Next roadmap options: **Stage 6 (Web UI completeness, Workstream E 50% → 95%)**, still blocked on the unanswered Stage 0.4 stack decision, or task 7.6 on a participant-controlled public repository. Stage 10 remains authorization-gated.

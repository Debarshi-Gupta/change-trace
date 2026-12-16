# 06 — Integrity, Provenance and Git State

## 1. Reference document fingerprints

| File | SHA-256 | Status |
|---|---|---|
| `docs/changetrace-lld.md` | `35927063d230a301df2330ee439eece972ebe59458ca119e483f1b5c2029a3e7` | Current repository copy; original supplied SHA `2f575e4ad54b287b91135d0f74bd48648b1b51a426457018acd47b678a60a6b4` was verified before updating the companion-link filename |
| `docs/changetrace-free-deployment-plan.md` | `85c9af66160a6c5962b7bd2a47e7981cc28aef5b85159320121fce487607a7d7` | Current repository copy; original supplied SHA `14b4964e9ad31c403608a332de8902baccd51811942030df431cadf015209397` was verified before updating the companion-link filename |

The pack does not duplicate these large specifications. Keep the originals in the repository and make sure hashes match the copies used during implementation.

## 2. Prompt provenance

Five prompt files are preserved verbatim in `prompts/`. They are the implementation and continuation prompts provided to Codex during the recorded workstream. They were authored in the preceding ChatGPT conversation and then pasted/used by the participant in Codex, as described by the participant. Their SHA-256 values are listed in `MANIFEST.sha256`.

| Order | Preserved filename | Purpose | Qualification |
|---:|---|---|---|
| 1 | `01-master-implementation-prompt.md` | Empty-directory implementation mission; asks Codex to initialize project and write `AGENTS.md`; LLD authority, deployment plan informational | Initial implementation prompt |
| 2 | `02-first-remaining-scope-prompt.md` | Continue existing partial repository and implement remaining LLD P0/P1 | Continuation prompt; preserve existing work |
| 3 | `03-existing-repository-continuation-prompt.md` | Explicit same-session continuation, git/deploy restrictions, implementation gates | Continuation prompt |
| 4 | `04-historical-next-implementation-prompt.md` | Earlier prompt labelled LLD v1.0.0; contains the later-identified spec mismatch | Preserved for transparency; superseded, do not reuse as authority |
| 5 | `05-lld-v1-corrected-continuation-prompt.md` | Corrected to selected LLD v1.0, Tree-sitter and CT-001–CT-065 | Latest corrected continuation prompt in this prompt set |

**Addendum (Session 10):** prompts 6–12 received after this table was written are preserved under `prompts/` and indexed with their purposes and hashes in [`prompts/README.md`](./prompts/README.md) (prompt 12 = `12-proceed-with-execution.md`, SHA-256 `514B29E61C0DBC08BBBFDD26BB9248E1542FFAE3BBE128C15D217D870674B281`). The register there is authoritative for all prompts; this table is retained unchanged as the original record.

## 3. Codex response provenance

`session-records/` contains response excerpts and progress updates copied from the participant's messages. They are not raw Codex event streams or tool JSON. The content is attributed as “Codex-reported” and should be corroborated with repository diffs, test logs and CI run artifacts where possible.

## 4. Git state

Recorded Git restrictions were consistent across continuation prompts: no staging, commits, pushes, tags, PRs, releases or deployments. Earlier Codex reports explicitly said no deployment, publication, staging, commit, push, PR, tag or release occurred.

This paragraph describes the pre-Session-05 local Git/cache continuation only; later sessions independently recorded their own final status below. The evidence pack generator itself did not stage/commit/push any project changes.

Before committing this pack, the participant should run:

```powershell
git status --short --branch
git diff --stat
git diff --check
```

and capture the output in a new session record. Do not assume the current local tree equals public GitHub `main`.

## 5. Privacy and redaction

No API keys, PATs, OAuth secrets, Cloudflare credentials, personal data or private repository source are included. Local Windows paths are retained only where relevant to explain the recorded workspace context. If future raw transcripts contain secrets or private source, redact before adding them and record that redaction occurred.

## 6. Session Record 05 provenance correction — 6 December 2026

Session Record 05 independently checked the local Git state before editing (HEAD `f29fb711d331b7acace95d364f87d7d781a040f0`, clean) and at the end (same HEAD, dirty unstaged working tree). The exact user prompt was copied verbatim into `prompts/06-master-implementation-prompt.md` and has SHA-256 `D061EC124ADCDD230FFAF119B794892970F1B24A2058909C7A262D1E98B428B3`. The supplied LLD hash was verified as `2F575E4AD54B287B91135D0F74BD48648B1B51A426457018ACD47B678A60A6B4`. The session did not stage, commit, push, deploy or publish.

## 7. Session Record 06 provenance — 6 December 2026

The exact user continuation prompt was copied byte-for-byte to `prompts/07-continuation-complete-remaining-lld-scope.md`; source and copy SHA-256 both equal `0225C7D685E8E769F20D460CD77E42843BBB634D138D40C67403253D792352EA`. Starting Git HEAD was `6435b5af05cc2025c669d767ae3cc67ed1147d08` with a clean working tree. At the end, HEAD remained the same and the working tree contained unstaged source, test, generated Action bundle, audit/status and prompt changes; no files were staged. No deployment, commit, push, publication, release or PR action occurred. The LLD hash remained `2F575E4AD54B287B91135D0F74BD48648B1B51A426457018ACD47B678A60A6B4`.

## 8. Session Record 07 provenance — 6 December 2026

The exact user request is preserved in `prompts/08-remaining-p0-p1-continuation.md` with SHA-256 `45F13291A4DB95323428DD2D7DAC8920D604C53DCC2410E30F35BEEF18ECC40C`. Starting and ending HEAD were both `00f6c86721d32f22f922176a4258522e9b69e65e`. At completion the source, tests, generated Action bundle and documentation were modified but unstaged; no commit, push, deployment, publication, release, branch or PR was made. Full lint, typecheck, unit suite, E2E rerun and build results are recorded in Session Record 07. The LLD hash remained `2F575E4AD54B287B91135D0F74BD48648B1B51A426457018ACD47B678A60A6B4`.

## 9. Session Record 08 provenance — 6 December 2026

The exact user request is preserved in `prompts/09-remaining-p0-p1-work.md` with SHA-256 `EC56B19F6A595750242F6853139B05838DC4DF1E774F1AB6151FABDD21C882DF`. Starting and ending HEAD were both `5205def707092b5dd757e70d1827212b56c2b3b1`. Source, runtime, UI, reporting, Action bundle and documentation changes remain unstaged. Pinned Node 24 build passed; tests, typecheck and E2E were not run. No commit, push, deployment, publication, release, branch or PR occurred. The LLD hash remained `2F575E4AD54B287B91135D0F74BD48648B1B51A426457018ACD47B678A60A6B4`.

## 10. Session Record 09 provenance — 6 December 2026

Two verbatim prompts are preserved: `prompts/10-baseline-completion-assessment.md` (SHA-256 `A89D9F3F6851A80296A35F06240B3AFB4FD486E97FAF9E112E38DDE11CB2F2B5`) and `prompts/11-roadmap-to-full-completion.md` (SHA-256 `337BB66AD911A13AEDA4F9DE0CEBB4E35EE22D53B7CEC466083454C3B6EBCF70`). Starting HEAD was `448a2527fa18719dd1d3912f4629658939931f18` ("Commit #9: Added LLD and deployment doc") on `main` with a clean working tree; HEAD is unchanged at session end and the documentation edits are unstaged. Specification hashes were re-verified against this file: `docs/changetrace-lld.md` = `35927063…a3e7`, `docs/changetrace-free-deployment-plan.md` = `85c9af66…a7d7`, both matching the values recorded in §1. No commit, push, deployment, publication, release, branch, tag or PR occurred **by Codex in this session**. **Correction to earlier wording:** the statements in §4–§9 that "no commit" occurred applied to their own sessions only — the repository history now contains local commits `Commit #1` … `Commit #9`; only pushes, deployments, publications and releases remain absent **from recorded Codex sessions**. The `AGENTS.md` source-of-truth line changed during this session through an environment update (LLD and deployment plan now referenced at `docs/changetrace-lld.md` and `docs/changetrace-free-deployment-plan.md`), not through a Codex edit.

## 11. Consolidated Git provenance note — 6 December 2026 (Session 10, roadmap task 0.5)

This note reconciles the pack's earlier "no commits ever" statements with repository-observed facts. All facts below were obtained read-only with `git log`, `git branch -vv`, `git tag`, `git branch -a` and `git ls-remote`.

- **Commits exist locally (repository-observed):** ten commits on `main` — `ddd936e` "Initialize repository structure" (2026-12-05 22:59 IST) plus `Commit #1` … `Commit #9` (2026-12-06 00:24 → 15:44 IST), every one authored by **`Fallen-Angel61 <debarshigupta47@gmail.com>`** — the participant's identity, not a Codex-authored identity. This is consistent with `prompts/03-existing-repository-continuation-prompt.md`, which states the participant would perform Git staging/committing manually after reviewing changes, and with each session record confirming Codex itself did not stage or commit.
- **The commits are already present on the GitHub remote (repository-observed):** `git ls-remote origin main` (read-only, 6 December 2026, Session 10) returned `448a2527fa18719dd1d3912f4629658939931f18`, identical to local HEAD, over remote `https://github.com/Debarshi-Gupta/change-trace.git`. Therefore a push of commits through `Commit #9` has occurred at some point. **Codex did not perform any push** — no recorded session (01–10) contains a push command; the push is attributed to the participant's manual Git workflow (attribution is an inference from authorship and prompt 03, not a directly observed event).
- **No tags, no extra branches (repository-observed):** `git tag` empty; only `main` and `remotes/origin/main`.
- **What remains genuinely absent:** no Codex-performed deployment, cloud configuration, package publication, GitHub release, or PR. Workstream I percentages and Stage 10 remain authorization-gated regardless of the observed push.
- **Going forward:** statements in §4–§10 saying "no commit/push occurred" are scoped to their own sessions; this section is the canonical provenance statement for the repository as a whole.

## 12. Session Record 10 provenance — 6 December 2026 (roadmap Stage 0.6 + Stage 1)

The exact user request is preserved in `prompts/12-proceed-with-execution.md` with SHA-256 `514B29E61C0DBC08BBBFDD26BB9248E1542FFAE3BBE128C15D217D870674B281`. Starting and ending HEAD were both `448a2527fa18719dd1d3912f4629658939931f18` (equal to `origin/main` per read-only `git ls-remote`, §11). Changes made by Codex in this session and left **unstaged**: `docs/implementation-plan.md`, `docs/implementation-audit.md`, `docs/implementation-status.md`, this pack (session record 10, prompt 12, prompts register, §§02–07, README, `evidence-pack.json`), new tests `packages/analysis-core/src/index.test.ts` (+3 cases), new file `apps/web/src/ui/live-results.test.tsx` (+4 cases), plus transient `node_modules`/Playwright browser cache changes outside version control. Toolchain change: fnm-installed Node v24.23.0 (default alias) — a machine-local runtime install, not a repository change.

Validation executed this session (all commands read-only against the working tree): `pnpm install --frozen-lockfile`, `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm test:e2e` (after `playwright install chromium`), `pnpm build`, plus focused package runs. One E2E environment failure and one test-assertion failure were recorded as rework. **No staging, commit, push, tag, branch, PR, deployment, cloud configuration, publication or release occurred by Codex.** Stage 10 remains authorization-gated. The LLD hash remains `35927063D230A301DF2330EE439EECE972EBE59458CA119E483F1B5C2029A3E7` (§1).

## 13. Session Record 11 provenance — 7 December 2026 (roadmap Stage 2)

Continued under the same authorized execution prompt `prompts/12-proceed-with-execution.md` (SHA-256 `514B29E61C0DBC08BBBFDD26BB9248E1542FFAE3BBE128C15D217D870674B281`, §12) — no new participant prompt was supplied for this stage. Starting and ending HEAD were both `448a2527fa18719dd1d3912f4629658939931f18` (equal to `origin/main` per read-only `git ls-remote`, §11; re-checked read-only at session end), branch `main`, no tags (read-only `git tag` empty). Changes made by Codex in this session and left **unstaged** (38 dirty paths observed read-only at session end): Stage 2 source/test changes across `packages/contracts`, `packages/analysis-core`, `packages/github-client`, `packages/runtime-browser` (incl. the new caps benchmark), `packages/runtime-node` (new `public-pr.test.ts`), `packages/reporting`, `packages/cli`, `apps/web`, `action/dist/index.js` (rebuilt bundle), new `docs/performance-benchmark.md`, refreshed `docs/implementation-plan.md` / `docs/implementation-audit.md` / `docs/implementation-status.md`, and this pack (session record 11, §§02–07, `evidence-pack.json`, `MANIFEST.sha256`), plus `pnpm-lock.yaml` / `runtime-node/package.json` dependency-metadata updates from Stage 2 test tooling.

Validation executed this session (commands run against the working tree on Node v24.23.0): `pnpm lint`, `pnpm typecheck`, `pnpm test` (115 tests / 16 files), `pnpm test:e2e` (one recorded `net::ERR_ABORTED` environment failure, then 3/3 Chromium), `pnpm build`, plus focused per-package runs. Rework recorded: the caps-benchmark fixture initially exceeded the compressed cap, the CT-010 fixture initially produced `INSUFFICIENT`, and the first E2E run failed on first navigation. **No staging, commit, push, tag, branch, PR, deployment, cloud configuration, publication or release occurred by Codex.** Stage 10 remains authorization-gated. The LLD hash remains `35927063D230A301DF2330EE439EECE972EBE59458CA119E483F1B5C2029A3E7` (§1).

## 14. Session Record 12 provenance — 8 December 2026 (roadmap Stage 3)

Continued under the same authorized execution prompt `prompts/12-proceed-with-execution.md` (SHA-256 `514B29E61C0DBC08BBBFDD26BB9248E1542FFAE3BBE128C15D217D870674B281`, §12) — no new participant prompt was supplied for this stage. Starting and ending HEAD were both `448a2527fa18719dd1d3912f4629658939931f18` (equal to `origin/main` per read-only `git ls-remote`, §11), branch `main`, no tags (read-only `git tag` empty). Changes made by Codex in this session and left **unstaged**: Stage 3 source/test changes in `packages/parser-adapters/src/index.ts`, `packages/analysis-core/src/index.ts`, `packages/analysis-core/src/source-graph.ts`, `packages/analysis-core/src/index.test.ts`, new `packages/analysis-core/src/graph-properties.test.ts`, `packages/analysis-core/package.json` (adds `fast-check` 4.11.0 devDependency; `pnpm-lock.yaml` updated), plus refreshed `docs/implementation-plan.md` / `docs/implementation-audit.md` / `docs/implementation-status.md`, and this pack (session record 12, §§02–07, README, `evidence-pack.json`, `MANIFEST.sha256`).

Validation executed this session (commands run against the working tree on Node v24.23.0): `pnpm lint`, `pnpm typecheck` (11 projects), `pnpm test` (**129 tests / 17 files**), `pnpm test:e2e` (one recorded first-navigation environment failure, then 3/3 Chromium), `pnpm build`, plus focused parser-adapters/analysis-core runs. Rework recorded: the property suite used a non-existent `maxPaths` option (silent default 100) and was corrected to `maxPathsPerSeed`; class bodies were initially hashed into the header hash and the split was extended to all body-bearing declarations; Java primitive field names required `variable_declarator` handling; signature changes were initially seeded against base and corrected to head. **No staging, commit, push, tag, branch, PR, deployment, cloud configuration, publication or release occurred by Codex.** Stage 10 remains authorization-gated. The LLD hash remains `35927063D230A301DF2330EE439EECE972EBE59458CA119E483F1B5C2029A3E7` (§1).

## 15. Session Record 13 provenance — 8–9 December 2026 (roadmap Stage 4)

Continued under the same authorized execution prompt `prompts/12-proceed-with-execution.md` (SHA-256 `514B29E61C0DBC08BBBFDD26BB9248E1542FFAE3BBE128C15D217D870674B281`, §12) — no new participant prompt was supplied for this stage. Starting and ending HEAD were both `448a2527fa18719dd1d3912f4629658939931f18` (equal to `origin/main` per read-only `git ls-remote`, §11), branch `main`, no tags (read-only `git tag --list` empty), 45 dirty paths at session end (read-only `git status --porcelain`). Changes made by Codex in this session and left **unstaged**: Stage 4 source/test changes in `packages/analysis-core/src/index.ts` and `packages/analysis-core/src/index.test.ts`, plus refreshed `docs/implementation-plan.md` / `docs/implementation-audit.md` / `docs/implementation-status.md`, and this pack (new session record 13, §§02–07, README, prompt register, `evidence-pack.json`, `MANIFEST.sha256`).

Validation executed this session (commands run against the working tree on Node v24.23.0): focused `pnpm --filter @changetrace/analysis-core typecheck` and `test` (65/65), `pnpm lint`, `pnpm typecheck` (11 projects), `pnpm test` (**140 tests / 17 files**), `pnpm test:e2e` (**3/3 Chromium in 20.4 s**, first run, no failure), `pnpm build`, plus read-only Git provenance checks. Rework recorded: `ParsedImport.path` corrected to `.source`; top-level `consumes` entries built without `undefined` under `exactOptionalPropertyTypes`; the first range/pattern fixture produced zero findings because `String.replace` interpreted the `$'` sequence in the replacement (fixture-only change); an intermediate edit spliced the `compareResponseSchema` header and it was restored before validation. **No staging, commit, push, tag, branch, PR, deployment, cloud configuration, publication or release occurred by Codex.** Stage 10 remains authorization-gated. The LLD hash remains `35927063D230A301DF2330EE439EECE972EBE59458CA119E483F1B5C2029A3E7` (§1).

## 16. Session Record 14 provenance — 9 December 2026 (roadmap Stage 5)

Continued under the same authorized execution prompt `prompts/12-proceed-with-execution.md` (SHA-256 `514B29E61C0DBC08BBBFDD26BB9248E1542FFAE3BBE128C15D217D870674B281`, §12) — no new participant prompt was supplied for this stage. Starting and ending HEAD were both `448a2527fa18719dd1d3912f4629658939931f18` (equal to `origin/main` per read-only `git ls-remote`, §11), branch `main`, no tags (read-only `git tag --list` empty), 48 dirty paths at session end (read-only `git status --porcelain`). Changes made by Codex in this session and left **unstaged**: Stage 5 source/test changes in `packages/contracts/src/index.ts`, `packages/analysis-core/src/config.ts`, `packages/analysis-core/src/index.ts`, `packages/analysis-core/src/index.test.ts`, `packages/reporting/src/index.ts`, `packages/reporting/src/index.test.ts`, `apps/web/src/ui/App.tsx`, `apps/web/src/ui/live-results.test.tsx`, new `packages/reporting/fixtures/report.v1.json` and `report.v1.md`, plus refreshed `docs/implementation-plan.md` / `docs/implementation-audit.md` / `docs/implementation-status.md`, and this pack (new session record 14, §§02–07, README, prompt register, `evidence-pack.json`, `MANIFEST.sha256`).

Validation executed this session (commands run against the working tree on Node v24.23.0): focused `pnpm --filter @changetrace/analysis-core test` (69/69) and `pnpm --filter @changetrace/reporting test` (8/8), `pnpm lint`, `pnpm typecheck` (11 projects), `pnpm test` (**147 tests / 17 files**), `pnpm test:e2e` (**3/3 Chromium in 23.8 s**, first run, no failure), `pnpm build`, plus read-only Git provenance checks. Rework recorded: the golden JSON fixture was authored with JavaScript `"0".repeat(64)` expressions and did not parse (replaced with real digests); the declared-current coverage fixture asserted a hit on line 4 while the hunk parser marks the inserted first line as line 1 (fixture changed to `DA:1,5`). **No staging, commit, push, tag, branch, PR, deployment, cloud configuration, publication or release occurred by Codex.** Stage 10 remains authorization-gated. The LLD hash remains `35927063D230A301DF2330EE439EECE972EBE59458CA119E483F1B5C2029A3E7` (§1).

## 17. Session Record 15 provenance — 9 December 2026 (roadmap Stage 7)

Continued under the same authorized execution prompt `prompts/12-proceed-with-execution.md` (SHA-256 `514B29E61C0DBC08BBBFDD26BB9248E1542FFAE3BBE128C15D217D870674B281`, §12) — no new participant prompt was supplied for this stage. Starting and ending HEAD were both `448a2527fa18719dd1d3912f4629658939931f18` (equal to `origin/main` per read-only `git ls-remote`, §11), branch `main`, no tags (read-only `git tag --list` empty), 70 dirty paths at session end (read-only `git status --porcelain`). Changes made by Codex in this session and left **unstaged**: new `packages/runtime-node/src/selection.ts`/`selection.test.ts`; selection/override/cache plumbing in `packages/runtime-node/src/local-git.ts` and `index.ts`; config-override support in `packages/analysis-core/src/index.ts`/`index.test.ts`/`source-graph.ts`; new `packages/cli/src/options.ts`/`options.test.ts` and `cli-subprocess.test.ts`, rewritten `packages/cli/src/run.ts`/`run.test.ts`/`index.ts`; `packages/cli/package.json`; `action/src/inputs.ts`/`inputs.test.ts`/`run.ts`/`run.test.ts`/`index.ts`/`action.yml`; new `scripts/check-workflows.mjs`; `.github/workflows/ci.yml`; `README.md`; plus refreshed `docs/implementation-plan.md` / `docs/implementation-audit.md` / `docs/implementation-status.md`, and this pack (new session record 15, §§02–07, README, prompt register, `evidence-pack.json`, `MANIFEST.sha256`).

Validation executed this session (commands run against the working tree on Node v24.23.0): focused `pnpm --filter @changetrace/analysis-core test` (73/73), `pnpm --filter @changetrace/runtime-node test` (21/21), `pnpm --filter @changetrace/cli test` (21/21), `pnpm --filter @changetrace/action test` (10/10), `pnpm lint` (including `scripts/check-workflows.mjs`), `pnpm typecheck` (11 projects), `pnpm test` (**186 tests / 21 files**), `pnpm test:e2e` (**3/3 Chromium**; 7.7 s earlier run, 16.5 s final re-run), `pnpm build` (web, CLI 747.8 kB, Action 1.5 MB, Worker `--dry-run`), actionlint v1.7.7 (**0 issues** on 4 workflows) and `pnpm --filter @changetrace/cli pack` (`package.json` + `dist/` only). Three-surface canonical parity hashes to `478f8e2f947210f6f2c94003ac08d67ef13f30de4cd46e334a60dd0f5a4e19bf`. Rework recorded: missing output directory before the atomic write (`ENOENT`); Action analyzer injection type too narrow; CLI serializer-equality assertion compared the wrong fixture; `pnpm pack` initially included `src/`/tests/`tsconfig.json`; actionlint was run from a temp-downloaded official binary because it is not on PATH. **No staging, commit, push, tag, branch, PR, deployment, cloud configuration, publication or release occurred by Codex.** Stage 10 remains authorization-gated. The LLD hash remains `35927063D230A301DF2330EE439EECE972EBE59458CA119E483F1B5C2029A3E7` (§1).

## 18. Session Record 17 provenance - 13 December 2026 (remediation closeout)

Executed under the participant's standing implementation authorization of `docs/remediation-plan.md` (same constraints as prompt 12: no commit, push, deploy, publish, tag or release). Starting and ending HEAD were both `448a2527fa18719dd1d3912f4629658939931f18` (equal to `origin/main` per read-only check), branch `main`, no tags, and all work remained unstaged. Changes made and left **uncommitted**: routed UI modules (`apps/web/src/ui/App.tsx`, `Findings.tsx`, `DiffView.tsx`, `EvidenceDrawer.tsx`, `ReportWorkspace.tsx`, `Capabilities.tsx`, `SampleIndex.tsx`, `GraphView.tsx`, `report-id.ts`, `samples.ts`, `analysis-client.ts` and tests); shared `packages/contracts/src/capabilities.ts` and `errors.ts`; config fingerprint and report normalizer; parser adapter budgets; graph/traversal caps; CLI/Action build-script `--define:import.meta.url=__filename` flags plus `packages/cli/src/cli-subprocess.test.ts` and `action/src/dist-smoke.test.ts` regressions; `scripts/check-action-dist.mjs`; rebuilt `action/dist` and CLI bundles; refreshed audit/remediation/status docs; and this pack.

Validation executed this session (Node v24.23.0 / pnpm 10.34.9): `pnpm verify` (lint, 4-workflow invariants, typecheck 11 projects, **256 tests / 32 files**, fresh-build Action dist check), `pnpm test:e2e` (**14/14 Chromium in 39.4 s**; final re-run 30.7 s), `pnpm build`, targeted CLI **21/21**, Action **13/13**, and `node scripts/check-action-dist.mjs` (**6 files, sha256 verified**). The real public PR `sindresorhus/slugify#78` (base `7c318bd1aa4b4affab29761f15a9604323fe2a3b`, head `9f31d620a761e3a6c5dcea2766c98d9044d1b9c1`) produced a `COMPLETE` report through the shipped CLI and Action. Rework recorded: the pre-fix real-PR run was wrong because esbuild's CJS shim left `import.meta.url` undefined (P0 D-12) and its hashes were discarded; the Action harness needed existing `GITHUB_OUTPUT`/`GITHUB_STEP_SUMMARY` files (harness only); the dist guard's esbuild shim-name assertion is secondary to the `import_meta.url` absence check. **No staging, commit, push, tag, branch, PR, deployment, cloud configuration, publication or release occurred.** Deployment/release remains authorization-gated. The LLD hash remains `35927063D230A301DF2330EE439EECE972EBE59458CA119E483F1B5C2029A3E7`.

**Manifest integrity (Session 17):** `MANIFEST.sha256` lists 40 files; recomputation reported `bad=0`.

## 19. Session 18 provenance — CI correction and full main-history review (14 December 2026)

The three user messages that define the CI/history task are preserved in `prompts/13-ci-fix-and-evidence-history.md`, `prompts/14-full-main-history-scope.md`, and `prompts/15-execute-ci-and-history-plan.md`. Their SHA-256 values are in the current manifest. The model attribution GPT 6 Luna is participant-specified and not telemetry-verified; High effort for these combined review/update tasks is a retrospective estimate.

The history record `09-commit-history-and-task-reconstruction.md` covers root commit `ddd936e01ce884ac70012ceec2329a0a77e3afa1` and commits #1–#11 through `87d2c880146ef9cb30e185b0c93b3697bbee3993`. Hash/date/subject/path facts come from Git. Task summaries come from patch inspection. Existing prompts are related context where supported, not guaranteed one-to-one mappings. Retrospective task briefs are explicitly labeled and are not claimed as verbatim historical messages.

Hosted failure evidence was supplied as https://github.com/Debarshi-Gupta/change-trace/actions/runs/49272482164/job/151594040740 and inspected in the browser. It confirms a setup-node failure due to pnpm missing at cache initialization; the post-fix workflow has not run on GitHub. Local static review and `git diff --check` passed; actionlint was unavailable and no package scripts/tests/builds ran.

Starting and ending tracked HEAD: `87d2c880146ef9cb30e185b0c93b3697bbee3993` on `main`. The implementation and evidence edits remain unstaged/uncommitted. `.pnpm-store/` remains untracked and is excluded from this pack. No push, PR, deployment, publication, tag or release occurred.

## 19. Session 20 prompt and deployment provenance — 15 December 2026

Prompt 17 preserves the current README/deployment documentation request verbatim. Prompt 18 is explicitly marked reconstructed and derives its scope from the participant's earlier deployment procedure, screenshot context, Wrangler project list and command transcript; its wording is not asserted to be the original user prompt. GPT 6 Luna attribution is participant-specified. High effort is estimated retrospectively, not verified through telemetry. Decision summaries record visible engineering choices and evidence, not hidden chain-of-thought.

The participant reports deployment of Cloudflare Pages project `changetrace` at `changetrace-3ws.pages.dev` and Worker `changetrace-archive` at `changetrace-archive.debarshigupta47.workers.dev`, using the Free plan without payment details. On 15 Dec 2026, read-only checks observed Pages root HTTP 200, Worker health HTTP 200, the production Worker URL in the current Pages JavaScript bundle, a production-origin CORS preflight, and the synthetic sample label. These checks do not prove a successful live PR analysis, rejected unlisted CORS origin, account billing/usage configuration, or post-fix hosted CI.

Repository state at the documentation session start was branch `main`, HEAD `8c39abe2370ba75df724b410f7e966d244130422`. The working tree already contained the participant's modification to `apps/archive-worker/wrangler.jsonc` with the Pages origins; it was preserved. The untracked `.pnpm-store/` cache was excluded. The incidental screenshot capture was deleted/omitted because it showed the Chrome profile and unrelated bookmarks. This documentation session performed no remote deployment, cloud configuration, push, or commit.

## 18. Latest commit-history refresh — 15 December 2026

- Scope is initialization `ddd936e` plus commits #1–#19 (20 total), ending at `c6e6d7958c752bddddce3aad60c21e0ed544806f` on local `main`.
- Commit identities/dates and changed-file summaries are taken from Git. Functional descriptions are based on patch inspection. Prompt associations are supported only where the conversation or prior evidence pack provides a connection; reconstructed briefs are labeled and carry estimated effort.
- Prompt 16 is the verbatim current request. GPT 6 Luna is participant-specified, not telemetry-verified; High effort is a retrospective estimate.
- The manifest includes only files under `docs/codex-evidence-pack/`; the untracked root `.pnpm-store/` cache is excluded. The tracked temporary `.wrangler` path in commit #18 is part of repository history, not the manifest scope.

## 19. Session 21 audit provenance — 16 December 2026

- Audit started at local HEAD `960b8f1639a6de99d416763213460215cc74233c9`; code and documentation edits are local and uncommitted. Existing `.pnpm-store/` was preserved and remains outside the evidence pack.
- Report hashes and aggregate counts are retained instead of third-party source/archive contents. Temporary PR reports stayed outside the repository; the local Playwright debug log generated by this run was removed before closeout.
- Exact base/head SHAs are recorded for slugify and tsup. Petclinic head `9b8232ad8a956361a106857410630ac19ed69e21` was recovered from its GitHub PR commit link; the base SHA was not retained in the scratch report and is explicitly left as an evidence limitation.
- Browser checks refer to the deployed Pages app observed on 16 Dec and demonstrate a mismatch with corrected local code. No deployment action was taken. Hosted CI and Action run evidence were not available or triggered.
- `MANIFEST.sha256` is scoped to evidence-pack files only and is regenerated after all pack edits.

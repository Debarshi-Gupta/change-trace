# ChangeTrace — Codex Evidence Pack

**Project:** ChangeTrace — PR impact workbench  
**Repository:** https://github.com/Debarshi-Gupta/change-trace  
**Evidence period:** 5–15 December 2026 (Asia/Kolkata; repository history, supplied prompts, and participant-provided hosted CI evidence)
**Pack status:** Interim / implementation in progress  
**Model and reasoning effort:** GPT 6 Luna, High mode (participant-reported) for Sessions 1–16; OpenCode, DeepSeek V4.1 Flash (participant-directed) for Session 17; Sessions 18–20 GPT 6 Luna (participant-specified; later effort estimates retrospective) — **not independently verified from telemetry**

## Purpose

This pack records how Codex was directed to implement ChangeTrace, what implementation decisions Codex explicitly reported, what validation it reported, what remains unverified, and how the implementation evolved across continuation tasks. It is designed to be committed under `docs/codex-evidence-pack/` or another clearly linked repository path.

This is a **recommended participant evidence bundle**, not an official GeeksforGeeks/OpenAI Evidence Pack template. The public [Build with Codex page](https://www.geeksforgeeks.org/build-with-codex) describes building a real project through deployment and leaving with a repository judges can inspect, but the public page does not specify a formal Evidence Pack schema. The participant's submission context identifies an Evidence Pack link; the exact required contents should still be checked in the actual participant portal or invitation.

## Contents

| Path | Purpose |
|---|---|
| `01-project-context.md` | Project purpose, source-of-truth documents, baseline and model metadata |
| `02-session-timeline.md` | Chronological account of prompts, Codex passes and observed progress |
| `03-decision-log.md` | Observable Codex decision rationale and engineering trade-offs |
| `04-validation-ledger.md` | Validation commands/results as reported, including failures and unknowns |
| `05-requirement-and-progress-status.md` | LLD requirement coverage, acceptance status and progress history |
| `06-integrity-and-provenance.md` | Source document hashes, prompt provenance, transcript limitations and Git-state notes |
| `07-limitations-and-next-steps.md` | Remaining work, release blockers and evidence still required |
| `08-references.md` | Official contest and Codex workflow references consulted |
| `09-commit-history-and-task-reconstruction.md` | Patch-level review of initialization plus commits #1–#20 with provenance-labeled task reconstructions |
| `prompts/` | Verbatim implementation/continuation prompts plus explicitly labeled reconstructed task briefs |
| `session-records/` | Codex response excerpts and progress records supplied by the participant |
| `MANIFEST.sha256` | SHA-256 integrity list for pack files (generated after content creation) |

## Read this first: evidence quality labels

- **Participant-provided:** copied from the participant's messages or stated model/session metadata.
- **Codex-reported:** stated by Codex in a response or progress update; not independently proven by this pack.
- **Repository-observed:** visible in the public repository at the time it was inspected. This may lag behind uncommitted local work.
- **Verified document fact:** directly checked against the selected LLD or deployment plan bytes and hash.
- **Not independently verified:** no raw command log, CI run link, screenshot, or machine telemetry was supplied to corroborate the claim.
- **Pending:** not completed or not shown to have passed.

The same fact can have different evidence status. For example, a test count can be Codex-reported without being independently verified by a retained CI artifact.

## Important honesty boundary: Codex reasoning

This pack records **observable decision rationale** from Codex's explanations and implementation choices: the problem considered, selected approach, alternatives avoided where stated, safety constraints, and the validation evidence it cited. It does not claim to reproduce hidden chain-of-thought, private internal reasoning traces, or unprovided telemetry. Private reasoning is neither necessary nor appropriate evidence; concise decision records and reproducible artifacts are the audit trail.

## Historical status at initial pack creation

The last complete Codex audit supplied by the participant reported **21/65 acceptance cases Pass, 16 Partial, 28 Unverified**, and roughly **40% P0/P1 implementation completion**. A subsequent continuation added local Git CLI and opt-in IndexedDB report-cache work; targeted checks passed, but the session ended after a test-harness timeout fix and a serial rerun had been started. Therefore, the 40% figure is the last complete audit baseline, **not a fresh percentage after the latest local Git/cache changes**. The current working-tree state and final post-rerun test status need a new local audit.

The pack distinguishes participant-reported actions from actions performed by Codex. The participant reports that the Pages frontend and archive Worker were deployed on Cloudflare Free without payment details. This pack records a later read-only endpoint check; no deployment was performed by Codex in Sessions 1–20. Package publication/release status remains separate.

## Current status — 16 December 2026

The reviewed local `main` history runs from initialization commit `ddd936e` through `8c39abe2370ba75df724b410f7e966d244130422` (commit #20; 21 commits total). Commit #20 updated the evidence pack through commit #19; this session now adds its patch-level record and documents the current README/deployment worktree changes. Prompt 16 preserves the preceding history-update request; Prompt 17 preserves the current request. Prompt 18 is explicitly reconstructed from deployment troubleshooting evidence, not presented as verbatim.

The recorded CI fixes address pnpm setup order, Playwright's Ubuntu 26.04 dependency-install incompatibility, and an E2E test that clicked an already-expanded contract row. A successful hosted run after the latest fixes remains unverified. On 15 Dec, read-only checks observed the Pages root (HTTP 200), Worker health (HTTP 200), the configured Worker endpoint in the production bundle, a production-origin CORS preflight, and a clearly labelled synthetic sample. Full live PR analysis and account Free-plan/billing state were not verified. The root README and new [`docs/deployment-guide.md`](../deployment-guide.md) now provide current links, exact commands and limits. `.pnpm-store/` is excluded from the pack manifest.

Session 21 re-audited local code at baseline HEAD `960b8f1639a6de99d416763213460215cc74233c9`. Strict acceptance is now **63 Pass / 2 Partial / 0 Unverified (96.9%)**; the weighted A–I estimate remains conservatively **87.8%**. `pnpm verify` (291 tests / 11 packages) and `pnpm build` passed on Node 24.24.0 / pnpm 10.34.9. Fourteen E2E test bodies passed but Playwright shutdown hung; no clean suite exit is claimed. The current deployed browser showed stale results on two candidate PRs. CT-048 manual screen-reader evidence, CT-065 hosted Action evidence and deployed-browser parity, post-fix hosted CI, clean E2E shutdown and a missing Petclinic base SHA remain open. This is not a release-readiness claim. See [`Session 21`](./session-records/21-accuracy-audit-and-evidence-closeout.md) and the [`validation ledger`](./04-validation-ledger.md).

## How to keep this pack current

For each future Codex session, append a dated session record with: prompt filename/hash; model and reasoning effort as displayed by the client; starting Git commit and `git status`; task objective; files changed; explicit decisions; exact commands; pass/fail outputs; screenshots/CI links where available; end Git status; remaining issues. Do not overwrite earlier session records—add a new one and update the index/status snapshot.

## Latest local audit correction — 6 December 2026

Session Record 07 is the latest full acceptance audit. It started from clean HEAD `00f6c86721d32f22f922176a4258522e9b69e65e`, and records 39 Pass, 14 Partial, 12 Unverified CT cases (60.0% strict pass), 83 workspace tests, and 3 Chromium E2E tests. Session Record 08 started from clean HEAD `5205def707092b5dd757e70d1827212b56c2b3b1`; strict CT status remains unchanged because no acceptance suite ran. The pinned Node 24 lint, typecheck and build passed, including Worker dry-run and regenerated Action bundle. Coverage revision gating, explicit UNKNOWN graph edges, selectable live edge evidence, and a bounded ephemeral PR-hunk viewer were implemented. Tests, E2E, live PR, and Action parity were not run. P0/P1 remains incomplete; no commit, push, deploy or publish occurred.

## Session 09 status refresh — 6 December 2026

Agent/model: **Codex**, **GPT 6 Luna**, **High** mode (participant-reported). Starting/ending HEAD `448a2527fa18719dd1d3912f4629658939931f18`; documentation changes unstaged; nothing pushed, deployed or published.

- **Baseline percentages (fixed A–I rubric):** ≈**59% complete / ≈41% pending**. CT status unchanged at 39 Pass / 14 Partial / 12 Unverified (60.0% strict), because no test, lint, typecheck, E2E or build command was executed this session (system Node v26.14.0 vs required `>=24 <25`; no Node 24 found).
- **New plan:** `docs/implementation-plan.md` v1.0 — frozen rubric §0, per-task evidence-pack protocol §1, Stages 0–10 with CT/FR targets §2–§12, execution order §13, definition of 100% §14. Each stage lists exactly which tasks must complete to move each workstream to 95–100%.
- **Completed vs pending documented** in `docs/implementation-audit.md` (rubric table, superseded historical table, Session 09 section) and `docs/implementation-status.md` (workstream snapshot; FR-024 and FR-029 fully implemented; FR-033/FR-034 excluded as deferred).
- **Pack updated:** prompts 10–11 (with hashes), Session Record 09, timeline stage 11, decision log (Session 09), validation ledger (Session 09 including the Node blocker), requirement status §5, integrity §10, limitations blockers 14–15, this README, `evidence/evidence-pack.json`, regenerated `MANIFEST.sha256`.
- **Known correction:** local commits `Commit #1` … `Commit #9` exist; earlier "no commit" statements applied only to their own sessions. **Session 10 addendum:** a read-only `git ls-remote origin main` showed `origin/main` = `448a252` (local HEAD), i.e. the commits are already on the GitHub remote — pushed outside any recorded Codex session, consistent with the participant's manual Git workflow. Canonical statement: `06-integrity-and-provenance.md` §11. No Codex push, deployment, publication, tag, release or PR.

## Session 10 status refresh — 6 December 2026 (roadmap Stage 0.6 + Stage 1)

Agent/model: **Codex**, **GPT 6 Luna**, **High** mode (participant-reported). Prompt 12 (`12-proceed-with-execution.md`, SHA-256 `514B29E6…B281`). Starting/ending HEAD `448a2527fa18719dd1d3912f4629658939931f18` (= `origin/main`); all changes unstaged; nothing staged, committed, pushed, deployed or published by Codex.

- **Toolchain (task 0.6 DONE):** fnm-installed **Node v24.23.0** (default) + pnpm 10.34.9; `engines: >=24 <25` satisfied with `engine-strict=true`.
- **Stage 1 validation (all exit 0 on Node 24):** `install --frozen-lockfile` (12 projects), `lint` (0 warnings), `typecheck` (11 projects), `test`, `build` (Action bundle + Worker dry-run). `test:e2e` failed once on missing Playwright browsers (environment failure, recorded as rework), then **3/3 Chromium** after `playwright install chromium`.
- **Stage 1.3 — 7 new acceptance tests, suite 83 → 90, all green:** analysis-core +3 (CT-042 coverage CURRENT/STALE/UNKNOWN gating + risk gating; UNKNOWN unresolved edges with base+head evidence, no fabricated relationship), web `live-results.test.tsx` +4 (CT-049 patch-absent fallback, CT-050 evidence drawer, coverage revision UI, CT-054 cancel with worker termination). One assertion failure corrected during development (edge carries two provenance refs) — recorded, not hidden.
- **CT movement on executed evidence:** CT-042 Unverified→Pass, CT-049 Unverified→Pass, CT-050 Partial→Pass, CT-054 Unverified→**Partial** → **42 Pass / 14 Partial / 9 Unverified (64.6% strict)**. The ≥40 Pass threshold is met; Critical/High cases remain open, so the contest-release gate is not.
- **Rubric (fixed A–I):** D 68→70, E 45→48, H 55→62 → **≈60% complete / ≈40% pending**, reported separately from the strict CT rate and never averaged with historical estimates.
- **Blockers:** 13 (re-run validation) and 14 (Node 24 toolchain) **closed**; 15 (§6.1 stack decision) **remains open** — the participant's answer came back *Unanswered*, so Stage 6 stays blocked on task 0.4. Stage 10 remains authorization-gated.
- **Pack updated:** prompt 12 + register, Session Record 10 (Stage 0.6/1.1/1.2/1.3/1.4), timeline row 12, decision log (5 new decisions), validation ledger (Session 10 rows 1–18 incl. two recorded failures/rework), requirement status (snapshot + Session 10 + progress-history row), integrity §2 addendum + §11 + §12, limitations blockers 10/13/14/15, this README, `evidence/evidence-pack.json`, regenerated `MANIFEST.sha256`.

## Session 11 status refresh — 7 December 2026 (roadmap Stage 2)

Agent/model: **Codex**, **GPT 6 Luna**, **High** mode (participant-reported). Continued under prompt 12 (no new prompt). Starting/ending HEAD `448a2527fa18719dd1d3912f4629658939931f18` (= `origin/main`, re-checked read-only); all changes unstaged (38 dirty paths); nothing staged, committed, pushed, deployed or published by Codex.

- **Stage 2 tasks 2.1–2.10 all DONE (gate met):** paired immutable-SHA archive fetch (CT-011), truncated-stream `ARCHIVE_INVALID` (CT-012), rename confidence via new additive `FileChange.confidence` (CT-019), binary-extension inventory + `binaryFiles` counter (CT-020), migration wording with no semantic claim (CT-061), anonymous 404 public-only message (CT-053), 3,000-file boundary → `completeness.truncations` + `PARTIAL` status with the limit reason displayed in Markdown and the web coverage panel (CT-010; dead CLI exit-4 branch removed), gitlink `submodule_not_hydrated` (CT-017), bounded GitHub retry policy — 5xx ≤2 jittered retries, rate limits never retried with reset displayed, 422 guidance (CT-059), and the caps benchmark (`docs/performance-benchmark.md`, task 2.10). The gate also required a new **CT-018** added/removed/modified test rather than a loosened gate.
- **Stage 2 validation (all exit 0 on Node v24.23.0):** `lint`, `typecheck` (11 projects), `test` (**115 tests / 16 files**, up from 90/14), `build`; `test:e2e` failed once with `net::ERR_ABORTED` on first navigation (transient environment failure, recorded), then **3/3 Chromium** on full re-run.
- **CT movement on executed evidence:** CT-010/011/012/017/018/019/020/053/059/061 → **Pass** → **52 Pass / 10 Partial / 3 Unverified (80.0% strict)**. The ≥40 Pass threshold holds; CT-052/057/065 (Critical/High, external/live runs) remain open, so the contest-release gate is not.
- **Rubric (fixed A–I):** A 70→95 (stops at 95 — live non-stubbed ingestion unverified), D 70→72, E 48→50, G 60→67, H 62→70 → **≈66% complete / ≈34% pending**, reported separately from the strict CT rate and never averaged with historical estimates.
- **Rework recorded:** incompressible benchmark fixture exceeded the 15 MiB compressed cap (replaced with source-like text; no cap changed); CT-010 fixture initially `INSUFFICIENT` (added dependency edge); first Session 11 E2E run failed on first navigation (environment).
- **Pack updated:** Session Record 11, timeline row 13, decision log (Session 11), validation ledger (Session 11 rows 1–16 incl. three recorded failures/rework), requirement status (snapshot + Session 11 + progress-history row), integrity §13, limitations blockers 10/12/13, this README, `evidence/evidence-pack.json`, regenerated `MANIFEST.sha256`. Next roadmap stage: **Stage 3 (graph, Workstream B 68% → 95%)**.

## Session 12 status refresh — 8 December 2026 (roadmap Stage 3)

Agent/model: **Codex**, **GPT 6 Luna**, **High** mode (participant-reported). Continued under prompt 12 (no new prompt). Starting/ending HEAD `448a2527fa18719dd1d3912f4629658939931f18` (= `origin/main`, re-checked read-only); all changes unstaged; nothing staged, committed, pushed, deployed or published by Codex.

- **Stage 3 tasks 3.1–3.7 all DONE (gate met):** candidate-set `UNKNOWN` evidence for ambiguous overloads and non-`this`/`super` receivers (CT-025); two-child Maven fixture with per-line `MANIFEST` provenance (CT-028); config → Maven → Compose → directory-heuristic boundary precedence with `detectionMethod`, build-context containment and unmatched-root warnings; seeded `fast-check` 4.11.0 graph property suite; resolver breadth (re-exports, tsconfig `paths`, nested `index.*`, Java static/qualified imports); all LLD §9.3 symbol statuses with `SYMBOL_MAPPING_UNRESOLVED` and normalized body/header hashes; baseline-graph seeding so deleted/renamed symbols keep dependents with base-revision evidence.
- **Stage 3 validation (all exit 0 on Node v24.23.0):** `lint`, `typecheck` (11 projects), `test` (**129 tests / 17 files**, up from 115/16; analysis-core 54 incl. 4 properties), `build`; `test:e2e` failed once at `page.goto("/")` (transient environment failure, recorded), then **3/3 Chromium** in 15.7 s.
- **CT movement on executed evidence:** CT-025, CT-028 → **Pass** → **54 Pass / 8 Partial / 3 Unverified (83.1% strict)**. The ≥40 Pass threshold holds; CT-052/057/065 (Critical/High, external/live runs) remain open, so the contest-release gate is not.
- **Rubric (fixed A–I):** B 68→95 → **≈71% complete / ≈29% pending**, reported separately from the strict CT rate and never averaged with historical estimates.
- **Rework recorded:** `maxPaths` is not a traversal option → corrected to `maxPathsPerSeed`; class bodies were hashed into the header (fixed to split all body-bearing declarations); Java primitive field names required `variable_declarator` handling; signature changes initially seeded base instead of head; first E2E run hit the known transient navigation failure.
- **Pack updated:** Session Record 12, timeline row 14, decision log (Session 12), validation ledger (Session 12 rows 1–14 incl. three recorded test failures/rework), requirement status (snapshot + Session 12 + progress-history row + FR-006–013), integrity §14, limitations blockers 1/2 closed and 10/13 updated, this README, `evidence/evidence-pack.json`, regenerated `MANIFEST.sha256`. Next roadmap stage: **Stage 4 (contracts, Workstream C 60% → 95%)**.

## Session 13 status refresh — 8–9 December 2026 (roadmap Stage 4)

Agent/model: **Codex**, **GPT 6 Luna**, **High** mode (participant-reported). Continued under prompt 12 (no new prompt). Starting/ending HEAD `448a2527fa18719dd1d3912f4629658939931f18` (= `origin/main`, re-checked read-only); branch `main`, no tags, 45 dirty paths; all changes unstaged; nothing staged, committed, pushed, deployed or published by Codex.

- **Stage 4 tasks 4.1–4.5 all DONE (gate met):** parameter requiredness/serialization/media-type and request-body rules; range/pattern/format narrowing and response-status add/remove at LLD §10.3 severities; OpenAPI discovery from standard paths, bounded build-config references and `.changetrace.yml` `apiSpecs` with warnings for missing/non-OpenAPI/standard-path-invalid documents; consumer precedence explicit config (`CONFIRMED`, `config-declared-consumer`) → generated client → endpoint literal → dependency declaration → name/path (`POSSIBLE`), with the exact no-consumer fallback and no invented edge; invalid YAML, version mismatch, duplicate `operationId` and cyclic/`$ref` degradation fixtures.
- **Stage 4 validation (all exit 0 on Node v24.23.0):** `lint`, `typecheck` (11 projects), `test` (**140 tests / 17 files**, up from 129/17; analysis-core 65 incl. 11 new contract tests), `build`; `test:e2e` **3/3 Chromium in 20.4 s** on the first run.
- **CT status unchanged: 54 Pass / 8 Partial / 3 Unverified (83.1% strict).** CT-030–038 were already `Pass` and were re-verified with the 11-test contract golden suite; no case was upgraded without executing evidence. The ≥40 Pass threshold holds; CT-052/057/065 (Critical/High, external/live runs) remain open, so the contest-release gate is not met.
- **Rubric (fixed A–I):** C 60→95 → **≈74% complete / ≈26% pending** (weighted 74.4%), reported separately from the strict CT rate and never averaged with historical estimates.
- **Rework recorded:** `ParsedImport.path` → `.source`; `exactOptionalPropertyTypes`-safe `consumes` construction; the first range/pattern fixture produced zero findings because `String.replace` interpreted `$'` in the replacement (fixture-only fix); a spliced `compareResponseSchema` header from an intermediate edit was restored before validation.
- **Pack updated:** Session Record 13, timeline row 15, decision log (Session 13), validation ledger (Session 13 rows 1–12 incl. recorded rework), requirement status (snapshot pointer + FR-014–016 + progress-history row + Session 13), integrity §15, limitations blocker 3 closed and 10/13 updated, this README, prompt register, `evidence/evidence-pack.json`, regenerated `MANIFEST.sha256`. Next roadmap stage: **Stage 5 (verification/risk/report, Workstream D 72% → 95%)**.

## Session 14 status refresh — 9 December 2026 (roadmap Stage 5)

Agent/model: **Codex**, **GPT 6 Luna**, **High** mode (participant-reported). Continued under prompt 12 (no new prompt). Starting/ending HEAD `448a2527fa18719dd1d3912f4629658939931f18` (= `origin/main`, re-checked read-only); branch `main`, no tags, 48 dirty paths; all changes unstaged; nothing staged, committed, pushed, deployed or published by Codex.

- **Stage 5 tasks 5.1–5.6 all DONE (gate met):** coverage credits only an exact head-SHA revision or an explicit `.changetrace.yml` `coverage.currentReports` declaration (base, foreign and revision-less reports excluded; a missing declared path warns); `recommendedTests` ranked by direct symbol reference → service mapping → path convention → lexical with a tab-separated export and an explicit zero-execution section; committed `packages/reporting/fixtures/report.v1.json` and `report.v1.md` goldens validated against the exported `AnalysisReportJsonSchema` envelope and re-serialized byte-for-byte; `recommendedTests` + `testsExecuted: []` schema completeness; and per-factor LLD §13.1 risk cap/clamp/recommendation mutation tests.
- **Stage 5 validation (all exit 0 on Node v24.23.0):** `lint`, `typecheck` (11 projects), `test` (**147 tests / 17 files**, up from 140/17; analysis-core 69, reporting 8), `build`; `test:e2e` **3/3 Chromium in 23.8 s** on the first run.
- **CT status unchanged: 54 Pass / 8 Partial / 3 Unverified (83.1% strict).** CT-039–047 were already `Pass` and were re-verified with 7 new coverage/golden/ranking/risk tests; no case was upgraded without executed evidence. CT-052/057/065 (Critical/High, external/live runs) remain open, so the contest-release gate is not met.
- **Rubric (fixed A–I):** D 72→95 → **≈77% complete / ≈23% pending** (weighted 77.4%), reported separately from the strict CT rate and never averaged with historical estimates.
- **Rework recorded:** the golden JSON fixture initially used JavaScript `"0".repeat(64)` expressions (invalid JSON) and the declared-current coverage fixture asserted the wrong changed line; both were fixture-only fixes. No production gate, risk weight or schema constraint was loosened.
- **Pack updated:** Session Record 14, timeline row 16, decision log (Session 14), validation ledger (Session 14 rows 1–12 incl. recorded rework), requirement status (snapshot pointer + FR-017–020 + progress-history row + Session 14), integrity §16, limitations items 4/10/13, this README, prompt register, `evidence/evidence-pack.json`, regenerated `MANIFEST.sha256`. Next roadmap stage: **Stage 6 (web UI, Workstream E 50% → 95%)**, blocked on the unanswered Stage 0.4 stack decision; Stage 7 (CLI/Action) can proceed independently.

## Session 15 status refresh — 9 December 2026 (roadmap Stage 7)

Agent/model: **Codex**, **GPT 6 Luna**, **High** mode (participant-reported). Continued under prompt 12 (no new prompt). Starting/ending HEAD `448a2527fa18719dd1d3912f4629658939931f18` (= `origin/main`, re-checked read-only); branch `main`, no tags, 70 dirty paths at session end; all changes unstaged; nothing staged, committed, pushed, deployed or published by Codex.

- **Stage 7 tasks 7.1–7.5, 7.7 and 7.8 DONE (7 of 8; gate not met):** complete LLD §17.2 CLI flag surface through typed `parseCliOptions` and an injectable `runCli`, bounded `--config` override disclosed by warning, bounded `--ignore` file, three-language `--languages` allow-list and parsed-facts-only `--cache-dir`; shared runtime-node selection for local/public snapshots and changed files; atomic no-overwrite output and the 0/1/2/3/4/5/130 exit matrix; a real two-commit changed-commit subprocess fixture; Action `config`/`max-depth` inputs, bounds, canonical artifacts and step-summary Markdown; actionlint v1.7.7 CI step plus `scripts/check-workflows.mjs` permission/action-metadata/README-SHA audit; browser ↔ CLI ↔ Action canonical parity; and a `dist`-only `pnpm pack` tarball.
- **Task 7.6 remains PENDING** (participant-controlled public repository required), so the Stage 7 gate is **not** met and CT-058/CT-065 cannot reach `Pass`.
- **Stage 7 validation (all exit 0 on Node v24.23.0):** `lint` (incl. workflow invariants), `typecheck` (11 projects), `test` (**186 tests / 21 files**, up from 147/17), `test:e2e` **3/3 Chromium** (7.7 s earlier run; 16.5 s final re-run), `build`; actionlint v1.7.7 **0 issues**; parity SHA-256 `478f8e2f947210f6f2c94003ac08d67ef13f30de4cd46e334a60dd0f5a4e19bf`; pack listing `package.json` + `dist/` only.
- **CT movement on executed evidence:** CT-056 `Partial` → `Pass`, CT-057 `Unverified` → `Pass`, CT-065 `Unverified` → `Partial` → **56 Pass / 8 Partial / 1 Unverified (86.2% strict)**. CT-052 remains the only `Unverified` case.
- **Rubric (fixed A–I):** F 60→90, H 70→78 → **≈81% complete / ≈19% pending** (weighted 80.99%), reported separately from the strict CT rate and never averaged with historical estimates.
- **Rework recorded:** output-directory creation before the atomic write (`ENOENT`); Action analyzer injection type; CLI local-mode serializer fixture choice; `files: ["dist"]` packaging filter; temp-downloaded actionlint binary. No production gate, exit-code classification, permission rule or parity assertion was loosened.
- **Pack updated:** Session Record 15, timeline row 17, decision log (Session 15), validation ledger (Session 15 rows 1–16 incl. recorded rework), requirement status (snapshot pointer + FR-027/028 + progress-history row + Session 15), integrity §17, limitations items 8/9/10/13, this README, prompt register, `evidence/evidence-pack.json`, regenerated `MANIFEST.sha256`. Next roadmap options: **Stage 6 (web UI, Workstream E 50% → 95%)** — still blocked on the unanswered Stage 0.4 stack decision — or task 7.6 on a participant-controlled public repository.

## Session 17 status refresh - 13 December 2026 (remediation closeout)

Agent/model: **OpenCode**, **DeepSeek V4.1 Flash** (participant-directed implementation of `docs/remediation-plan.md`). Starting/ending HEAD `448a2527fa18719dd1d3912f4629658939931f18` (= `origin/main`, read-only check); branch `main`, no tags; all closeout work unstaged and uncommitted by participant decision; nothing committed, pushed, deployed, published, tagged or released.

- **Routed UI and acceptance surfaces completed:** `/`, `/analyze`, `/sample`, `/sample/:scenarioId`, `/analysis/:reportId`, `/capabilities`, `/about` and the unknown-route state; findings filters; graph with synchronized keyboard list and 5,000-node aggregation; bounded unified/side-by-side diff; evidence drawer; sample index; JSON/Markdown downloads; responsive layout; cancellation and malicious-source E2E.
- **Capabilities/cache disclosure:** shared `CAPABILITY_MATRIX` consumed by CLI and web; AsyncAPI changes emit `ASYNCAPI_NOT_ANALYZED`; real `fake-indexeddb` tests cover isolation, clear-all, source-free storage and TTL; config responses not applied by engine 0.1.0 are disclosed by warning (ADR-0005).
- **Real unseen public PR (CT-052):** `sindresorhus/slugify#78` (base `7c318bd1aa4b4affab29761f15a9604323fe2a3b`, head `9f31d620a761e3a6c5dcea2766c98d9044d1b9c1`) through the shipped CLI and Action: `COMPLETE`, 4 changed / 4 parsed files, 6 changed symbols, 438 nodes, 434 edges, 1 impact path, 1 candidate test, 0 parser errors, 0 findings.
- **P0 defect D-12 found and fixed:** the first shipped-bundle run silently failed every parse because esbuild's CJS shim replaced `import.meta` with `{}` while `web-tree-sitter` calls `createRequire(import.meta.url)`. Both build scripts and the dist-freshness check now pass `--define:import.meta.url=__filename`; the CLI subprocess test and Action dist guard are regressions. The wrong report and its hashes were discarded.
- **Shipped-bundle parity:** CLI JSON `D63D767D...`, Action JSON `DAA6A5AA...`, identical Markdown `9DA13FEC...`; canonical equality `5be392a49d19d531adb402de9ce81386f7308b08d31c2e36b3025f1fb17f069b`; fixture parity `fdd823fc...` unchanged.
- **Status change on executed evidence:** CT-052/054/060/062/063/064 -> `Pass` -> **62 Pass / 3 Partial / 0 Unverified (95.4% strict)**. Remaining: CT-048 (manual screen-reader record), CT-058 and CT-065 (authorized hosted Actions run/artifact URL).
- **Rubric (fixed A–I):** A96/B95/C95/D95/E85/F90/G78/H88/I15 -> **~87.8% complete / ~12.2% pending** (weighted 87.75%), reported separately from the strict CT rate and never averaged.
- **Validation (all exit 0 on Node v24.23.0 / pnpm 10.34.9):** `pnpm verify` (lint, workflow invariants, typecheck, **256 tests / 32 files**, Action dist fresh-build check 6/6), `pnpm test:e2e` (**14/14 Chromium in 39.4 s**; final re-run 30.7 s), `pnpm build`. Action `dist/index.js` SHA-256 `162A506596D6F0EDC0533F2CBB7A4E22495615C8299414D93A1A3477BF9394B6`; CLI bundle `4CF9F80673E83FD36811C014F6999F4642A97167601F8842483105BFAA11810A`.
- **Rework recorded:** wrong pre-fix real-PR report discarded; Action harness needed existing `GITHUB_OUTPUT`/`GITHUB_STEP_SUMMARY` files (harness only); dist guard depends on esbuild's current `createRequire3(__filename)` shim name while the `import_meta.url` absence check is primary. No gate, limit, confidence rule or schema constraint was loosened.
- **Still open / not credited:** CT-048 manual record; CT-058/065 hosted run; WP-12 deployment/publication/release authorization; plan PENDING rows for unimplemented config fields (6.2-6.4, disclosed by warning), actionlint local script (7.9), p50/p95 benchmark (9.5), coverage thresholds (9.6) and large scale fixture (9.7). Task 3.6 is closed by the README report-semantics table and existing independence tests.
- **Pack updated:** Session Record 17 added; Session 17 appended to `02-session-timeline.md`, `03-decision-log.md`, `04-validation-ledger.md`, `05-requirement-and-progress-status.md`, `06-integrity-and-provenance.md` and `07-limitations-and-next-steps.md`; `evidence/evidence-pack.json` refreshed; `MANIFEST.sha256` regenerated with 40 files and `bad=0`.

## Session 19 — main history refresh (15 December 2026)

Agent/model attribution: **Codex / GPT 6 Luna** (participant-specified, not telemetry-confirmed); **High** effort (retrospective estimate). Exact prompt: Prompt 16. Local `main` HEAD is `c6e6d7958c752bddddce3aad60c21e0ed544806f`; the history record now covers initialization plus commits #1–#19, 20 total. Commits #12–#19 were inspected at patch level and summarized in `09-commit-history-and-task-reconstruction.md`.

- **Evidence updated:** patch-level history; CI and UI follow-up descriptions; timeline, decision log, validation ledger, progress snapshot, provenance, limitations, prompt register, JSON index and manifest.
- **No product score change:** the prior CT/rubric measures remain the latest evidence-backed measures, not recalculated by this history review.
- **CI qualification:** several fixes are committed, but this review has no proof that a hosted run after the latest changes passed.
- **Workspace notes:** `.pnpm-store/` remains outside the evidence pack and its manifest. Commit #18 tracks a generated-looking `.wrangler/tmp/bundle-H696EP/middleware-loader.entry.ts`; this requires a separate hygiene decision.
- **Validation:** only documentation integrity/whitespace checks; no package scripts/tests/build run. No commit or push.

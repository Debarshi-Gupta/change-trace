# 09 — Main-branch commit history and implementation task reconstruction

**Review date:** 14 December 2026  
**Branch:** `main`  
**Reviewed HEAD:** `87d2c880146ef9cb30e185b0c93b3697bbee3993`  
**Method:** Read-only review of each commit's metadata, changed paths and patch content, cross-checked against the current tree and the existing evidence-pack records. This is a repository-history analysis, not a transcript of the original Codex sessions.

## Evidence labels and limits

- **Commit-observed** means the hash, date, subject and changed files are directly present in Git history.
- **Patch-derived summary** means the description below is based on what the commit changes. It does not claim that the commit subject is a complete description.
- **Verbatim prompt** means user text preserved in a prompt file and hash-indexed in `MANIFEST.sha256`.
- **Related prompt** means an existing prompt whose objective aligns with a commit or a group of commits. Git commits do not contain prompt IDs, so this is not proof of a one-prompt/one-commit relationship.
- **Reconstructed task brief** is a retrospective description derived from the patch and surrounding repository records. It is not represented as the exact historical user prompt.
- Model attribution **GPT 6 Luna** and estimated reasoning effort are participant-specified/retrospective metadata, not telemetry.

For reconstructed briefs below, confidence is **medium for the broad intent** because the patch and nearby implementation records support it, and **none for exact historical wording** because Git does not store the original prompt. Reasoning-effort bands are estimates for task complexity, not records of the mode actually selected in an earlier session.

All reconstructed task briefs carry the participant-specified model attribution **GPT 6 Luna**. Their individual effort estimates are shown in each entry; neither model nor effort estimates are presented as machine telemetry.

The initial repository commit plus commits #1–#11 are all ancestors of the reviewed `main` HEAD. The current untracked `.pnpm-store/` directory is local cache data and is excluded from this history and from the evidence manifest.

## Commit-by-commit review

### Repository initialization — `ddd936e01ce884ac70012ceec2329a0a77e3afa1` (5 Dec 2026)

- **Patch-derived scope:** Established the pnpm TypeScript workspace, contracts, analysis core, reporting, GitHub client, browser and Node runtimes, CLI/Action shells, React web app, archive Worker, CI/deploy/release workflow scaffolding, package configuration, initial tests, and project documentation/instructions. The patch added 66 files and 5,387 lines.
- **Implementation significance:** Created the initial modular architecture and deployment-preparation boundary; the deployment workflows were explicitly gated/manual, while the CI workflow provided the initial verification sequence.
- **Related prompt:** `01-master-implementation-prompt.md` is the closest captured mission brief. The exact commit-to-prompt linkage is not embedded in Git.
- **Reconstructed task brief — estimated effort: High:** Build the initial ChangeTrace monorepo from the supplied LLD, separate runtime-neutral contracts/core from browser and Node adapters, add the first web/Worker/CLI/Action surfaces, and establish local CI and deployment scaffolding without deploying.

### Commit #1 — `9fbb2c178310bbe616eb7e6397584fd975aa1851` (6 Dec 2026)

- **Patch-derived scope:** Added bounded Tree-sitter WASM parsing and source graph construction for unique local imports. The patch touched 48 files; its large insertion count includes parser/runtime assets. It introduced parser adapters and language grammar/runtime assets alongside shared analysis types and tests.
- **Implementation significance:** Moved the product from file-level change inventory toward syntax-aware Java and TypeScript/JavaScript declarations and evidence-bearing dependency relationships, while retaining bounded static-analysis claims.
- **Related prompt:** Prompts 01–03 describe the initial/continuation implementation mission and selected Tree-sitter architecture; exact commit-level attribution is unverified.
- **Reconstructed task brief — estimated effort: Extra High:** Add browser- and Node-compatible Tree-sitter WASM adapters for the selected language set, extract declarations/imports with source ranges, and create deterministic graph edges only when local import resolution is unique; expose parse limitations rather than guessing.

### Commit #2 — `566e6dd80adea5d33bf237f463920e1d38c81679` (6 Dec 2026)

- **Patch-derived scope:** Refined seven graph/core files, adding 546 lines and removing 233. The patch corrected graph construction so source relationships and their evidence survive analysis/report assembly rather than disappearing between extraction and output.
- **Implementation significance:** Strengthened provenance continuity across graph edges, report evidence and impact traversal; reduced unsupported or empty graph output.
- **Related prompt:** Prompts 02–05 concern continuation and correction against the selected LLD; commit-level linkage is not recorded.
- **Reconstructed task brief — estimated effort: High:** Trace why extracted dependencies were missing or losing evidence in the report, correct graph assembly and edge provenance, and add regression coverage that checks both relationships and supporting source references.

### Commit #3 — `4a0923daea26ba90e7705d4d760c0e62f533b3b2` (6 Dec 2026)

- **Patch-derived scope:** Added a local Git runtime slice across 15 files (488 insertions, 48 deletions). It reads immutable commits and Git objects for local comparisons, adds CLI wiring, and avoids checkout-based source materialization.
- **Implementation significance:** Introduced local comparison as a Node execution path while preserving the rule that repository build/test scripts are not run. The later history extends this slice with limits, selection, cancellation and reporting behavior.
- **Related prompt:** Existing continuation prompts 02–05 request the remaining LLD scope; the later recorded Session 15 prompt/record also documents the expanded local CLI surface, but does not prove this earlier commit's exact prompt.
- **Reconstructed task brief — estimated effort: High:** Add a bounded local Git comparison path that resolves full commit SHAs, reads tree/blob objects without checkout, skips unsafe/unhydrated objects, and feeds the shared analysis engine through the CLI.

### Commit #4 — `f29fb711d331b7acace95d364f87d7d781a040f0` (6 Dec 2026)

- **Patch-derived scope:** Initialized the Codex evidence-pack structure across 21 files, adding 2,913 lines. It created project context, prompts, session records, timeline, decision/validation/progress/provenance/limitations documents and a manifest.
- **Implementation significance:** Established an audit trail alongside implementation, including clear qualifications for reported tests and participant-provided context.
- **Related prompt:** The original implementation/continuation prompt set (01–05) is preserved in the new pack; the exact instruction that created this commit is not embedded in the commit.
- **Reconstructed task brief — estimated effort: Medium:** Create a maintainable evidence pack that records source-of-truth documents, prompts, implementation sessions, decisions, validation, current gaps and file integrity without claiming unobserved telemetry or test results.

### Commit #5 — `6435b5af05cc2025c669d767ae3cc67ed1147d08` (6 Dec 2026)

- **Patch-derived scope:** Added bounded OpenAPI breaking-change findings for optional response-property changes, with associated analysis-core tests and corresponding report/Action bundle updates. The patch modified 16 files (585 insertions, 37 deletions).
- **Implementation significance:** Began contract-aware impact reporting and established tested compatibility behavior rather than treating API documents as generic changed files.
- **Related prompt:** `06-master-implementation-prompt.md` is the closest detailed captured implementation prompt; the repository does not bind it directly to this commit.
- **Reconstructed task brief — estimated effort: High:** Implement a narrow, deterministic OpenAPI compatibility slice for response schemas, preserve base/head evidence, avoid claiming full specification semantics, and add focused tests and reporting.

### Commit #6 — `00f6c86721d32f22f922176a4258522e9b69e65e` (6 Dec 2026)

- **Patch-derived scope:** Added source-backed test-impact association work across 16 files (582 insertions, 53 deletions), including analysis-core behavior/tests and related Action/report output updates.
- **Implementation significance:** Connects changed production source to candidate JUnit/Vitest tests using repository evidence and conservative associations; candidate tests are recommendations, not execution results.
- **Related prompt:** `07-continuation-complete-remaining-lld-scope.md` explicitly prioritizes source/test evidence; the exact commit mapping remains unverified.
- **Reconstructed task brief — estimated effort: High:** Associate test files with changed production code using unique source imports when available, retain provenance/confidence, keep convention-only matches weaker, and phrase missing associations as missing evidence within the indexed snapshot.

### Commit #7 — `5205def707092b5dd757e70d1827212b56c2b3b1` (6 Dec 2026)

- **Patch-derived scope:** Expanded OpenAPI consumer mapping and compatibility checks across 25 files (661 insertions, 133 deletions). The patch includes source-backed consumer relations, contract comparison rules, schemas/reporting, browser UI and regression tests.
- **Implementation significance:** Links API operations to likely source consumers using explicit syntax/declaration evidence and bounded heuristics, with uncertainty retained rather than promoted to confirmed dependencies.
- **Related prompt:** `08-remaining-p0-p1-continuation.md` and `09-remaining-p0-p1-work.md` align with continued P0/P1 work; no commit-level prompt identifier exists.
- **Reconstructed task brief — estimated effort: Extra High:** Extend the bounded OpenAPI rule set, map operations to in-repository consumers using the strongest available evidence first, retain heuristic matches at lower confidence, and ensure unresolved/external references are disclosed without network resolution or fabricated findings.

### Commit #8 — `9ce7b0a063ead7cce624e8be476a06d843c33c13` (6 Dec 2026)

- **Patch-derived scope:** Added bounded LCOV/JaCoCo ingestion and revision gating across 23 files (376 insertions, 44 deletions), including browser/report presentation and tests.
- **Implementation significance:** Coverage evidence is accepted only with revision-aware qualification; it is not presented as a test run performed by ChangeTrace.
- **Related prompt:** Prompt 09 requests remaining P0/P1 work; Session Record 08 documents coverage ingestion and graph/UI evidence. Exact prompt-to-commit linkage is unverified.
- **Reconstructed task brief — estimated effort: High:** Parse bounded LCOV/JaCoCo artifacts, associate changed-line hits only when revision evidence supports the current head, and disclose stale or unknown revision status throughout risk and report output.

### Commit #9 — `448a2527fa18719dd1d3912f4629658939931f18` (6 Dec 2026)

- **Patch-derived scope:** Added the selected LLD and informational deployment plan and reconciled repository instructions/docs with the selected specification; nine files changed (2,904 insertions, 14 deletions).
- **Implementation significance:** Made the product/engineering source of truth explicit and documented the deployment boundary. This commit is primarily specification and governance material, not a claim that the described release was deployed.
- **Related prompts:** Prompts 10 and 11 record the baseline assessment and 100% roadmap requests around this period. Exact commit attribution is not stored in Git.
- **Reconstructed task brief — estimated effort: High:** Reconcile the repository against the selected LLD version, preserve the deployment plan as informational, record architecture and acceptance criteria, and create a staged evidence-based path to completion without treating deployment guidance as authorization.

### Commit #10 — `9d8cc5cf4433d7a64875e805b51ba1b4162464f7` (13 Dec 2026)

- **Patch-derived scope:** A broad implementation/closeout update across 124 files (11,447 insertions, 1,256 deletions). The patch includes routed web workspaces and findings/graph/diff/evidence surfaces; cache/capability/error contracts; parser and graph caps; CLI and GitHub Action inputs, runners and tests; report schemas/goldens; config/risk/completeness behavior; workflow checks; ADRs; remediation/status/evidence docs; and rebuilt tracked Action output.
- **Implementation significance:** Consolidated the P0/P1 product into coherent browser, CLI and Action surfaces, added acceptance/security evidence, and fixed the shipped CommonJS parser initialization path with an `import.meta.url` define and regression checks. The detailed Session 17 record attributes the real-PR run and D-12 fix to this implementation period.
- **Related prompt:** `12-proceed-with-execution.md` authorizes roadmap execution; Session Records 10–17 document the later implementation sequence. The commit aggregates work from multiple sessions, so it must not be described as the result of one exact prompt.
- **Reconstructed task brief — estimated effort: Extra High:** Continue the actual repository against the selected LLD; close implementation and correctness gaps across reports, contracts, parser limits, graph traversal, config disclosure, CLI/Action parity and routed UI; add regression/adversarial evidence; correct the shipped-bundle parser behavior; refresh the evidence pack; keep deployment, publication and Git release operations gated.

### Commit #11 — `87d2c880146ef9cb30e185b0c93b3697bbee3993` (14 Dec 2026)

- **Patch-derived scope:** Updated six files (319 insertions, 137 deletions): `DiffView.tsx`, `EvidenceDrawer.tsx`, `GraphView.tsx`, `ReportWorkspace.tsx`, `styles.css`, and `docs/changetrace-lld.md`.
- **Implementation significance:** Refined graph and report workspace behavior, evidence presentation and diff UI styling/content, while revising LLD wording to match implementation decisions. The commit subject is “Fixed UI Bugs”; the patch does not include a CI workflow change.
- **Related prompt:** No exact prompt for this commit appears in the captured prompt register. The current CI/evidence task prompts are preserved separately as prompts 13–15 and are not retroactively attributed to this commit.
- **Reconstructed task brief — estimated effort: High:** Review the live report workspace for UI defects in graph interaction, evidence detail and diff presentation; fix the affected React components/styles and reconcile the LLD text with the implemented UI without altering analysis semantics.

## Captured prompts and commit association

Prompts 01–12 already exist in `prompts/`. They cover the initial implementation, successive LLD continuations, audit/roadmap, and roadmap execution. Prompts 13–15 preserve the three actual user messages for the present CI/history evidence task. The register distinguishes exact text from the retrospective task briefs above.

The commit subjects, dates, hashes, changed-file counts and patch summaries are repository evidence. Historical prompt wording for commits whose prompt was not preserved is not recoverable from Git; the briefs above are explicitly retrospective. No hidden reasoning transcript is claimed. Decision records summarize observable engineering rationale and consequences.

## Implementation and validation evidence index

| History area | Representative implementation paths | Existing session/validation evidence |
|---|---|---|
| Initialization | [Contracts](../../packages/contracts/src/index.ts), [analysis core](../../packages/analysis-core/src/index.ts), [GitHub client](../../packages/github-client/src/index.ts), [web app](../../apps/web/src/ui/App.tsx), [archive Worker](../../apps/archive-worker/src/index.ts) | [`01-initial-foundation-response.md`](session-records/01-initial-foundation-response.md); [`04-validation-ledger.md`](04-validation-ledger.md) historical foundation rows |
| Tree-sitter parser and initial graph | [Parser adapters](../../packages/parser-adapters/src/index.ts), [Node adapter](../../packages/parser-adapters/src/node.ts), [browser adapter](../../packages/parser-adapters/src/browser.ts), [source graph](../../packages/analysis-core/src/source-graph.ts) | [`02-parser-and-browser-worker-response.md`](session-records/02-parser-and-browser-worker-response.md); later parser tests in the validation ledger |
| Graph evidence and impact | [Source graph](../../packages/analysis-core/src/source-graph.ts), [analysis tests](../../packages/analysis-core/src/index.test.ts) | [`03-graph-and-openapi-hardening-response.md`](session-records/03-graph-and-openapi-hardening-response.md); graph acceptance cases in [`implementation-audit.md`](../implementation-audit.md) |
| Local Git and CLI | [Local Git runtime](../../packages/runtime-node/src/local-git.ts), [CLI entry](../../packages/cli/src/index.ts), [local Git tests](../../packages/runtime-node/src/local-git.test.ts) | [`04-local-git-cache-and-interrupted-validation.md`](session-records/04-local-git-cache-and-interrupted-validation.md), [`15-stage-7-cli-action-parity.md`](session-records/15-stage-7-cli-action-parity.md) |
| OpenAPI and test impact | [Analysis engine](../../packages/analysis-core/src/index.ts), [analysis tests](../../packages/analysis-core/src/index.test.ts), [reporting](../../packages/reporting/src/index.ts) | [`05-master-p0-p1-audit-and-openapi-slice.md`](session-records/05-master-p0-p1-audit-and-openapi-slice.md), [`06-phase-f-test-impact-associations.md`](session-records/06-phase-f-test-impact-associations.md), [`07-p0-p1-contract-graph-ingestion-and-report.md`](session-records/07-p0-p1-contract-graph-ingestion-and-report.md) |
| Coverage evidence and review UI | [Analysis engine](../../packages/analysis-core/src/index.ts), [web UI](../../apps/web/src/ui/App.tsx), [report contract](../../packages/contracts/src/index.ts) | [`08-p0-p1-coverage-graph-and-review-ui.md`](session-records/08-p0-p1-coverage-graph-and-review-ui.md) |
| Specification and completion roadmap | [LLD](../changetrace-lld.md), [deployment plan](../changetrace-free-deployment-plan.md), [AGENTS.md](../../AGENTS.md), [implementation plan](../implementation-plan.md) | [`09-baseline-assessment-and-roadmap.md`](session-records/09-baseline-assessment-and-roadmap.md); prompt records 10–11 |
| Broad implementation closeout | [Web UI](../../apps/web/src/ui/), [analysis core](../../packages/analysis-core/src/), [Node runtime](../../packages/runtime-node/src/), [CLI](../../packages/cli/src/), [Action](../../action/src/), [ADRs](../adr/) | [`10-stage-0.6-toolchain-and-stage-1-baseline.md`](session-records/10-stage-0.6-toolchain-and-stage-1-baseline.md) through [`17-remediation-closeout.md`](session-records/17-remediation-closeout.md); current audit/status docs |
| UI bug-fix commit | [DiffView](../../apps/web/src/ui/DiffView.tsx), [EvidenceDrawer](../../apps/web/src/ui/EvidenceDrawer.tsx), [GraphView](../../apps/web/src/ui/GraphView.tsx), [ReportWorkspace](../../apps/web/src/ui/ReportWorkspace.tsx), [styles](../../apps/web/src/ui/styles.css), [LLD](../changetrace-lld.md) | Patch is directly visible in commit #11 (`git show 87d2c88`); no earlier commit-specific session record was found |
| CI setup correction and current history documentation | [CI workflow](../../.github/workflows/ci.yml), this history file, Session Record 18 | [`18-ci-fix-and-main-history-audit.md`](session-records/18-ci-fix-and-main-history-audit.md), [`04-validation-ledger.md`](04-validation-ledger.md) Session 18 |

## Current CI issue found after the committed history

The supplied GitHub job URL is [run 49272482164, job 151594040740](https://github.com/Debarshi-Gupta/change-trace/actions/runs/49272482164/job/151594040740). Its annotation reports that `actions/setup-node@v4` could not locate executable `pnpm` while configuring `cache: pnpm`; the workflow enabled Corepack only in the following step. The failing run therefore did not reach dependency installation or the test/build steps. The workflow correction and the lack of a hosted post-fix run are documented in Session Record 18 and the validation ledger.

# 09 — Main-branch commit history and implementation task reconstruction

**Review date:** 18 December 2026
**Branch:** `main`
**Reviewed HEAD:** `963a9dda5769d884ed26c2d8b1ee21f835803042` (#22)
**Method:** Read-only review of each commit's metadata, changed paths and patch content, cross-checked against the current tree and the existing evidence-pack records. This is a repository-history analysis, not a transcript of the original Codex sessions.

## Evidence labels and limits

- **Commit-observed** means the hash, date, subject and changed files are directly present in Git history.
- **Patch-derived summary** means the description below is based on what the commit changes. It does not claim that the commit subject is a complete description.
- **Verbatim prompt** means user text preserved in a prompt file and hash-indexed in `MANIFEST.sha256`.
- **Related prompt** means an existing prompt whose objective aligns with a commit or a group of commits. Git commits do not contain prompt IDs, so this is not proof of a one-prompt/one-commit relationship.
- **Reconstructed task brief** is a retrospective description derived from the patch and surrounding repository records. It is not represented as the exact historical user prompt.
- Model attribution **OpenAI GPT-6 Luna**, Medium and High effort only, is developer-confirmed. Retrospective effort labels below estimate task demand; they are not telemetry for an individual historical session.

For reconstructed briefs below, confidence is **medium for the broad intent** because the patch and nearby implementation records support it, and **none for exact historical wording** because Git does not store the original prompt. Reasoning-effort bands are estimates for task complexity, not records of the mode actually selected in an earlier session.

All reconstructed task briefs carry the developer-confirmed attribution **OpenAI GPT-6 Luna**. Their individual effort estimates use Medium or High only and are not presented as machine telemetry.

The initial repository commit plus commits #1–#22 are all ancestors of the reviewed `main` HEAD. The current untracked `.pnpm-store/` directory is local cache data and is excluded from this history and from the evidence manifest.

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
- **Reconstructed task brief — estimated effort: High:** Add browser- and Node-compatible Tree-sitter WASM adapters for the selected language set, extract declarations/imports with source ranges, and create deterministic graph edges only when local import resolution is unique; expose parse limitations rather than guessing.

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
- **Reconstructed task brief — estimated effort: High:** Extend the bounded OpenAPI rule set, map operations to in-repository consumers using the strongest available evidence first, retain heuristic matches at lower confidence, and ensure unresolved/external references are disclosed without network resolution or fabricated findings.

### Commit #8 — `9ce7b0a063ead7cce624e8be476a06d843c33c13` (6 Dec 2026)

- **Patch-derived scope:** Added bounded LCOV/JaCoCo ingestion and revision gating across 23 files (376 insertions, 44 deletions), including browser/report presentation and tests.
- **Implementation significance:** Coverage evidence is accepted only with revision-aware qualification; it is not presented as a test run performed by ChangeTrace.
- **Related prompt:** Prompt 09 requests remaining P0/P1 work; Coverage ingestion and graph/UI evidence are supported by the source and test history. Exact prompt-to-commit linkage is unverified.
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
- **Reconstructed task brief — estimated effort: High:** Continue the actual repository against the selected LLD; close implementation and correctness gaps across reports, contracts, parser limits, graph traversal, config disclosure, CLI/Action parity and routed UI; add regression/adversarial evidence; correct the shipped-bundle parser behavior; refresh the evidence pack; keep deployment, publication and Git release operations gated.

### Commit #11 — `87d2c880146ef9cb30e185b0c93b3697bbee3993` (14 Dec 2026)

- **Patch-derived scope:** Updated six files (319 insertions, 137 deletions): `DiffView.tsx`, `EvidenceDrawer.tsx`, `GraphView.tsx`, `ReportWorkspace.tsx`, `styles.css`, and `docs/changetrace-lld.md`.
- **Implementation significance:** Refined graph and report workspace behavior, evidence presentation and diff UI styling/content, while revising LLD wording to match implementation decisions. The commit subject is “Fixed UI Bugs”; the patch does not include a CI workflow change.
- **Related prompt:** No exact prompt for this commit appears in the captured prompt register. The current CI/evidence task prompts are preserved separately as prompts 13–15 and are not retroactively attributed to this commit.
- **Reconstructed task brief — estimated effort: High:** Review the live report workspace for UI defects in graph interaction, evidence detail and diff presentation; fix the affected React components/styles and reconcile the LLD text with the implemented UI without altering analysis semantics.

## Captured prompts and commit association

Prompts 01–12 cover the initial implementation, successive LLD continuations, audit/roadmap, and roadmap execution. Prompts 13–15 preserve the CI/history planning exchange; Prompt 16 preserves the current latest-history request. Commit #13 and commits #16–#19 also have directly corresponding user requests in the conversation; other prompt-to-patch associations are described cautiously where exact linkage is not available. The register distinguishes exact text from the retrospective task briefs above.

The commit subjects, dates, hashes, changed-file counts and patch summaries are repository evidence. Historical prompt wording for commits whose prompt was not preserved is not recoverable from Git; the briefs above are explicitly retrospective. No hidden reasoning transcript is claimed. Decision records summarize observable engineering rationale and consequences.

## Implementation and validation evidence index

| History area | Representative implementation paths | Existing session/validation evidence |
|---|---|---|
| Initialization | [Contracts](../../packages/contracts/src/index.ts), [analysis core](../../packages/analysis-core/src/index.ts), [GitHub client](../../packages/github-client/src/index.ts), [web app](../../apps/web/src/ui/App.tsx), [archive Worker](../../apps/archive-worker/src/index.ts) | [lifecycle timeline](02-session-timeline.md); [`04-validation-ledger.md`](04-validation-ledger.md) historical foundation rows |
| Tree-sitter parser and initial graph | [Parser adapters](../../packages/parser-adapters/src/index.ts), [Node adapter](../../packages/parser-adapters/src/node.ts), [browser adapter](../../packages/parser-adapters/src/browser.ts), [source graph](../../packages/analysis-core/src/source-graph.ts) | [lifecycle timeline](02-session-timeline.md); later parser tests in the validation ledger |
| Graph evidence and impact | [Source graph](../../packages/analysis-core/src/source-graph.ts), [analysis tests](../../packages/analysis-core/src/index.test.ts) | [lifecycle timeline](02-session-timeline.md); graph acceptance cases in [`implementation-audit.md`](../implementation-audit.md) |
| Local Git and CLI | [Local Git runtime](../../packages/runtime-node/src/local-git.ts), [CLI entry](../../packages/cli/src/index.ts), [local Git tests](../../packages/runtime-node/src/local-git.test.ts) | [lifecycle timeline](02-session-timeline.md), [lifecycle timeline](02-session-timeline.md) |
| OpenAPI and test impact | [Analysis engine](../../packages/analysis-core/src/index.ts), [analysis tests](../../packages/analysis-core/src/index.test.ts), [reporting](../../packages/reporting/src/index.ts) | [lifecycle timeline](02-session-timeline.md), [lifecycle timeline](02-session-timeline.md), [lifecycle timeline](02-session-timeline.md) |
| Coverage evidence and review UI | [Analysis engine](../../packages/analysis-core/src/index.ts), [web UI](../../apps/web/src/ui/App.tsx), [report contract](../../packages/contracts/src/index.ts) | [lifecycle timeline](02-session-timeline.md) |
| Specification and completion roadmap | [LLD](../changetrace-lld.md), [deployment plan](../changetrace-free-deployment-plan.md), [AGENTS.md](../../AGENTS.md), [implementation plan](../implementation-plan.md) | [lifecycle timeline](02-session-timeline.md); prompt records 10–11 |
| Broad implementation closeout | [Web UI](../../apps/web/src/ui/), [analysis core](../../packages/analysis-core/src/), [Node runtime](../../packages/runtime-node/src/), [CLI](../../packages/cli/src/), [Action](../../action/src/), [ADRs](../adr/) | [lifecycle timeline](02-session-timeline.md) through [lifecycle timeline](02-session-timeline.md); current audit/status docs |
| UI bug-fix commit | [DiffView](../../apps/web/src/ui/DiffView.tsx), [EvidenceDrawer](../../apps/web/src/ui/EvidenceDrawer.tsx), [GraphView](../../apps/web/src/ui/GraphView.tsx), [ReportWorkspace](../../apps/web/src/ui/ReportWorkspace.tsx), [styles](../../apps/web/src/ui/styles.css), [LLD](../changetrace-lld.md) | Patch is directly visible in commit #11 (`git show 87d2c88`); no earlier commit-specific session record was found |
| CI setup correction and current history documentation | [CI workflow](../../.github/workflows/ci.yml), this history file | [lifecycle timeline](02-session-timeline.md), [validation ledger](04-validation-ledger.md) |

## CI and UI follow-up history through commit #19

The first recorded CI failure is [run 49272482164, job 151594040740](https://github.com/Debarshi-Gupta/change-trace/actions/runs/49272482164/job/151594040740): setup-node could not locate `pnpm` while configuring `cache: pnpm`, because Corepack was enabled later. Commit #12 fixes that ordering. Subsequent user-provided failures led to test-fixture corrections (#14–#15), an Ubuntu 24.04 runner pin after Playwright 1.53.2 dependency installation failed on Ubuntu 26.04 (#16), and an E2E disclosure-state correction after the `customerId` assertion timed out (#17). Commits #13, #18 and #19 address requested UI branding/license, browser autocomplete and horizontal overflow. These commits are listed after the initial #1–#11 review; they do not establish that the hosted workflow subsequently passed. See Session Records 18–19 and the validation ledger.

## Commit #12 — `36c7bef8df4908be88cdcd2c8075f5443418aaa8` (14 Dec 2026)

- **Patch-derived scope:** Updated the CI workflow and expanded the evidence pack with the first full-history record through commit #11 (17 files in the patch, including CI, pack documents, JSON, prompts and a session summary).
- **Implementation detail:** `pnpm/action-setup@v4` installs pnpm 10.34.9 before `actions/setup-node@v4` resolves `cache: pnpm`; the Node 24 and pnpm cache configuration remains. A guard prints/checks Node major 24 and exact pnpm 10.34.9 before the frozen-lockfile install. The later `corepack enable` step was removed. Existing lint, typecheck, test, E2E, build and Action bundle steps were retained.
- **Evidence/validation:** Session 18 records the supplied failed run 49272482164 and its `Unable to locate executable file: pnpm` annotation, static ordering review, lack of local actionlint and absence of post-fix hosted evidence. The run preceded this patch.
- **Related prompt:** prompts 13–15 cover the captured CI/evidence scope and full-history clarification. They are not asserted to represent a unique prompt that generated every file in this aggregate commit.
- **Reconstructed task brief — estimated effort: High:** Correct the observed pnpm cache initialization failure with a deterministic toolchain setup order and version check; preserve other CI gates; document the failure and audit the then-current `main` patches with clear prompt provenance.

## Commit #13 — `db71bed99faa1d4b32b3df96671470d219a6cf39` (14 Dec 2026)

- **Patch-derived scope:** Five files changed: root README, `apps/web/src/ui/App.tsx`, `ReportWorkspace.tsx`, UI styles and new `license.md`.
- **Implementation detail:** Added a branded ChangeTrace™ header treatment and a site-wide creator attribution footer with a DG emblem, “By Debarshi Gupta,” and a short product motto. Updated landing, about, not-found, missing-report and report-workspace brand renderings. Added custom noncommercial terms requiring prior explicit written approval for commercial use, with third-party component licenses explicitly unaffected; the README links to those terms.
- **Related prompt:** The captured user request asked for a sophisticated visible “By Debarshi Gupta” trademark treatment and a license restricting commercial use without explicit approval. This association is from the conversation, not encoded in Git metadata.
- **Reconstructed task brief — estimated effort: Medium:** Add a distinctive, responsive creator attribution consistently across the UI and document the requested commercial-use boundary while preserving third-party license terms and linking the policy from the root README.

## Commit #14 — `9e50ea6c696731537edae13b28579ee9f91ec034` (14 Dec 2026)

- **Patch-derived scope:** Changed `apps/web/src/ui/ui-surfaces.test.tsx` only.
- **Implementation detail:** Replaced assertions for aggregation of every node above 5,000 with tests that require the graph projection to keep evidence-backed impact paths under the node/edge display budget. The synthetic graph now supplies evidence records and impact paths; the tests assert selected changed-node retention and deterministic omissions. This changes test expectations and fixtures, not production graph code.
- **Related prompt:** A GitHub CI failure was reported during this period. The exact prompt-to-patch relationship is not persisted in Git; see the captured CI conversation and this patch for the observable connection.
- **Reconstructed task brief — estimated effort: Medium:** Align stale graph UI tests with the evidence-backed bounded projection contract, supply valid evidence/path fixtures, and assert both retained relationships and display-budget omissions.

## Commit #15 — `6df31036cb30a7eb83885b0afc910c5a589b4643` (14 Dec 2026)

- **Patch-derived scope:** Changed `apps/web/src/ui/App.test.tsx` and `packages/runtime-node/src/local-git.test.ts`.
- **Implementation detail:** The UI test now clears stubbed environment values after each test and explicitly stubs the archive proxy URL as empty in the relevant test, avoiding dependence on CI environment configuration. Local-Git test cases use named 10,000-file and 32 MiB limits rather than 100 files, which allows the test to analyze the checked-out repository under current fixture size. The cache test receives an explicit 30-second timeout.
- **Related prompt:** CI was still failing according to the user-provided run sequence; the exact request wording that maps to these two test-fixture changes is not established by commit metadata.
- **Reconstructed task brief — estimated effort: Medium:** Make the relevant tests independent of ambient Vite environment variables and scale local Git test bounds to the actual checkout while preserving a bounded fixture and avoiding production limit changes.

## Commit #16 — `ae0cb39b78907a3939ab84a9394adbfacc7c4081` (14 Dec 2026)

- **Patch-derived scope:** Updated `.github/workflows/ci.yml` only.
- **Implementation detail:** Pinned the runner from mutable `ubuntu-latest` to `ubuntu-24.04`, with a comment explaining that Playwright 1.53.2 cannot install system dependencies on Ubuntu 26.04. The pnpm setup ordering/version guard from #12 remains in the workflow.
- **Related prompt:** User supplied a hosted failure showing `playwright install --with-deps chromium --only-shell` could not install dependencies on Ubuntu 26.04 with Playwright 1.53.2. The commit patch matches this reported incompatibility.
- **Reconstructed task brief — estimated effort: Medium:** Keep the existing browser-test dependency path and pin the hosted runner to an OS release supported by the repository's Playwright version, documenting the compatibility reason.

## Commit #17 — `e14f7559185b828bc58acaf4b3eca6db0b061943` (14 Dec 2026)

- **Patch-derived scope:** Updated `apps/web/e2e/ui.spec.ts` only.
- **Implementation detail:** The diff-viewer E2E now obtains the contract-file button and removed-property locator once, checks its initial expanded state and visible content, clicks to assert collapsed/hidden state, then reopens and asserts expanded/visible state. This removes an unreliable assumption that clicking an already expanded file reveals its content and makes the intended interaction explicit.
- **Related prompt:** The user supplied a Playwright failure waiting for `customerId` after clicking the contract row in an E2E test, with the row already expanded in the UI. The test patch directly exercises the observed state transition.
- **Reconstructed task brief — estimated effort: Medium:** Correct the failing E2E interaction by asserting the initial disclosure state and deliberately checking both collapse and re-expansion, rather than clicking an already-open row and expecting a state change.

## Commit #18 — `6d19e7df3ee8628eeb9e2cede74ecb4b449a71a7` (14 Dec 2026)

- **Patch-derived scope:** Updated `App.tsx` and `App.test.tsx`, and added a file at `.wrangler/tmp/bundle-H696EP/middleware-loader.entry.ts` (tracked in this commit; 134 lines).
- **Implementation detail:** Set `autoComplete="off"` on both the repository/PR URL field and PR-number field. The UI test now asserts both attributes. The same commit includes a generated-looking Wrangler temporary middleware loader path; the history shows it as a tracked addition but does not establish why it was included or whether it is required.
- **Related prompt:** The user explicitly requested that previous inputs not appear when either input is clicked. The implementation uses the browser autocomplete attribute; the test verifies the DOM attribute, not browser-specific suppression of every saved-form suggestion.
- **Reconstructed task brief — estimated effort: Medium:** Suppress browser autofill suggestions for the two analysis inputs and add regression assertions. Review whether the temporary `.wrangler` loader file belongs in the source history before any cleanup; do not infer deployment activity from its path.

## Commit #19 — `c6e6d7958c752bddddce3aad60c21e0ed544806f` (14 Dec 2026)

- **Patch-derived scope:** Updated `apps/web/src/ui/styles.css` and `apps/web/e2e/ui.spec.ts`.
- **Implementation detail:** Added responsive shrink and wrapping rules for long paths, hashes, identifiers, code, evidence locations, graph nodes and buttons; enabled wrapping for report tabs and result context; constrained inline report previews; and clipped horizontal body overflow. The mobile E2E now requires body min-width 0, checks document scroll width against a 375-pixel viewport before and after opening side-by-side diff, and retains graph sizing assertions.
- **Related prompt:** The user requested that all UI text wrap and that no side scrollbar appear, with a supplied screenshot of overflow in a report evidence layout. The test patch covers horizontal document overflow at the tested mobile states; it does not prove every route/content combination at every viewport.
- **Reconstructed task brief — estimated effort: High:** Trace the screenshot's narrow-panel overflow to min-content sizing and unbroken evidence/code strings, add bounded wrapping/shrink rules to key report surfaces, and strengthen the mobile E2E against document-level horizontal overflow.

## Implementation and validation evidence index — latest commits

| History area | Representative implementation paths | Evidence and qualification |
|---|---|---|
| CI toolchain and hosted runner | [Workflow](../../.github/workflows/ci.yml) | Commit #12 installs pnpm before setup-node cache setup; #16 pins Ubuntu 24.04 for the Playwright 1.53.2 dependency path. The workflow patch documents the toolchain ordering and pinned runner. Hosted results are outside this commit-patch review. |
| Branding and use terms | [App shell](../../apps/web/src/ui/App.tsx), [UI styles](../../apps/web/src/ui/styles.css), [license](../../license.md) | Commit #13 adds the branded creator footer and explicit commercial-approval terms. No legal review or deployment is claimed. |
| Graph and local test fixtures | [UI surface tests](../../apps/web/src/ui/ui-surfaces.test.tsx), [App tests](../../apps/web/src/ui/App.test.tsx), [local Git tests](../../packages/runtime-node/src/local-git.test.ts) | Commits #14–#15 update bounded graph evidence assertions, isolate environment configuration and increase local checkout test budgets; these are test changes, not product behavior changes. |
| Browser input and responsive overflow | [App](../../apps/web/src/ui/App.tsx), [UI styles](../../apps/web/src/ui/styles.css), [E2E tests](../../apps/web/e2e/ui.spec.ts) | Commit #18 requests autocomplete suppression and adds attribute assertions. Commit #19 adds responsive wrapping and 375px horizontal-overflow assertions. Browser-specific saved-value behavior and all-route/all-size overflow remain broader than these assertions. |
| Tracked generated-looking artifact | `.wrangler/tmp/bundle-H696EP/middleware-loader.entry.ts` | Commit #18 adds this path. Its necessity is not established by the patch or current review; inspect before cleanup. It is not deployment evidence. |

## Main history scope summary

The pack records initialization `ddd936e` and commits #1–#22 (23 total), ending at `963a9dda5769d884ed26c2d8b1ee21f835803042`. Commits #21 and #22 are summarized below. Prompt 16 preserves the history-refresh request; Prompt 17 the deployment/README request; and Prompt 19 the accuracy-audit request. Prompts 18 and 20 are explicitly reconstructed briefs, not verbatim historical prompts. Retrospective task briefs are not presented as hidden reasoning.

## Commit #20 — `8c39abe2370ba75df724b410f7e966d244130422` (15 Dec 2026)

- **Patch-derived scope:** Updated the Codex evidence pack only: context, timeline, decision log, validation ledger, requirement status, provenance, limitations, README index, JSON index, manifest, commit-history register, Prompt 16 .
- **Implementation significance:** Expanded the evidence period and main-history review from commit #18 to commit #19, documenting the later CI runner and E2E fixes, autocomplete suppression and responsive wrapping. No product source implementation was changed by this commit.
- **Prompt association:** `prompts/16-latest-main-history-update.md` captures the exact request to update evidence for latest commits. This session adds the commit patch review; exact historical prompt-to-file mapping is not inferred beyond the preserved prompt.
- **Reconstructed task brief — estimated effort: Medium:** Review newly committed main history through #19 at patch level; reconcile the evidence pack's history, CI status, current progress snapshot and provenance; refresh the integrity records.

## Commit #21–#22 and current-session evidence

### Commit #21 — `960b8f1639a6de99d416763213460215cc74233c9` (16 Dec 2026)

- **Patch-derived scope:** Updated the README, deployment configuration, implementation records, and evidence pack. The code diff adds no product analysis behavior; it refreshes project-facing information and deployment settings.
- **Related prompt:** Prompt 17 is the preserved README/deployment documentation request. Exact commit-to-prompt linkage is not embedded in Git.
- **Reconstructed task brief — estimated effort: Medium:** Refresh the project overview and deployment documentation against the then-current product, reconcile deployment configuration and implementation notes, and avoid presenting endpoint checks as complete hosted product verification.

### Commit #22 — `963a9dda5769d884ed26c2d8b1ee21f835803042` (16 Dec 2026)

- **Patch-derived scope:** Added streamed archive byte enforcement, authoritative PR changed-file metadata and snapshot divergence diagnostics (ADR-0009), corrected Java test-candidate suffix handling, hardened workflow `uses:` scanning, and added regression tests and documentation updates.
- **Related prompt:** Prompt 19 preserves the accuracy-audit and evidence-closeout request. The commit patch establishes implementation scope; prompt association is by subject, not a stored commit link.
- **Reconstructed task brief — estimated effort: High:** Audit reported accuracy and security gaps against source and tests; enforce archive byte limits during streaming; trust the authoritative PR file list while disclosing snapshot differences; correct Java test-candidate and workflow scanner edge cases; add regressions; and refresh evidence from observed results.

### Current evidence refresh — Session 22

Session 22 records current-workspace verification and deployed-browser/CLI comparisons using the same immutable PR SHAs. Exact results and normalized hashes are in [`04-validation-ledger.md`](04-validation-ledger.md). Its task brief is labelled reconstructed because the accepted plan was supplied in the conversation rather than as a standalone prompt file.

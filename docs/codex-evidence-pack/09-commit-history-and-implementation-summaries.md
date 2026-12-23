# 09 — Main-branch commit history and implementation summaries

**Review date:** 23 December 2026
**Branch:** `main`
**Reviewed HEAD at the start of this reconciliation:** `d285a545d217ae33d01b16267acdb21b8c13abe9` (#26)
**Method:** Read-only review of each commit's metadata, changed paths and patch content, cross-checked against the current tree and the existing evidence-pack records.

## Evidence labels and limits

- **Commit-observed** means the hash, date, subject and changed files are directly present in Git history.
- **Patch-derived summary** means the description below is based on what the commit changes. It does not claim that the commit subject is a complete description.
- **Prompt record** means verbatim prompt text archived with the shared template.
- **Patch-derived implementation summary** describes observable changes in a commit, based on its patch and repository evidence. It is not a user prompt.
- Model attribution **OpenAI GPT-6 Luna**, Medium and High effort only.

Prompt records 1–21 use user-supplied text, with Prompts 8–21 transcribed from the supplied attachments and requested redactions applied where needed. Commit associations follow the confirmed sequential mapping.

The repository initialization commit and commits #1–#23 are all ancestors of the reviewed `main` HEAD. The current untracked `.pnpm-store/` directory is local cache data and is excluded from this history and from the evidence manifest.

## Commit-by-commit review

### Repository initialization — `ddd936e01ce884ac70012ceec2329a0a77e3afa1` (5 Dec 2026)

- **Patch-derived scope:** Established the pnpm TypeScript workspace, contracts, analysis core, reporting, GitHub client, browser and Node runtimes, CLI/Action shells, React web app, archive Worker, CI/deploy/release workflow scaffolding, package configuration, initial tests, and project documentation/instructions. The patch added 66 files and 5,387 lines.
- **Implementation significance:** Created the initial modular architecture and deployment-preparation boundary; the deployment workflows were explicitly gated/manual, while the CI workflow provided the initial verification sequence.
- **Prompt association:** [Prompt 01](./prompts/01-master-implementation-prompt.md)

### Commit #1 — `9fbb2c178310bbe616eb7e6397584fd975aa1851` (6 Dec 2026)

- **Patch-derived scope:** Added bounded Tree-sitter WASM parsing and source graph construction for unique local imports. The patch touched 48 files; its large insertion count includes parser/runtime assets. It introduced parser adapters and language grammar/runtime assets alongside shared analysis types and tests.
- **Implementation significance:** Moved the product from file-level change inventory toward syntax-aware Java and TypeScript/JavaScript declarations and evidence-bearing dependency relationships, while retaining bounded static-analysis claims.
- **Prompt association:** [Prompt 02](./prompts/02-first-remaining-scope-prompt.md)

### Commit #2 — `566e6dd80adea5d33bf237f463920e1d38c81679` (6 Dec 2026)

- **Patch-derived scope:** Refined seven graph/core files, adding 546 lines and removing 233. The patch corrected graph construction so source relationships and their evidence survive analysis/report assembly rather than disappearing between extraction and output.
- **Implementation significance:** Strengthened provenance continuity across graph edges, report evidence and impact traversal; reduced unsupported or empty graph output.
- **Prompt association:** [Prompt 03](./prompts/03-existing-repository-continuation-prompt.md)

### Commit #3 — `4a0923daea26ba90e7705d4d760c0e62f533b3b2` (6 Dec 2026)

- **Patch-derived scope:** Added a local Git runtime slice across 15 files (488 insertions, 48 deletions). It reads immutable commits and Git objects for local comparisons, adds CLI wiring, and avoids checkout-based source materialization.
- **Implementation significance:** Introduced local comparison as a Node execution path while preserving the rule that repository build/test scripts are not run. The later history extends this slice with limits, selection, cancellation and reporting behavior.
- **Prompt association:** [Prompt 04](./prompts/04-historical-next-implementation-prompt.md)

### Commit #4 — `f29fb711d331b7acace95d364f87d7d781a040f0` (6 Dec 2026)

- **Patch-derived scope:** Initialized the Codex evidence-pack structure across 21 files, adding 2,913 lines. It created project context, prompts, timeline, decision/validation/progress/provenance/limitations documents and a manifest.
- **Implementation significance:** Established an audit trail alongside implementation, including clear qualifications for reported tests and participant-provided context.
- **Prompt association:** [Prompt 05](./prompts/05-lld-v1-corrected-continuation-prompt.md)

### Commit #5 — `6435b5af05cc2025c669d767ae3cc67ed1147d08` (6 Dec 2026)

- **Patch-derived scope:** Added bounded OpenAPI breaking-change findings for optional response-property changes, with associated analysis-core tests and corresponding report/Action bundle updates. The patch modified 16 files (585 insertions, 37 deletions).
- **Implementation significance:** Began contract-aware impact reporting and established tested compatibility behavior rather than treating API documents as generic changed files.
- **Prompt association:** [Prompt 06](./prompts/06-master-implementation-prompt.md)

### Commit #6 — `00f6c86721d32f22f922176a4258522e9b69e65e` (6 Dec 2026)

- **Patch-derived scope:** Added source-backed test-impact association work across 16 files (582 insertions, 53 deletions), including analysis-core behavior/tests and related Action/report output updates.
- **Implementation significance:** Connects changed production source to candidate JUnit/Vitest tests using repository evidence and conservative associations; candidate tests are recommendations, not execution results.
- **Prompt association:** [Prompt 07](./prompts/07-continuation-complete-remaining-lld-scope.md)

### Commit #7 — `5205def707092b5dd757e70d1827212b56c2b3b1` (6 Dec 2026)

- **Patch-derived scope:** Expanded OpenAPI consumer mapping and compatibility checks across 25 files (661 insertions, 133 deletions). The patch includes source-backed consumer relations, contract comparison rules, schemas/reporting, browser UI and regression tests.
- **Implementation significance:** Links API operations to likely source consumers using explicit syntax/declaration evidence and bounded heuristics, with uncertainty retained rather than promoted to confirmed dependencies.
- **Prompt association:** [Prompt 08](./prompts/08-p0-p1-continued-implementation.md)

### Commit #8 — `9ce7b0a063ead7cce624e8be476a06d843c33c13` (6 Dec 2026)

- **Patch-derived scope:** Added bounded LCOV/JaCoCo ingestion and revision gating across 23 files (376 insertions, 44 deletions), including browser/report presentation and tests.
- **Implementation significance:** Coverage evidence is accepted only with revision-aware qualification; it is not presented as a test run performed by ChangeTrace.
- **Prompt association:** [Prompt 09](./prompts/09-analysis-foundations-continuation.md)

### Commit #9 — `448a2527fa18719dd1d3912f4629658939931f18` (6 Dec 2026)

- **Patch-derived scope:** Added the selected LLD and informational deployment plan and reconciled repository instructions/docs with the selected specification; nine files changed (2,904 insertions, 14 deletions).
- **Implementation significance:** Made the product/engineering source of truth explicit and documented the deployment boundary. This commit is primarily specification and governance material, not a claim that the described release was deployed.
- **Prompt association:** [Prompt 10](./prompts/10-lld-and-deployment-plan.md)

### Commit #10 — `9d8cc5cf4433d7a64875e805b51ba1b4162464f7` (13 Dec 2026)

- **Patch-derived scope:** A broad implementation/closeout update across 124 files (11,447 insertions, 1,256 deletions). The patch includes routed web workspaces and findings/graph/diff/evidence surfaces; cache/capability/error contracts; parser and graph caps; CLI and GitHub Action inputs, runners and tests; report schemas/goldens; config/risk/completeness behavior; workflow checks; ADRs; remediation/status/evidence docs; and rebuilt tracked Action output.
- **Implementation significance:** Consolidated the P0/P1 product into coherent browser, CLI and Action surfaces, added acceptance/security evidence, and fixed the shipped CommonJS parser initialization path with an `import.meta.url` define and regression checks. The detailed Session 17 record attributes the real-PR run and D-12 fix to this implementation period.
- **Prompt association:** [Prompt 11](./prompts/11-existing-workspace-implementation.md)

### Commit #11 — `87d2c880146ef9cb30e185b0c93b3697bbee3993` (14 Dec 2026)

- **Patch-derived scope:** Updated six files (319 insertions, 137 deletions): `DiffView.tsx`, `EvidenceDrawer.tsx`, `GraphView.tsx`, `ReportWorkspace.tsx`, `styles.css`, and `docs/changetrace-lld.md`.
- **Implementation significance:** Refined graph and report workspace behavior, evidence presentation and diff UI styling/content, while revising LLD wording to match implementation decisions. The commit subject is “Fixed UI Bugs”; the patch does not include a CI workflow change.
- **Prompt association:** [Prompt 12](./prompts/12-frontend-improvements.md)

### Commit #12 — `36c7bef8df4908be88cdcd2c8075f5443418aaa8` (14 Dec 2026)

- **Patch-derived scope:** Updated the CI workflow and expanded the evidence pack with the first full-history record through commit #11 (17 files in the patch, including CI, pack documents, JSON, prompts and a session summary).
- **Implementation detail:** `pnpm/action-setup@v4` installs pnpm 10.34.9 before `actions/setup-node@v4` resolves `cache: pnpm`; the Node 24 and pnpm cache configuration remains. A guard prints/checks Node major 24 and exact pnpm 10.34.9 before the frozen-lockfile install. The later `corepack enable` step was removed. Existing lint, typecheck, test, E2E, build and Action bundle steps were retained.
- **Evidence/validation:** Session 18 records the supplied failed run 49272482164 and its `Unable to locate executable file: pnpm` annotation, static ordering review, lack of local actionlint and absence of post-fix hosted evidence. The run preceded this patch.
- **Prompt association:** [Prompt 13](./prompts/13-ci-and-main-history-evidence.md)

### Commit #13 — `db71bed99faa1d4b32b3df96671470d219a6cf39` (14 Dec 2026)

- **Patch-derived scope:** Five files changed: root README, `apps/web/src/ui/App.tsx`, `ReportWorkspace.tsx`, UI styles and new `license.md`.
- **Implementation detail:** Added a branded ChangeTrace™ header treatment and a site-wide creator attribution footer with a DG emblem, “By Debarshi Gupta,” and a short product motto. Updated landing, about, not-found, missing-report and report-workspace brand renderings. Added custom noncommercial terms requiring prior explicit written approval for commercial use, with third-party component licenses explicitly unaffected; the README links to those terms.
- **Prompt association:** [Prompt 14](./prompts/14-ownership-licensing-branding.md)

### Commit #14 — `9e50ea6c696731537edae13b28579ee9f91ec034` (14 Dec 2026)

- **Patch-derived scope:** Changed `apps/web/src/ui/ui-surfaces.test.tsx` only.
- **Implementation detail:** Replaced assertions for aggregation of every node above 5,000 with tests that require the graph projection to keep evidence-backed impact paths under the node/edge display budget. The synthetic graph now supplies evidence records and impact paths; the tests assert selected changed-node retention and deterministic omissions. This changes test expectations and fixtures, not production graph code.
- **Prompt association:** [Prompt 15](./prompts/15-ui-test-failure.md)

### Commit #15 — `6df31036cb30a7eb83885b0afc910c5a589b4643` (14 Dec 2026)

- **Patch-derived scope:** Changed `apps/web/src/ui/App.test.tsx` and `packages/runtime-node/src/local-git.test.ts`.
- **Implementation detail:** The UI test now clears stubbed environment values after each test and explicitly stubs the archive proxy URL as empty in the relevant test, avoiding dependence on CI environment configuration. Local-Git test cases use named 10,000-file and 32 MiB limits rather than 100 files, which allows the test to analyze the checked-out repository under current fixture size. The cache test receives an explicit 30-second timeout.
- **Prompt association:** [Prompt 16](./prompts/16-test-reliability.md)

### Commit #16 — `ae0cb39b78907a3939ab84a9394adbfacc7c4081` (14 Dec 2026)

- **Patch-derived scope:** Updated `.github/workflows/ci.yml` only.
- **Implementation detail:** Pinned the runner from mutable `ubuntu-latest` to `ubuntu-24.04`, with a comment explaining that Playwright 1.53.2 cannot install system dependencies on Ubuntu 26.04. The pnpm setup ordering/version guard from #12 remains in the workflow.
- **Prompt association:** [Prompt 17](./prompts/17-ci-runner-compatibility.md)

### Commit #17 — `e14f7559185b828bc58acaf4b3eca6db0b061943` (14 Dec 2026)

- **Patch-derived scope:** Updated `apps/web/e2e/ui.spec.ts` only.
- **Implementation detail:** The diff-viewer E2E now obtains the contract-file button and removed-property locator once, checks its initial expanded state and visible content, clicks to assert collapsed/hidden state, then reopens and asserts expanded/visible state. This removes an unreliable assumption that clicking an already expanded file reveals its content and makes the intended interaction explicit.
- **Prompt association:** [Prompt 18](./prompts/18-frontend-e2e-failure.md)

### Commit #18 — `6d19e7df3ee8628eeb9e2cede74ecb4b449a71a7` (14 Dec 2026)

- **Patch-derived scope:** Updated `App.tsx` and `App.test.tsx`, and added a file at `.wrangler/tmp/bundle-H696EP/middleware-loader.entry.ts` (tracked in this commit; 134 lines).
- **Implementation detail:** Set `autoComplete="off"` on both the repository/PR URL field and PR-number field. The UI test now asserts both attributes. The same commit includes a generated-looking Wrangler temporary middleware loader path; the history shows it as a tracked addition but does not establish why it was included or whether it is required.
- **Prompt association:** [Prompt 19](./prompts/19-browser-autocomplete.md)

### Commit #19 — `c6e6d7958c752bddddce3aad60c21e0ed544806f` (14 Dec 2026)

- **Patch-derived scope:** Updated `apps/web/src/ui/styles.css` and `apps/web/e2e/ui.spec.ts`.
- **Implementation detail:** Added responsive shrink and wrapping rules for long paths, hashes, identifiers, code, evidence locations, graph nodes and buttons; enabled wrapping for report tabs and result context; constrained inline report previews; and clipped horizontal body overflow. The mobile E2E now requires body min-width 0, checks document scroll width against a 375-pixel viewport before and after opening side-by-side diff, and retains graph sizing assertions.
- **Prompt association:** [Prompt 20](./prompts/20-responsive-layout.md)

### Commit #20 — `8c39abe2370ba75df724b410f7e966d244130422` (15 Dec 2026)

- **Patch-derived scope:** Updated the Codex evidence pack only: context, timeline, decision log, validation ledger, requirement status, provenance, limitations, README index, JSON index, manifest, commit-history register, and prompt catalogue.
- **Implementation significance:** Expanded the evidence period and main-history review from commit #18 to commit #19, documenting the later CI runner and E2E fixes, autocomplete suppression and responsive wrapping. No product source implementation was changed by this commit.
- **Prompt association:** [Prompt 21](./prompts/21-latest-commit-history-update.md).

### Commit #21 — `960b8f1639a6de99d416763213460215cc74233c9` (16 Dec 2026)

- **Patch-derived scope:** Updated the README, deployment configuration, implementation records, and evidence pack. The code diff adds no product analysis behavior; it refreshes project-facing information and deployment settings.
- **Prompt association:** Prompt 22 by the confirmed sequential mapping; its source text was not included in the supplied attachments.

### Commit #22 — `963a9dda5769d884ed26c2d8b1ee21f835803042` (16 Dec 2026)

- **Patch-derived scope:** Added streamed archive byte enforcement, authoritative PR changed-file metadata and snapshot divergence diagnostics (ADR-0009), corrected Java test-candidate suffix handling, hardened workflow `uses:` scanning, and added regression tests and documentation updates.
- **Prompt association:** Prompt 23 by the confirmed sequential mapping; its source text was not included in the supplied attachments.

### Commit #23 — `27fe7e061b8bd76d86b3a873b5af1977edaf5aa9` (18 Dec 2026)

- **Patch-derived scope:** Consolidated the evidence pack against the then-current source and verification baseline, refreshed the timeline, decisions, validation, status, provenance, limitations, references, prompt catalogue and manifest, and removed superseded historical summaries and a WIP provenance note. The patch also updated implementation status and planning documents.
- **Implementation significance:** Replaced repetitive historical response summaries with a concise evidence pack; verification results are indexed in the validation ledger.
- **Prompt association:** Prompt 24 by the confirmed sequential mapping; its source text was not included in the supplied attachments.

### Commit #24 — `3c42b6498e7fc1b6ff4ab57e0517840d7f95f3d4` (19 Dec 2026)

- **Patch-derived scope:** Refreshed project/evidence documentation and replaced reconstructed prompt bodies with supplied prompt text, including updates to the audit, implementation plan, status, performance, and remediation records. No analyzer source changed.
- **Prompt association:** Prompt 25 by sequential mapping; the prompt body is not present in the archive.

### Commit #25 — `6da305d858db2501e9644b253a76f011de81a866` (20 Dec 2026)

- **Patch-derived scope:** Corrected the archived Prompt 5 text to the supplied accurate source. No product source changed.
- **Prompt association:** Prompt 26 by sequential mapping; no corresponding original conversation prompt was supplied.

### Commit #26 — `d285a545d217ae33d01b16267acdb21b8c13abe9` (22 Dec 2026)

- **Patch-derived scope:** Added the supplied OpenTelemetry JSONL export, model/effort analysis, and associated validation, provenance, timeline, and integrity-manifest updates. No analyzer source changed.
- **Validation:** Hosted CI passed for this exact commit; the run URL and checked job status are recorded in the validation ledger.
- **Prompt association:** Prompt 27 by sequential mapping; no corresponding original conversation prompt was supplied.

### Commit #27 — `d24ab3a6c474329343108784c8a10f666581983d` (23 Dec 2026)

- **Patch-derived scope:** Added a manually dispatched, least-privilege Action smoke workflow with repository/PR inputs, Action analysis, report identity/SHA validation, JSON/Markdown artifact upload, and the Action-generated job summary. No analyzer source changed.
- **Prompt association:** Current task; a prompt archive entry was not added because this is an evidence update, not a source implementation prompt.

### Commit #28 — `a7f977fc79df6dc1c834c09116cded0e3ed6e293` (23 Dec 2026)

- **Patch-derived scope:** Fixed actionlint and ShellCheck findings in the smoke workflow. Hosted CI passed for this exact commit. The same reviewed Action revision is the target of release v0.1.0.
- **Hosted distribution evidence:** Smoke run #1 on `spring-projects/spring-petclinic#2759` succeeded and uploaded the report artifact and summary. The release and same-PR browser/CLI comparison are recorded in the validation ledger; Action report parity remains pending independent payload readback.

## Prompt-to-commit mapping

The confirmed mapping is the repository initialization commit to Prompt 1, then Commit #N to Prompt N+1. The archive contains supplied prompt text through Prompt 21, corresponding to Commit #20. Commits #21–#26 therefore map sequentially to Prompts 22–27; prompt bodies not included in the supplied attachments are not inferred in this record.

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
| UI bug-fix commit | [DiffView](../../apps/web/src/ui/DiffView.tsx), [EvidenceDrawer](../../apps/web/src/ui/EvidenceDrawer.tsx), [GraphView](../../apps/web/src/ui/GraphView.tsx), [ReportWorkspace](../../apps/web/src/ui/ReportWorkspace.tsx), [styles](../../apps/web/src/ui/styles.css), [LLD](../changetrace-lld.md) | Patch is directly visible in commit #11 (`git show 87d2c88`); no separate per-commit record was found |
| CI setup correction and current history documentation | [CI workflow](../../.github/workflows/ci.yml), this history file | [lifecycle timeline](02-session-timeline.md), [validation ledger](04-validation-ledger.md) |

## Current verification record

The validation ledger documents local verification and deployed-browser/CLI comparisons. Exact outcomes and normalized hashes are in [`04-validation-ledger.md`](04-validation-ledger.md).

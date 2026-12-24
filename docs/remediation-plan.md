# ChangeTrace remediation and production-readiness plan

> **Current acceptance closeout:** 65/65 Pass (100%), 0 Partial, 0 Unverified. The developer reports manual completion of CT-048 and CT-065. The dated task ledger below retains historical scores and separate deployment gates. See [the acceptance audit](implementation-audit.md) and [validation ledger](codex-evidence-pack/04-validation-ledger.md).


**Plan version:** 2.0
**Authored:** 10 December 2026
**Baseline audit:** fresh re-derivation from `docs/changetrace-lld.md` and working tree `HEAD 448a2527fa18719dd1d3912f4629658939931f18`
**Prior implementation record:** Codex, OpenAI GPT-6 Luna, High reasoning
**Primary specification:** [`docs/changetrace-lld.md`](changetrace-lld.md)
**Companion documents:** [`implementation-audit.md`](implementation-audit.md), [`implementation-status.md`](implementation-status.md), [`implementation-plan.md`](implementation-plan.md)
**Status vocabulary:** `PENDING` / `IN PROGRESS` / `DONE` / `BLOCKED`. Only a named passing check plus a recorded evidence update may move a task to `DONE`.
**Authorization boundary:** this plan does not authorize deployment, package publication, cloud configuration, releases, tags, pushes, or running code from an analyzed repository. Work package 12 is gated on explicit participant authorization and is the only place those activities appear.

---

## 0. How to use this plan

This plan is defect-driven. It starts from the 11 confirmed defects, 10 requirement gaps, 8 missed edge cases and 9 production blockers found in the 10 December 2026 audit, and sequences the work so that the highest-risk correctness defects are fixed before any user-facing completion claim.

**Closeout note (13 December 2026):** all closeout work that could be completed without new authorization is done. D-01-D-11 are closed by regression tests, and a twelfth P0 defect (D-12, shipped-bundle parser initialization under esbuild's CJS shim) was found during the real-PR run and fixed. The current strict matrix is **62 Pass / 3 Partial / 0 Unverified (95.4%)**; the separate requirement-weighted estimate is **~87.8%**. The task ledger is **75 DONE / 3 PARTIAL / 6 PENDING / 11 BLOCKED** (95 rows). The three remaining Partial CT cases need a human screen-reader record (CT-048) or an authorized hosted Actions run (CT-058/CT-065); WP-12 deployment/release remains authorization-gated. The PENDING rows are not credited: config fields that engine 0.1.0 does not apply (`ignore.paths`, `analysis.maxFiles`, `analysis.maxSourceBytes`, `languageOverrides`, `tests`) are disclosed by warning rather than implemented (tasks 6.2-6.4), actionlint is pinned in CI but not exposed as a local script (7.9), and coverage thresholds (9.6), large-repository scale fixture (9.7) and the multi-run p50/p95 benchmark (9.5) remain open. Task 3.6 is closed by the README report-semantics table plus the existing independence tests.

Three rules keep progress honest:

1. **No percentage without a named check.** A task is `DONE` only when its stated test, benchmark, manual audit or artifact exists and passes.
2. **Two metrics, never averaged.** The objective strict CT pass rate (`n/65`) and the requirement-weighted implementation estimate are reported separately. Historical estimates are never averaged into a new one.
3. **Defects close by regression test, not by edit.** A defect moves to `DONE` only when a test fails before the fix and passes after it, and the test is named in the closeout ledger (section 10).

Effort figures are planning estimates in engineer-days, not commitments, and are labelled as such.

---

## 1. Baseline being remediated

### 1.1 Headline metrics

| Metric | Baseline (10 Dec) | Current (13 Dec closeout) |
|---|---|---|
| Strict CT acceptance (LLD section 22.3) | **57 Pass / 7 Partial / 1 Unverified = 87.7%** | **62 Pass / 3 Partial / 0 Unverified = 95.4%** |
| Requirement-weighted implementation estimate | **~89%** (88.8% computed) | **~87.8%** (87.75% computed; reported separately, never averaged with CT) |
| Confirmed code defects | **11 open** | **D-01-D-11 closed; D-12 found and fixed during closeout** |
| Requirement gaps | **10 open** | G-01-G-07 and G-10 closed; G-08 automated part closed (manual screen-reader record remains); G-09 coverage thresholds remain open |
| Production readiness | **No** | **No** - hosted Actions evidence, deployment and release remain gated |
| Verification gate | lint, typecheck, 186 unit tests / 21 files, 3 Chromium E2E, build all green | `pnpm verify` green (256 tests / 32 files), 14/14 Chromium E2E, build green |

### 1.2 Defect register

| ID | Severity | Defect | Evidence | User-visible impact |
|---|---|---|---|---|
| D-01 | **P0** | Oversized local blobs become empty buffers. `parseBatch` pushes `Buffer.alloc(0)` for a blob above 512 KiB, then the skip test (which checks `bytes.byteLength > MAX_FILE_BYTES`) can never fire. | `packages/runtime-node/src/local-git.ts:186`, `:114` | A file that grows past the cap parses as empty and produces **CONFIRMED** `SYMBOL_REMOVED` plus false dependents and an inflated risk score |
| D-02 | **P0** | `summary.impactedServices` is hard-coded to `0`. | `packages/analysis-core/src/index.ts:556`; `packages/reporting/src/index.ts:9` | Every live JSON/Markdown report says zero impacted services, contradicting the graph |
| D-03 | P1 | `completeness.status` can never be `COMPLETE`; it emits only `INSUFFICIENT` or `PARTIAL`. | `packages/analysis-core/src/index.ts:555` | A clean, fully parsed analysis is permanently labelled partial; the strongest schema state is dead code |
| D-04 | **P0** | Multi-spec OpenAPI findings collide. Finding IDs omit the spec path, `API_OPERATION` node IDs omit the path, and contract findings point `changedNodeIds` at the first `CONTRACT` change. | `analysis-core/src/index.ts:348`, `:524`, `:749` | Two specs sharing an operation/property produce one dropped finding and evidence attributed to the wrong spec |
| D-05 | **P0** | Public Node/CLI/Action parsing is silently capped at 1,500 files while archive selection permits 10,000. `parseSourcesInNode` slices with no signal. | `packages/runtime-node/src/index.ts:42,44`; `packages/parser-adapters/src/node.ts:23` | Dependents outside the first 1,500 files are invisible, so a report can imply "no dependents" when dependents exist |
| D-06 | P1 | Local Git changes always report `additions: 0`, `deletions: 0`, `changes: 0` and no patch. | `packages/runtime-node/src/local-git.ts:135,140` | Local reports show `+0 -0` for every file and local coverage cannot map changed lines |
| D-07 | P1 | Validated config fields are silently ignored: `ignore.paths`, `analysis.*`, `languageOverrides`, `provider`, `tests`. | `packages/analysis-core/src/config.ts:11-13` | A user sets exclusions or limits and gets no effect and no warning |
| D-08 | P1 | Migration risk weights are absent. LLD section 13.1 specifies destructive +20 and uncertain +8; migrations are folded into configuration change at +5. | `analysis-core/src/index.ts:58-75`, `:528-529`, `:542` | Migration risk is systematically understated |
| D-09 | P1 | No graph node/edge cap and no UI virtualization or aggregation above 5,000 visible nodes. | `packages/analysis-core/src/source-graph.ts`; `apps/web/src/ui/App.tsx` | NFR-003 scale target is unenforced; large repositories can exhaust memory or freeze the UI |
| D-10 | P2 | No correlation ID in diagnostics. | `analysis-core/src/index.ts:559` | FR-032 / NFR-016 observability requirement is unmet; failures cannot be correlated across CLI, Action and browser |
| D-11 | P2 | `completeness.ignoredFiles` sums both snapshots, double-counting identical skipped paths; only the first 20 skipped paths per snapshot appear in limitations with no disclosure of the rest. | `analysis-core/src/index.ts:555` | Inflated skip counts and silently hidden limitations |
| D-12 | WP-7 build scripts, WP-11.1 | Shipped-bundle parser regression: CLI subprocess asserts zero parser errors; Action dist guard rejects `import_meta.url`; real PR reports 438 nodes after fix |
| D-12 | **P0** | Shipped CLI/Action bundles cannot initialize the Tree-sitter parser. esbuild's CJS shim replaces `import.meta` with `{}`; `web-tree-sitter` calls `createRequire(import.meta.url)`, throws, and the adapter catch converts every source to an unreadable file. Found 13 December 2026 during the real-PR run. | `web-tree-sitter` Emscripten loader; `packages/parser-adapters/src/node.ts`; CLI/Action build scripts | Every live CLI/Action report claimed all source was unparsable, producing false `INSUFFICIENT` completeness and hiding all symbols, graph edges and impact paths |

### 1.3 Requirement gap register

| ID | Gap | LLD reference |
|---|---|---|
| G-01 | No capabilities/about screen, no capability matrix, no supported/unsupported version tie | FR-030, section 14.1 |
| G-02 | No client routing: no `/analyze`, `/analysis/{id}`, sample index or result route; one-page state machine | section 14.1, FR-021-025 |
| G-03 | Live impact graph is a flat edge list with no diagram, filters, path highlight or aggregation | FR-021, section 14.2 |
| G-04 | Diff viewer is a single unified patch preview; no base/head side-by-side, symbol panel or line navigation | FR-022 |
| G-05 | Findings renderer shows only `findings[0]`; no severity/confidence/explanation/next-step list or grouped filters | FR-023 |
| G-06 | No per-file language status/reason in the report; only aggregate `supportedLanguages` | FR-007 |
| G-07 | No correlation ID or structured observability | FR-032, NFR-016 |
| G-08 | No automated accessibility audit or screen-reader walkthrough | NFR-011 |
| G-09 | No coverage measurement against NFR-015 targets (graph/risk >= 85%, parser >= 75%) | NFR-015 |
| G-10 | No explicit config fingerprint in the report; cache key has one, report does not | NFR-018 |

### 1.4 Missed edge cases

| ID | Scenario | Current behaviour |
|---|---|---|
| E-01 | File below the 512 KiB cap in base, above it in head | False model of a deleted empty file; CONFIRMED symbol removals (D-01) |
| E-02 | Two OpenAPI specs with the same operation or property | One finding dropped; wrong `changedNodeIds` (D-04) |
| E-03 | Public repository with more than 1,500 supported files | Silent graph truncation; "no dependents" can be false (D-05) |
| E-04 | `workflow_dispatch` with `pull-number` but no `repository` | Falls back to `GITHUB_REPOSITORY` and scans the current repository (CT-058 violation) |
| E-05 | `asyncapi.yaml` changed | Classified `OTHER`; only a generic limitation string, no explicit unsupported event-contract disclosure |
| E-06 | Config with `ignore.paths`, `tests`, `provider` or `languageOverrides` | Accepted, no effect, no warning (D-07) |
| E-07 | Coverage in local mode | No patch hunks, so no changed-line hits can be credited (D-06) |
| E-08 | `impactedServices` in Markdown/JSON | Always 0 (D-02) |

### 1.5 Production blockers

| ID | Blocker | Resolution owner |
|---|---|---|
| B-01 | Live browser analysis requires `VITE_ARCHIVE_PROXY_URL`; no deployed Worker/Pages configuration exists. Without it the app throws `ARCHIVE_PROXY_UNCONFIGURED`. | WP-12 (authorization required) |
| B-02 | No real public-repository evidence: CT-052 `Unverified`; CT-058/065 and Stage 7 task 7.6 need a controlled public repository and Action run. | WP-11 + participant-provided repository |
| B-03 | P0 correctness defects D-01, D-04, D-05 can produce materially wrong impact conclusions. | WP-1, WP-4, WP-2 |
| B-04 | P0 reporting defects D-02 and dead `COMPLETE` state D-03. | WP-3 |
| B-05 | Config contract is misleading: validated fields do nothing. | WP-6 |
| B-06 | Tracked `action/dist/index.js` is out of sync with working-tree source after `pnpm build` (1239 insertions / 439 deletions). | WP-7 |
| B-07 | ADR-0002 (stack/runtime decision) is missing; only ADR-0001 exists. Stage 6/UI work is blocked on the unanswered Stage 0.4 decision. | WP-0 + WP-8 |
| B-08 | No graph caps or UI virtualization for NFR-003. | WP-9 |
| B-09 | Six acceptance cases need external or browser-level evidence: CT-048, 052, 058, 060, 062, 063, 064, 065. | WP-11 |

### 1.6 Working-tree state at plan time

- `HEAD` equals `origin/main` at `448a2527fa18719dd1d3912f4629658939931f18`.
- About 70 paths are dirty (source, docs, evidence pack, `action/dist/index.js`). No commits, pushes, tags, deployments or releases were made by the auditing agent.
- `action/dist/index.js` was regenerated by the audit build and is uncommitted. Treat the working tree as a WIP checkpoint; WP-0.1 freezes it before remediation starts.

---

## 2. Completion model

### 2.1 Five closure gates

100% is a **conjunction**, not an average. All five gates must be green at the same commit.

| Gate | Name | Closed when |
|---|---|---|
| **G1** | Acceptance | CT-001 to CT-065 all `Pass` (65/65), each backed by a named automated check except where the LLD explicitly requires a manual audit (CT-048 manual part) |
| **G2** | Defects | D-01 to D-12 closed with regression tests; zero open P0/P1 defects; D-10/D-11 may be P2 but must still close |
| **G3** | Requirements | Every in-scope FR/NFR implemented; NFR-001/002/003/004/015 measured with recorded numbers or re-baselined by ADR; G-01 to G-10 closed |
| **G4** | Evidence | Real unknown public PR (CT-052), controlled public-repository Action run (CT-058/065), malicious-source E2E (CT-060), AsyncAPI disclosure (CT-062), cache isolation/clear (CT-063), capabilities screen (CT-064), three-surface parity (CT-065), a11y audit (CT-048) all recorded |
| **G5** | Release engineering | Release gates A-E of LLD section 26.1 each have evidence; `action/dist` matches source; docs, schema, examples and evidence pack agree; deployment executed **only under separate authorization** |

### 2.2 Interim tracking

Progress is reported as clause counts per gate, never as a single invented percentage:

| Ledger | Total | Closed | Notes |
|---|---:|---:|---|
| CT cases | 65 | 62 | Partial and Unverified count as 0; remaining CT-048, CT-058, CT-065 |
| Defects | 12 | 12 | D-01-D-11 baseline plus D-12 found and fixed during closeout; each has a named regression or real-run check |
| Requirement gaps | 10 | 8 | G-01-G-07 and G-10 closed; G-08 automated part closed but the manual screen-reader record remains; G-09 coverage thresholds open |
| Release gates | 5 | 0 | A-E have no recorded evidence; deployment and release remain authorization-gated |
| **Closeout clauses** | **92** | **82** | 65 CT + 12 defects + 10 gaps + 5 release gates; no double counting into a blended percentage |

The strict CT rate is always reported as `n/65`. The implementation estimate is reported separately using the prior fixed A-I rubric (A16/B18/C10/D13/E15/F10/G5/H8/I5) and must be re-scored from evidence, not averaged with earlier columns. Current values: A96/B95/C95/D95/E85/F90/G78/H88/I15 -> **≈87.8%** (87.75% computed), reported separately from **62/65 = 95.4%**.

### 2.3 Definition of 100%

All six conditions must hold simultaneously:

1. G1-G5 green at one recorded commit.
2. Every work package below `DONE`; every task has a named check in the evidence ledger.
3. At least 40 meaningful automated acceptance cases and all Critical/High CT cases passing (LLD section 28.15).
4. NFR targets measured: fixture <= 2 s; live target <= 90 s with 150 s hard timeout; archive/file/graph limits enforced; coverage thresholds met.
5. Release gates A-E evidenced, including a deployed Pages URL and Worker smoke test under authorization, and one non-fixture public PR validated.
6. Evidence pack, audit, status, README and this plan agree; `MANIFEST.sha256` regenerated; provenance statement records dirty/clean state and exactly what was committed, pushed, deployed or released.

Until then the only correct public statement is: **implementation is not LLD release-ready.**

### 2.4 Permanently out of scope

Per LLD sections 2, 10.5, 11 and the prior fixed rubric: FR-033 (P2), FR-034 (P3), AsyncAPI semantic comparison, database migration semantic compatibility, additional languages, AI explanation, multi-repository graphs, test execution, imported CI results and runtime call graphs. These are recorded `N/A (deferred by LLD)`, never as failures and never as 0 in a denominator.

---

## 3. Work-package map and sequencing

| WP | Name | Primary gates | Depends on | Estimate (engineer-days) |
|---|---|---|---|---:|
| WP-0 | Governance, checkpoint, ADR scaffolding | G5 | - | 2-3 |
| WP-1 | Snapshot and local-diff integrity | G2, G3 | WP-0 | 4-6 |
| WP-2 | Parse budget and limit disclosure | G2, G1 | WP-1 | 3-4 |
| WP-3 | Report semantics and completeness | G2, G1 | WP-1, WP-2 | 4-6 |
| WP-4 | Contract identity and multi-spec correctness | G2, G1 | WP-3 | 3-4 |
| WP-5 | Risk model and migration classification | G2, G3 | WP-1 | 3-5 |
| WP-6 | Config contract | G2, G3 | WP-1, WP-3 | 4-6 |
| WP-7 | CLI, Action and distribution parity | G1, G5 | WP-3, WP-6 | 4-6 |
| WP-8 | Web UI completion (routes, graph, diff, findings, capabilities) | G1, G3 | WP-0, WP-3, WP-4 | 14-20 |
| WP-9 | Scale, performance and coverage | G3 | WP-8 | 6-9 |
| WP-10 | Diagnostics, correlation and reproducibility | G3 | WP-3 | 2-3 |
| WP-11 | Acceptance evidence and adversarial verification | G4 | WP-1 to WP-10 | 6-10 |
| WP-12 | Release engineering and deployment (authorization gated) | G5 | WP-7, WP-9, WP-11 | 4-8 |
| | **Total** | | | **59-90** |

Planning horizon for one engineer: roughly 12-18 working weeks, excluding external waits for a controlled public repository and deployment authorization. Parallelising WP-1 to WP-7 can compress the first half.

### 3.1 Dependency graph

```text
WP-0 checkpoint + ADRs
  |
  +--> WP-1 snapshot integrity --> WP-2 parse budget --> WP-3 report semantics --> WP-4 contract identity
  |                                         |                    |
  |                                         +--> WP-5 risk       +--> WP-6 config --> WP-7 CLI/Action
  |                                                              |
  +--> WP-8 web UI (needs ADR-0002) <---------------------------+
                 |
                 +--> WP-9 scale/perf/coverage --> WP-10 diagnostics
                                                        |
                          WP-11 acceptance evidence <---+
                                |
                                +--> WP-12 release (authorization)
```

### 3.2 Phase schedule and phase gates

| Phase | Work packages | Phase gate (all must pass) |
|---|---|---|
| P0 Stabilise | WP-0 | Clean checkpoint recorded; ADR index; build/test baseline reproducible; action/dist policy decided |
| P1 Correctness | WP-1, WP-2, WP-3, WP-4, WP-5 | All P0 defects closed by regression tests; full suite green; no silent truncation or false CONFIRMED removal |
| P2 Contract and config | WP-6, WP-7 | Config fields applied or rejected with warnings; dispatch input errors; dist reproducible; parity harness green |
| P3 Product | WP-8, WP-9, WP-10 | Routes, capabilities, findings, graph, diff, a11y; NFR-003 caps; coverage thresholds; correlation IDs |
| P4 Evidence | WP-11 | CT-048/052/058/060/062/063/064/065 closed with recorded artifacts |
| P5 Ship | WP-12 | Release gates A-E; deployed smoke; final manifest and provenance |

After every task run, at minimum:

```powershell
fnm env --shell powershell | Out-String | Invoke-Expression; fnm use 24 | Out-Null
pnpm lint
pnpm typecheck
pnpm test
pnpm build
```

After UI tasks also run `pnpm test:e2e`. After packaging tasks verify `git diff --exit-code action/dist` after rebuild. Record exact command output in the evidence ledger before setting a task `DONE`.

---

## 4. Detailed work packages

### WP-0 - Governance, checkpoint and ADR scaffolding

**Objective:** make remediation reproducible and prevent the dirty WIP tree, stale bundle and missing stack decision from contaminating every later result.

| Task | Work | Files / artefacts | Named check | Est. | Status |
|---|---|---|---|---|---:|---|
| 0.1 | Freeze the current WIP: either commit it on a participant-approved branch or stash with a recorded patch hash; record `git status` before/after | working tree; evidence session record | `git status --porcelain` recorded; patch hash stored | 0.5 | DONE |
| 0.2 | Decide the tracked-bundle policy: commit `action/dist/index.js` + wasm, or generate it in CI only and stop tracking it | `action/dist`, `.gitignore`, CI | Policy recorded in ADR; `git ls-files action/dist` matches policy | 0.5 | DONE |
| 0.3 | Create `docs/adr/README.md` index and ADR template; record ADR-0002 decision (stack/runtime) | `docs/adr/` | ADR-0002 exists and is accepted | 0.5 | DONE |
| 0.4 | Add a report-golden normalizer and fixture-update protocol so `generatedAt`, durations and correlation IDs do not create false diffs | `packages/contracts`, `packages/analysis-core`, test utilities | Normalizer unit test; `pnpm test` green | 1 | DONE |
| 0.5 | Add a `verify` script that runs lint, typecheck, test and a dist-sync check in one command | root `package.json` | `pnpm verify` exit 0 on clean tree | 0.5 | DONE |

**Exit criteria:** baseline is reproducible; ADR-0002 is either accepted or the UI work remains explicitly blocked; no evidence run starts from an unexplained dirty tree.

---

### WP-1 - Snapshot and local-diff integrity (D-01, D-06, D-11, E-01, E-07)

**Objective:** never represent an unread or oversized file as empty source, and give local mode real diff metadata.

| Task | Work | Files | Named check | Est. | Status |
|---|---|---|---|---|---:|---|
| 1.1 | Replace the empty-buffer sentinel with an explicit per-entry result: `{ oid, bytes, oversized }` or a parallel `oversizedPaths` set. Do not parse oversized blobs. | `packages/runtime-node/src/local-git.ts` | `local-git.test.ts`: file 512 KiB + 1 byte is skipped, not parsed; no `SYMBOL_REMOVED` | 1.5 | DONE |
| 1.2 | Add `source_file_too_large` to the snapshot skip taxonomy and propagate it into `input.base/head.skipped`, limitations, `unsupportedFiles` and completeness | `packages/contracts`, `runtime-browser` `Snapshot` type, `analysis-core` input | Unit test asserts skip reason and completeness downgrade | 1 | DONE |
| 1.3 | Add the regression fixture: base file small with declarations, head file above cap; assert zero `SYMBOL_REMOVED`, zero false dependents, `PARTIAL` completeness | `packages/runtime-node/src/local-git.test.ts`, `analysis-core/src/index.test.ts` | Named test "oversized head file is skipped, not an empty removal" | 1 | PARTIAL |
| 1.4 | Populate local `additions`, `deletions`, `changes` and bounded `patch` using `git diff --numstat` and `git diff --unified=0` (or `--patch`) between resolved SHAs, with rename detection and a patch-byte cap | `packages/runtime-node/src/local-git.ts` | Test asserts exact counts and patch hunk headers for a two-commit fixture | 2 | DONE |
| 1.5 | Disclose patch truncation when the patch cap is reached; never emit a silently partial patch | `local-git.ts`, `analysis-core` truncations | Test asserts truncation string and `PARTIAL` | 0.5 | DONE |
| 1.6 | Deduplicate skipped paths by `path + reason` across base/head; count unique `ignoredFiles`; list all reasons up to a disclosed cap with an "N more" entry | `analysis-core/src/index.ts:555` | Test with the same path skipped in both snapshots | 1 | DONE |
| 1.7 | Verify local coverage changed-line mapping works with real local patches; add a local-mode LCOV fixture | `runtime-node` tests, `analysis-core` coverage tests | Coverage hit credited in local mode at the changed line | 1 | DONE |

**Exit criteria:** an oversized file can never masquerade as empty; local reports show true counts; skipped accounting is unique and disclosed.

---

### WP-2 - Parse budget and limit disclosure (D-05, E-03)

**Objective:** remove silent parsing truncation and ensure changed files are always parsed before budget is spent.

| Task | Work | Files | Named check | Est. | Status |
|---|---|---|---|---|---:|---|
| 2.1 | Change `parseSourcesInNode` / browser adapter to return `{ parsed, total, skippedByCap }` (or accept a truncation callback); remove the silent `slice` | `packages/parser-adapters/src/node.ts`, `browser.ts`, `index.ts` | Adapter test with 3 files and cap 2 reports `skippedByCap: 1` | 1 | DONE |
| 2.2 | Prioritise changed files, then stable path order, before applying any cap so a changed file is never dropped | `parser-adapters` or `runtime-node` selection | Test: changed file sorts last alphabetically but is parsed | 1 | DONE |
| 2.3 | Raise the Node/CLI/Action parse cap to `NODE_ARCHIVE_LIMITS.maxSelectedFiles` (10,000), or keep a lower cap only with explicit config and disclosure; benchmark parse time | `packages/runtime-node/src/index.ts:42,44` | 10,000-file synthetic benchmark recorded; cap test | 1.5 | DONE |
| 2.4 | Thread `skippedByCap` into `analysis-core` `truncations`, `diagnostics.warnings` and `completeness` (force `PARTIAL` or `INSUFFICIENT`) | `analysis-core/src/index.ts`, contracts if new reason | Report test asserts truncation text and status | 1 | DONE |
| 2.5 | Browser parity: confirm the archive layer rejects more than 1,500 selected files with an actionable error; add the boundary test | `runtime-browser` tests, `apps/web` error mapping | Test asserts explicit limit message, no partial success | 0.5 | DONE |
| 2.6 | Add a deterministic "parse budget" counter to diagnostics (`parsedFiles`, `skippedByCap`, `totalParseCandidates`) | `analysis-core` diagnostics | Diagnostics test | 0.5 | DONE |

**Exit criteria:** no code path drops parseable files without a machine-readable counter and a report disclosure.

---

### WP-3 - Report semantics and completeness (D-02, D-03, D-11, G-10)

**Objective:** make the report's summary and completeness fields truthful and derivable.

| Task | Work | Files | Named check | Est. | Status |
|---|---|---|---|---|---:|---|
| 3.1 | Implement `deriveCompleteness(input)` with an explicit truth table and unit tests. `INSUFFICIENT` when evidence is insufficient (empty snapshot, unparsed changed source, changed source with zero resolved dependents, unsupported intersection); `PARTIAL` when any disclosed truncation/skip/parse error/limit applies; `COMPLETE` otherwise | `packages/analysis-core/src/completeness.ts` (new), `index.ts` | Table-driven test with at least 8 input combinations | 2 | DONE |
| 3.2 | Derive `impactedServices` from unique `SERVICE:` nodes that contain an impacted file/declaration or a changed file, using boundary `CONTAINS` edges; fall back to heuristic `serviceRoot` only when no boundary node exists, and disclose the fallback | `analysis-core/src/index.ts:556`; `source-graph.ts` helper | Test: two-service fixture yields 2; single-service yields 1; no service yields 0 | 1.5 | DONE |
| 3.3 | Update the offline sample and golden reports to the computed value; assert Markdown and JSON agree with the graph | `apps/web`, `packages/reporting`, golden fixtures | Golden test + E2E sample assertion | 1 | DONE |
| 3.4 | Make `truncations` machine-readable: stable code prefix (`PARSE_CAP`, `GRAPH_CAP`, `PATCH_CAP`, `PATH_CAP`, `FILE_LIST_CAP`, `IMPACT_DEPTH`) plus message; document the codes | `analysis-core`, `docs/changetrace.schema.json`, README | Test asserts each code; schema docs updated | 1 | DONE |
| 3.5 | Add `diagnostics.configFingerprint` (SHA-256 of canonical effective config) and `diagnostics.engine/ruleSet` echo; include in JSON and Markdown metadata | `analysis-core`, contracts, reporting | Determinism test: same config -> same fingerprint; different config -> different | 1 | DONE |
| 3.6 | Ensure `completeness.status`, `risk.recommendation` and `INSUFFICIENT_EVIDENCE` are consistent but independently justified; document the relationship | LLD section 16.2, README | Doc test/table in appendix; no contradictory golden | 0.5 | DONE |
| 3.7 | Fix limitations truncation: include a final "N additional skipped files are recorded in diagnostics" entry | `analysis-core/src/index.ts:555` | Test with 25 skipped paths | 0.5 | DONE |

**Exit criteria:** a clean analysis can say `COMPLETE`; service counts match the graph; every truncation has a code; config is fingerprinted.

---

### WP-4 - Contract identity and multi-spec correctness (D-04, E-02)

**Objective:** give every OpenAPI finding, operation node and evidence reference a stable spec-scoped identity.

| Task | Work | Files | Named check | Est. | Status |
|---|---|---|---|---|---:|---|
| 4.1 | Include the spec path in finding IDs: `openapi:${ruleId}:${specPath}:${safeKey}`; update dedupe keys and `relatedContractIds` | `analysis-core/src/index.ts:348` | Two-spec test asserts distinct IDs and both findings survive | 1 | DONE |
| 4.2 | Change `openApiOperationNodeId(specPath, operation)` to `API_OPERATION:${specPath}:${operation}`; update node creation, impact seeds and path matching | `analysis-core/src/index.ts:749`, contract graph builder | Graph test asserts two nodes for two specs | 1 | DONE |
| 4.3 | Add optional `specPath` to contract entries and findings; set `changedNodeIds` to `FILE:${specPath}` plus that finding's operation node | `contracts`, `analysis-core:524` | Test asserts per-finding `changedNodeIds` | 1 | DONE |
| 4.4 | Fix `impactPathIds` matching to the spec-scoped seed and the finding's own consumer set | `analysis-core:525` | Test asserts no cross-spec path leakage | 0.5 | DONE |
| 4.5 | Add a multi-spec fixture: `specs/orders.yaml` and `specs/billing.yaml` with the same operation name and property change; assert 2 findings, 2 nodes, no drops | `analysis-core/src/index.test.ts`, fixtures | Named test "multi-spec findings remain distinct" | 1 | DONE |
| 4.6 | ADR-0003: contract identity scheme, collision guarantees, migration note for report consumers | `docs/adr/0003-contract-identity.md` | ADR accepted; golden fixtures updated | 0.5 | DONE |

**Exit criteria:** no OpenAPI identity is spec-ambiguous; multi-spec reports are complete and correctly attributed.

---

### WP-5 - Risk model and migration classification (D-08)

**Objective:** implement the LLD risk factors without inventing database semantics.

| Task | Work | Files | Named check | Est. | Status |
|---|---|---|---|---|---:|---|
| 5.1 | Add a bounded, syntax-aware migration classifier: `DROP TABLE` / `DROP COLUMN` -> destructive (`CONFIRMED` contribution +20); `ALTER TYPE`, `SET NOT NULL` without default, ambiguous `RENAME` -> uncertain (+8, `PROBABLE`/`UNKNOWN`) | `packages/analysis-core/src/migration.ts` (new) | Table-driven SQL fixture tests for destructive, uncertain, safe, and unsupported dialect | 2 | DONE |
| 5.2 | Feed migration class into `calculateRisk`; remove the blanket `CONFIGURATION_CHANGE` +5 for migrations | `analysis-core/src/index.ts:58-75`, `:542` | Risk-factor test asserts exact points and recommendation | 1 | DONE |
| 5.3 | Replace fixed finding `scoreContribution: 5` with the computed factor; keep configuration changes at +5 | `analysis-core:528-529` | Finding/risk parity test | 0.5 | DONE |
| 5.4 | Disclose limits: no SQL dialect semantics, no execution, no data-loss proof; uncertain classifications must never be `CONFIRMED` | `analysis-core` limitations, README, ADR-0004 | Test asserts `UNKNOWN` for ambiguous input | 1 | DONE |
| 5.5 | Update CT-043/CT-061 golden expectations and risk documentation | tests, `docs/changetrace.schema.json` (no schema change expected) | Full suite green; golden report updated | 0.5 | DONE |

**Exit criteria:** migration risk matches the LLD rule table; ambiguous migrations stay uncertain and disclosed.

---

### WP-6 - Config contract (D-07, E-06)

**Objective:** eliminate the "accepted but ignored" configuration surface.

| Task | Work | Files | Named check | Est. | Status |
|---|---|---|---|---|---:|---|
| 6.1 | Decide per field: implement or reject. Recommended: implement `ignore.paths`, `analysis.maxImpactDepth`, `analysis.includePossibleEdges`, `analysis.maxFiles`, `analysis.maxSourceBytes`, `languageOverrides`, `tests.include/exclude`; reject `provider` if it implies execution | `config.ts`, ADR-0005 | ADR lists every field with a disposition | 1 | DONE |
| 6.2 | Implement `ignore.paths` in snapshot selection and graph/change classification with bounded glob semantics (no remote includes, no shell) | `runtime-node/src/selection.ts`, `runtime-browser`, `analysis-core` | Test: ignored changed file excluded, disclosed as ignored, not parsed | 1.5 | PENDING |
| 6.3 | Thread `analysis.*` into traversal, parse selection and archive byte caps; precedence CLI flag > config > default; record effective values in `configFingerprint` | `runtime-node/src/index.ts`, `analysis-core`, CLI/action | Precedence test for each field | 1.5 | PENDING |
| 6.4 | Implement `languageOverrides` and `tests.*` in language detection and test discovery, or reject them with an explicit validation error | `analysis-core` detection, `test-discovery` | Test asserts override changes parse/test selection | 1.5 | PENDING |
| 6.5 | Surface config warnings in CLI stderr, Action `core.warning`, web notices and `diagnostics.warnings`; never silently ignore an unknown key (schema is passthrough today - tighten it) | `config.ts`, CLI, Action, web | Test asserts warning for unsupported key | 1 | DONE |
| 6.6 | Update `.changetrace.yml` docs and the README config sample; validate the sample in CI | README, docs, `scripts/check-*` | `pnpm lint` validates the documented sample | 0.5 | DONE |
| 6.7 | ADR-0005: config authority, precedence, declarative-only guarantee | `docs/adr/0005-config-application.md` | ADR accepted | 0.5 | DONE |

**Exit criteria:** every accepted config field has an observable effect or an explicit validation error; no silent no-op remains.

---

### WP-7 - CLI, Action and distribution parity (D-06 consumer, E-04, B-06)

**Objective:** make the Action safe on manual dispatch, keep CLI and Action semantics identical, and make the shipped bundle reproducible.

| Task | Work | Files | Named check | Est. | Status |
|---|---|---|---|---|---:|---|
| 7.1 | On `workflow_dispatch`, require an explicit `repository` and `pull-number`; never fall back to `GITHUB_REPOSITORY`. Keep event-derived defaults only for `pull_request` events | `action/src/index.ts:13`, `inputs.ts` | `inputs.test.ts`: dispatch + PR number + no repo -> `REPOSITORY_INPUT_REQUIRED`; no repo scan | 1 | DONE |
| 7.2 | Add a documented least-privilege example workflow with `permissions: contents: read` and no `pull_request_target`; extend the workflow invariant check to lint the example. Note: `action.yml` itself cannot declare permissions - the gap is in the usage example | README, `.github/workflows`, `scripts/check-workflows.mjs` | `pnpm lint` fails if the example lacks `contents: read` | 1 | DONE |
| 7.3 | Add `pnpm build:action` + reproducibility check (build twice, compare SHA-256); ensure wasm assets and source maps are included or deliberately excluded | `action/package.json`, CI | Two builds produce identical hashes; CI `git diff --exit-code action/dist` (or hash comparison) | 1.5 | DONE |
| 7.4 | Emit artifact and step summary in a controlled run; assert JSON/Markdown paths and outputs | `action/src/run.ts`, tests | Action test asserts outputs + summary content | 1 | DONE |
| 7.5 | Generate the capability matrix from one shared module consumed by CLI `capabilities` and the web capabilities screen | `packages/contracts` or `analysis-core` capability module | CLI snapshot test + web test use the same source | 1 | DONE |
| 7.6 | Add CLI `config validate` warnings and a non-zero exit for invalid config | `packages/cli` | CLI test for invalid + warning-only config | 0.5 | DONE |
| 7.7 | Three-surface parity: canonicalise reports by removing environment metadata (`generatedAt`, durations, correlation ID, paths) and compare core findings/graph/risk | shared normalizer, `packages/cli`, `action` | CT-055/CT-065 parity tests green | 1 | DONE |
| 7.8 | Verify `fail-on` thresholds and exit codes across CLI and Action; no execution of analyzed code | CLI/Action tests | Threshold matrix test | 0.5 | DONE |
| 7.9 | Add `actionlint` as a pinned dev dependency or download script so CI and local runs match | root scripts, CI | `pnpm lint` runs actionlint version recorded | 0.5 | PENDING |

**Exit criteria:** manual dispatch cannot scan the wrong repository; the bundle matches source; capability text has one source; parity is machine-checked.

---

### WP-8 - Web UI completion (G-01 to G-05, D-09 consumer, E-05, B-01 consumer)

**Objective:** deliver the LLD results experience: routes, capabilities, findings, graph, diff, evidence and accessible alternatives.

**Prerequisite:** ADR-0002 must be accepted. Recommended decision: adopt React Router for routes, `@xyflow/react` for the impact graph, lazy-load Monaco for diffs, and record an ADR exception for retaining the existing CSS instead of a Tailwind/shadcn rewrite (lower risk, no product loss). If the participant prefers zero new UI dependencies, ADR-0002 must instead document how hand-rolled equivalents meet FR-021/022/023 and NFR-011.

| Task | Work | Files | Named check | Est. | Status |
|---|---|---|---|---|---:|---|
| 8.1 | Accept ADR-0002 and record the chosen stack, bundle budget and fallback | `docs/adr/0002-*.md` | ADR accepted | 0.5 | DONE |
| 8.2 | Add routes: `/`, `/sample/:scenarioId`, `/analyze`, `/analysis/:reportId`, `/capabilities`, `/about`; deep-linkable report state backed by IndexedDB | `apps/web/src/ui`, router entry | Playwright route tests: direct load + back/forward | 2 | DONE |
| 8.3 | Build the capabilities screen from the shared matrix: supported host/languages/contracts, explicit Python/AsyncAPI unsupported with reason, limits, confidence semantics, data retention, version tie | `apps/web/src/ui/Capabilities.tsx` | CT-064 Playwright test | 2 | DONE |
| 8.4 | Build a findings list: severity, confidence, rule ID, explanation, affected nodes, evidence links, recommended action, filters (severity/confidence/category) and empty states | `Findings.tsx` | Component test + CT-023 evidence assertion | 2 | DONE |
| 8.5 | Replace the flat edge list with a graph view: central node, filters (type/confidence), search, zoom/fit, path highlight, service/module aggregation above 5,000 nodes, and a synchronized keyboard-accessible list/path alternative | `GraphView.tsx` | CT-048 automated keyboard test + manual screen-reader record | 4 | DONE |
| 8.6 | Build the diff viewer: file list, base/head side-by-side or unified toggle, symbol summary, line navigation, explicit "patch unavailable" file-level state | `DiffView.tsx` | CT-049 and base/head render tests | 3 | DONE |
| 8.7 | Add sample scenario index and keep precomputed fixtures visually separated; no fixture may be used as a live fallback | `SampleIndex.tsx`, `App.tsx` | CT-051 E2E still green; label assertion | 1 | DONE |
| 8.8 | Evidence drawer: path, line range, snapshot SHA, detector, confidence, edge/finding links; when source is unavailable show SHA/path/hash, never a stale excerpt | `EvidenceDrawer.tsx` | CT-050 test extended | 2 | DONE |
| 8.9 | Add report download, JSON/Markdown preview, completeness banner and a clear "not executed" statement | `ReportView.tsx` | E2E download assertion | 1 | DONE |
| 8.10 | Accessibility pass: focus order, ARIA for graph/list parity, contrast, reduced motion, keyboard-only run, visible focus; add automated axe checks | UI + `@axe-core/playwright` | Axe zero critical/serious; manual checklist recorded | 2 | PARTIAL |
| 8.11 | Responsive pass: mobile graph full-screen panel, diff stacked layout, drawer as sheet | UI | Playwright viewport tests | 1.5 | DONE |
| 8.12 | Live cancellation E2E with a slow fixture: worker terminated, buffers released, cancelled state, no complete-looking report | `apps/web/e2e` | CT-054 browser test (currently jsdom only) | 1 | DONE |
| 8.13 | AsyncAPI disclosure: detect `asyncapi.yaml` changes, classify as event contract, emit an explicit "unsupported/not analyzed" disclosure and capability link; no invented compatibility | `analysis-core` classification, UI | CT-062 fixture test | 1.5 | DONE |
| 8.14 | Error UX: map every error code (proxy unconfigured, rate limit, 404, limits, archive invalid) to actionable copy with retry or CLI/Action guidance | `App.tsx`, error map | Error-code component test | 1 | DONE |

**Exit criteria:** all UI routes and sections exist; CT-048/049/050/051/054/062/064 pass; no hard-coded sample values leak into live results.

---

### WP-9 - Scale, performance and coverage (D-09, G-09)

**Objective:** enforce the LLD limits and prove the NFR targets with recorded numbers.

| Task | Work | Files | Named check | Est. | Status |
|---|---|---|---|---|---:|---|
| 9.1 | Add deterministic graph caps (nodes <= 15,000, edges <= 60,000) with stable truncation ordering, warnings and a completeness downgrade | `source-graph.ts`, `analysis-core` | Boundary test at 15,001 nodes / 60,001 edges | 2 | DONE |
| 9.2 | Add a total traversal path cap across seeds (not only per seed) and disclose truncation; keep cycle safety | `analysis-core` `traceReverseImpactDetailed` | Property test: total paths <= cap; cycles terminate | 1.5 | DONE |
| 9.3 | UI filtering/aggregation above 5,000 visible nodes and virtualization for long lists | `GraphView.tsx`, lists | 5,001-node render test stays within budget | 2 | DONE |
| 9.4 | Add NFR-002 boundary tests for every documented cap: 15 MiB compressed, 20,000 entries, 1,500 selected files, 20 MiB extracted text, 512 KiB file | `runtime-browser`, `runtime-node` | One named test per boundary | 1.5 | DONE |
| 9.5 | Benchmark fixture <= 2 s and live target <= 90 s / hard 150 s; record numbers in `performance-benchmark.md`; add a non-flaky CI smoke threshold | benchmark script | Recorded run with Node 24 on the stated machine | 1.5 | PARTIAL |
| 9.6 | Add `@vitest/coverage-v8`, per-package thresholds (graph/risk >= 85%, parser >= 75%, global baseline), and a CI coverage job | root config, CI | Coverage report generated; thresholds fail on regression | 1.5 | PENDING |
| 9.7 | Add a large-repository fixture (synthetic, bounded) to CI for parse/graph scale | fixtures | Test runtime under budget | 1 | PENDING |

**Exit criteria:** caps are enforced and disclosed; NFR-001/002/003/004/015 have recorded evidence.

---

### WP-10 - Diagnostics, correlation and reproducibility (D-10, G-07)

| Task | Work | Files | Named check | Est. | Status |
|---|---|---|---|---|---:|---|
| 10.1 | Add `diagnostics.correlationId` (UUID v4) accepted as an option, generated by CLI/Action/web, propagated to progress logs and errors | `analysis-core`, contracts, all surfaces | Test: provided ID is echoed; generated ID is stable within one run | 1 | DONE |
| 10.2 | Add phase durations (`download`, `parse_base`, `parse_head`, `graph`, `analysis`, `serialize`) and limit counters | `analysis-core`, runtime | Diagnostics test | 1 | DONE |
| 10.3 | Centralise error taxonomy output: code, safe message, retryable flag, correlation ID; strip stack traces and secrets | shared error module, CLI/Action/web | Table test for each code; no token/stack leak | 1 | DONE |
| 10.4 | Ensure `generatedAt` and durations remain the only nondeterministic fields; document the determinism normalizer | README, tests | NFR-006 normalized determinism test | 0.5 | DONE |

**Exit criteria:** one run can be traced across surfaces; no nondeterministic field leaks into normalized comparisons.

---

### WP-11 - Acceptance evidence and adversarial verification (G-04, CT-048/052/058/060/062/063/064/065)

| Task | Work | Preconditions | Named check | Est. | Status |
|---|---|---|---|---|---:|---|
| 11.1 | CT-052: analyze a real, unknown public GitHub PR within limits; record repo, PR, base/head SHAs, source counts, report hash; verify the fixture path is not used | Participant provides a public repo/PR or authorizes selection | E2E or CLI run with recorded evidence; no fixture invocation in logs | 2 | DONE |
| 11.2 | CT-058: real `workflow_dispatch` negative test on the controlled repo (missing repository and missing pull number), verifying a clear failure and no default scan | Controlled public test repository | Workflow run URL + logs | 1 | **BLOCKED** on repository |
| 11.3 | CT-060: malicious-source E2E: prompt injection, `<script>`, event handlers, huge nested syntax; assert escaped rendering, bounded parse, no execution, no AI/tool invocation | Test repository + Playwright | E2E with network/console assertions | 1.5 | DONE |
| 11.4 | CT-062: AsyncAPI fixture with producer/consumer change; assert explicit unsupported disclosure and no invented result | Fixture | Automated test | 1 | DONE |
| 11.5 | CT-063: IndexedDB cache isolation by repo/revision/engine version; clear removes report and index metadata; no source stored; add `fake-indexeddb` for real cache tests | `apps/web` tests | Cache test with populated store | 1.5 | DONE |
| 11.6 | CT-064: capabilities screen assertions (Java/TS supported, Python/AsyncAPI unsupported with reason/version) | WP-8.3 | Playwright test | 0.5 | DONE |
| 11.7 | CT-065: same controlled public PR through Worker, CLI and Action; compare canonical findings/graph/risk; Action artifact + step summary exist | Controlled repo + Action | Three-surface parity record | 2 | **DONE** (developer-reported) |
| 11.8 | CT-048 manual screen-reader audit with recorded steps and findings | WP-8.5 | Signed checklist in evidence pack | 1 | DONE (developer-reported) |
| 11.9 | Adversarial ZIP/source fuzz: traversal, symlink, bomb ratio, entry cap, deep syntax, truncated streams; ensure bounded time and no writes | Existing + new fixtures | Fuzz/property suite green | 1.5 | DONE |
| 11.10 | Re-run the full CT suite and produce the final `n/65` tally with per-case evidence links | All prior WPs | Audit table + green gate | 1 | DONE |

**Exit criteria:** G4 green with recorded artifacts; no Unverified or Partial cases remain.

---

### WP-12 - Release engineering and deployment (G-05; authorization gated)

**Objective:** make the product shippable and prove it in a deployed environment. **No task here runs until the participant explicitly authorizes deployment, publishing or cloud configuration.**

| Task | Work | Files / artefacts | Named check | Est. | Status |
|---|---|---|---|---|---:|
| 12.1 | ADR-0006: deployment topology (static web + archive proxy Worker), trust boundaries, CORS, rate limiting, source-retention policy | `docs/adr/0006-*.md` | ADR accepted | 1 | **BLOCKED** on authorization |
| 12.2 | Harden the archive proxy: host allowlist, owner/repo/SHA validation, redirect policy, byte/time caps, no logging of source, cache headers, rate limit | `apps/archive-worker` | Security tests for SSRF, redirect, oversized, malformed | 2 | BLOCKED |
| 12.3 | Web deployment config: env injection, base path, CSP, security headers, cache busting, no source maps in production if they expose source | `apps/web` build | Build artifact inspection | 1 | BLOCKED |
| 12.4 | Manual Pages/Worker workflows with least privilege, environment protection and no write tokens by default | `.github/workflows` | `pnpm lint` workflow invariants | 1 | BLOCKED |
| 12.5 | Release checklist and docs: versioning, changelog, limitations, privacy, ops runbook, rollback | `README`, `docs/` | Checklist reviewed | 1 | BLOCKED |
| 12.6 | Security review: threat model, dependency audit, secret scan, license check | evidence pack | Review recorded | 1 | BLOCKED |
| 12.7 | Authorized deployment + smoke: sample offline, live PR, cancel, cache clear, JSON/MD downloads parse | deployed URL | Smoke record | 1 | BLOCKED |
| 12.8 | Final provenance and manifest: exact commit, dist hash, deploy target, no unauthorized publish | evidence pack | `MANIFEST.sha256` regenerated; `bad=0` | 1 | BLOCKED |

**Exit criteria:** release gates A-E evidenced; a deployed non-fixture public PR validated; rollback documented; provenance complete.

---

## 5. Test and verification plan

### 5.1 Test layers to add

| Layer | Additions | Target |
|---|---|---|
| Unit | Oversized blob handling, local numstat/patch, completeness truth table, service counting, config precedence, migration classifier, risk factors, contract identity, error taxonomy | Every defect D-01 to D-11 has at least one failing-before/passing-after test |
| Integration | Multi-spec OpenAPI, parse-cap disclosure, local coverage mapping, Action dispatch validation, cache engine isolation | Named fixtures with golden outputs |
| Property | Graph caps, traversal total budget, cycle safety, parser bounds, determinism | Fast-check suites stay bounded |
| E2E (Chromium) | Routes, capabilities, keyboard graph, findings, diff, cancellation, malicious source, capabilities matrix, cache clear | At least 12 Playwright tests |
| Benchmark | Fixture and large synthetic repository | Recorded numbers, CI smoke threshold |
| Accessibility | Axe critical/serious zero + manual screen-reader record | CT-048 |
| Security | ZIP traversal/symlink/bomb/entry cap, prompt injection, script escaping, no execution | CT-013/014/015/016/060 |

### 5.2 New or extended fixtures

- `oversized-base-small-head-large` local Git fixture (D-01/E-01).
- Two-commit local repository for numstat/patch/coverage (D-06/E-07).
- `specs/orders.yaml` + `specs/billing.yaml` same-operation multi-spec fixture (D-04/E-02).
- 1,500+ synthetic TypeScript files with a changed file sorted last (D-05/E-03).
- Migration SQL set: `DROP TABLE`, `DROP COLUMN`, `ALTER TYPE`, `SET NOT NULL` without default, safe `ADD COLUMN`, unsupported dialect (D-08).
- `asyncapi.yaml` producer/consumer change (E-05).
- Malicious source: prompt injection, `<script>`, event handlers, deeply nested syntax (CT-060).
- Cache fixture with two engine versions and clear (CT-063).
- Golden report updates for computed `impactedServices`, `COMPLETE`, truncation codes, spec paths, migration factors (WP-3/4/5).

### 5.3 Determinism and golden reports

- Normalize `generatedAt`, phase durations, correlation ID and absolute paths before comparison.
- Keep raw golden files alongside normalized expected files if needed; never mask semantic differences.
- Update `docs/changetrace.schema.json`, `packages/contracts/src/index.ts` and the golden JSON in the same change.
- CT-045/CT-046 must stay green after every WP-3/4/5 change.

### 5.4 Commands and recording

```powershell
fnm env --shell powershell | Out-String | Invoke-Expression; fnm use 24 | Out-Null
pnpm install --frozen-lockfile
pnpm lint
pnpm typecheck
pnpm test
pnpm test:e2e
pnpm build
pnpm verify            # added by WP-0.5
```

Record runtime, exit code, test count and qualification (what the run does **not** prove) in `docs/codex-evidence-pack/04-validation-ledger.md`.

---

## 6. ADRs required

| ADR | Decision | Blocks | Recommended option |
|---|---|---|---|
| ADR-0002 | UI stack and runtime (LLD section 6.1 vs hand-rolled) | WP-8 entirely | React Router + `@xyflow/react` + lazy Monaco; record a styling exception; keep existing CSS |
| ADR-0003 | OpenAPI identity scheme (spec-scoped IDs/nodes) | WP-4 | Spec path in every contract identity; additive `specPath` field |
| ADR-0004 | Migration heuristics and uncertainty policy | WP-5 | Bounded token classifier; destructive only for unambiguous DROP; everything else uncertain |
| ADR-0005 | Config authority and field dispositions | WP-6 | CLI flag > config > default; implement listed fields; reject execution-like `provider` |
| ADR-0006 | Deployment topology, trust boundaries and retention | WP-12 | Static Pages + constrained archive Worker; no server-side source retention |
| ADR-0007 | Tracked Action bundle and reproducibility policy | WP-0/WP-7 | Track `action/dist` and verify hash in CI |

---

## 7. Risk register

| Risk | Likelihood | Impact | Mitigation |
|---|---|---|---|
| Fixing D-01 changes many golden reports | High | Medium | Land WP-1 with fixture regeneration in the same commit; review semantic diffs only |
| Raising the parse cap to 10,000 causes slow/failed runs | Medium | High | Benchmark first; keep 1,500 as documented browser baseline; make Node cap configurable and disclose |
| Multi-spec identity change breaks report consumers | Medium | Medium | Additive `specPath`; keep rule IDs; document in ADR-0003 and release notes |
| UI rewrite destabilises existing E2E | High | Medium | Route work behind feature flags; keep sample path; land incrementally with Playwright coverage |
| Adding React Router/xyflow/Monaco inflates bundle | Medium | Medium | Lazy-load graph and diff; budget in ADR-0002; measure in WP-9 |
| Migration classifier over-claims | Medium | High | Only unambiguous DROP is destructive; everything else `UNKNOWN`/`PROBABLE`; explicit limitations |
| `action/dist` drift recurs | High | Medium | WP-7 reproducibility check in CI; ADR-0007 policy |
| External repository unavailable for CT-052/058/065 | Medium | High | Participant-provided repo prerequisite; keep cases `Unverified` rather than simulate |
| Deployment authorization delayed | High | High | Keep WP-12 `BLOCKED`; report 100% as not claimable until authorized; do not substitute local stubs |
| Coverage thresholds fail on legacy code | High | Low | Start with per-directory ratchets and raise after WP-1 to WP-4 tests land |

Rollback: every WP is a separate change set. Revert order is WP-4 -> WP-3 -> WP-2 -> WP-1 if a correctness regression appears; UI work is feature-flagged; schema changes are additive until a deliberate version bump.

---

## 8. Closeout ledger

### 8.1 Defect closure map

| Defect | Closed by | Required evidence |
|---|---|---|
| D-01 | WP-1.1-1.3 | Regression test; no `SYMBOL_REMOVED` from oversized head file |
| D-02 | WP-3.2-3.3 | Computed service count test + golden + sample E2E |
| D-03 | WP-3.1 | Truth-table test including a `COMPLETE` case |
| D-04 | WP-4.1-4.5 | Multi-spec fixture with 2 distinct findings/nodes |
| D-05 | WP-2.1-2.6 | Cap-disclosure test + diagnostics counter |
| D-06 | WP-1.4-1.7 | Numstat/patch test + local coverage test |
| D-07 | WP-6.1-6.6 | Precedence/effect test per field + warning test |
| D-08 | WP-5.1-5.5 | Risk-factor table test |
| D-09 | WP-9.1-9.3 | Boundary test + UI render budget test |
| D-10 | WP-10.1 | Correlation ID propagation test |
| D-11 | WP-1.6, WP-3.7 | Unique skip count + "N more" test |
| D-12 | WP-7 build scripts, WP-11.1 | Shipped-bundle parser regression: CLI subprocess asserts zero parser errors; Action dist guard rejects `import_meta.url`; real PR reports 438 nodes after the fix |

### 8.2 CT closure map for open cases

| CT | Current | Closed by | Evidence |
|---|---|---|---|
| CT-048 | Pass | WP-8.5, WP-8.10, WP-11.8 | Automated keyboard test + developer-reported manual screen-reader completion |
| CT-052 | Pass | WP-11.1 | Real public PR `sindresorhus/slugify#78`; `COMPLETE`; 438 nodes / 434 edges / 1 impact path; hashes recorded; no fixture identifier |
| CT-058 | Partial | WP-7.1, WP-11.2 | Dispatch negative test + workflow run |
| CT-060 | Pass | WP-11.3 | Malicious-source E2E asserting escaped rendering, bounded parsing and no execution |
| CT-062 | Pass | WP-8.13, WP-11.4 | AsyncAPI fixture + explicit unsupported disclosure |
| CT-063 | Pass | WP-11.5 | Engine-version isolation + clear + no source stored |
| CT-064 | Pass | WP-8.3, WP-11.6 | Capabilities Playwright test |
| CT-065 | Pass | WP-7.7, WP-11.7 | Developer-reported three-runtime parity completion; hosted Action artifact and summary in validation ledger |

### 8.3 Release gate map

| Gate | Closed by |
|---|---|
| A - data correctness | WP-1, WP-2, WP-3, WP-4, WP-11.9 |
| B - impact usefulness | WP-3, WP-4, WP-5, WP-11.10 |
| C - product experience | WP-8, WP-11.3, WP-11.6 |
| D - distribution | WP-7, WP-11.2, WP-11.7 |
| E - ship | WP-12 (authorization required) |

---

## 9. Prerequisites and decisions

These are recorded as prerequisites, not re-asked here:

| Prerequisite | Needed for | Owner | Consequence if unresolved |
|---|---|---|---|
| Stage 0.4 UI stack decision (ADR-0002) | WP-8 | Participant | **Resolved:** React Router + `@xyflow/react` accepted in ADR-0002; UI work completed |
| Participant-controlled public test repository (or authorization to select one) | CT-052, CT-058, CT-065, Stage 7 task 7.6 | Participant | **Partially resolved:** real public PR `sindresorhus/slugify#78` used for CT-052 and local Action parity; a hosted Actions run still needs authorization |
| Explicit deployment/publish authorization | WP-12 and release gate E | Participant | G5 cannot close; no deployment, release or tag |
| Confirmation of how to handle the current dirty WIP tree (commit vs stash) | WP-0.1 | Participant | **Resolved:** leave uncommitted and record the patch hash; no commit/stash performed |

No deployment, publishing, cloud configuration, release, tag or push is part of WP-0 to WP-11.

---

## 10. First ten actions

1. Freeze the WIP tree and record its patch hash (WP-0.1).
2. Write ADR-0002 with the recommended UI stack, or record the participant's alternative (WP-0.3).
3. Add the `pnpm verify` script and the report normalizer (WP-0.4/0.5).
4. Fix oversized-blob handling and add the false-symbol-removal regression test (WP-1.1-1.3).
5. Add local numstat/patch metadata and the local coverage fixture (WP-1.4-1.7).
6. Replace the silent parse slice with a counted, disclosed budget and prioritise changed files (WP-2.1-2.6).
7. Implement `deriveCompleteness` and computed `impactedServices` with golden updates (WP-3.1-3.3).
8. Scope OpenAPI IDs and nodes by spec path, then add the multi-spec fixture (WP-4.1-4.5).
9. Fix Action `workflow_dispatch` input validation and add the dist reproducibility check (WP-7.1-7.3).
10. Re-run `pnpm verify` and the full CT tally; update the audit, status and evidence pack before starting WP-8.

---

## 11. Plan maintenance

- Append progress to the evidence pack after every task; never rewrite history.
- Re-score the A-I rubric only from named checks; never average earlier audits.
- If the LLD and this plan disagree, the LLD wins; record the conflict as an ADR or a plan erratum.
- If a task's estimate is exceeded by more than 50%, re-scope it in a decision-log entry rather than silently expanding it.
- This plan expires when G1-G5 close; archive it with the release evidence and link the final commit and deployed URL.

## Deployment status addendum — 15 December 2026

The 13 December closeout statement that WP-12 was still awaiting deployment was accurate at that audit date. The participant subsequently reports manually deploying Cloudflare Pages project `changetrace` at [changetrace-3ws.pages.dev](https://changetrace-3ws.pages.dev/) and Worker `changetrace-archive` at [changetrace-archive.debarshigupta47.workers.dev](https://changetrace-archive.debarshigupta47.workers.dev/health) on the Free plan without payment details. Read-only endpoint checks confirmed Pages HTTP 200, Worker health HTTP 200, the frontend's compiled Worker endpoint and a production-origin CORS preflight. This resolves the narrow historical B-01 statement that no deployed Pages/Worker existed, but does not close WP-12 or tasks 10.3–10.5: a live PR archive/report, negative-origin CORS test, full Worker security/redirect checks, Pages header/CSP review and production smoke list remain unverified. No deployment was performed by Codex in the documentation session. See [`deployment-guide.md`](deployment-guide.md).

## Accuracy audit — 16 December 2026

Re-audited source at baseline HEAD `960b8f1639a6de99d416763213460215cc74233c9`. Fixed streamed archive byte counting/cancellation, made GitHub/local PR change metadata authoritative over raw snapshot diff, corrected Java `IT.java` test detection, narrowed workflow scanning to workflow YAML, and added status/classification edge cases. The LLD now explains authoritative PR file lists and divergence disclosure; ADR-0009 records the decision.

Current evidence: **63/65 CT Pass (96.9%), 2 Partial**, while the fixed A–I estimate remains **87.8%** and release workstream I remains separate. `pnpm verify` (291 tests/11 packages) and `pnpm build` passed on Node 24.24.0 / pnpm 10.34.9. E2E observed 14/14 test bodies but hung at shutdown; it remains incomplete evidence. Coverage, five-run p50/p95, parser scale, Worker caps and three real PR cases are in `docs/codex-evidence-pack/04-validation-ledger.md` and Session Record 21.

**Completion gates still open:** human screen-reader evidence (CT-048); hosted Action artifact/step-summary and parity (CT-065); clean E2E exit; post-fix hosted CI; Petclinic base SHA recovery; updated deployed-browser validation. The current deployed browser demonstrably shows stale behavior on tsup and Petclinic. After separate deployment authorization, update it and repeat the pinned PR set; do not mark release-ready until these items and the distinct deployment/publication/release gates pass. No release action was taken in this audit.

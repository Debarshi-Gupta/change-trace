# 05 — Requirement and Progress Status

## 1. Latest complete audit snapshot

The latest complete Codex audit supplied in the conversation reported:

| Metric | Reported value |
|---|---:|
| P0/P1 implementation estimate | ~40% complete / ~60% pending |
| CT fully Pass | 21 / 65 (32.3%) |
| CT Partial | 16 / 65 |
| CT Unverified | 28 / 65 |
| CT Fail | 0 |
| CT N/A | 0 |

A subsequent continuation added local Git analysis and opt-in IndexedDB report cache. It did not produce a refreshed full FR/CT audit before the usage limit. Consequently, the 40% remains the last complete estimate, not a precise current percentage after those additions.

> **Superseded:** the current audit values are in the Session 17 section at the end of this file - **~87.8% complete / ~12.2% pending**, **62 Pass / 3 Partial / 0 Unverified (95.4% strict)** under the fixed A-I rubric. The table above is retained as history; never average across snapshots.

## 2. Functional requirements from selected LLD v1.0

| FR | Requirement | Priority | Latest evidence / status from supplied Codex reports |
|---|---|---:|---|
| FR-001 | Repository input | P0 | Implemented foundation; keep URL validation tests |
| FR-002 | PR resolution | P0 | Implemented foundation; real public PR flow still unverified end-to-end |
| FR-003 | PR file/diff metadata | P0 | Pagination/fork handling foundations; hard-cap path needs acceptance evidence |
| FR-004 | Source retrieval | P0 | Bounded archive handling; symlink/ratio/security cases remain unverified |
| FR-005 | File change classification | P0 | Basic classification implemented; migration detection added later; exhaustive cases pending |
| FR-006 | Repository indexing | P0 | Implemented (bounded): syntax inventory/parser versions/diagnostics indexed; boundary mapping applies config → Maven → Compose → directory heuristics with `detectionMethod` |
| FR-007 | Language detection | P0 | Java/TS/TSX/JS supported; unsupported files disclosed; syntax-aware, no compiler/runtime claim |
| FR-008 | Java extraction | P0 | Java parsing includes static/qualified imports, declared type, annotations, visibility, body/header hashes; bounded construct coverage |
| FR-009 | TS/JS extraction | P0 | TS/TSX/JS parsing includes re-exports, dynamic-import uncertainty, aliases; bounded construct coverage |
| FR-010 | Dependency graph | P0 | Evidence-backed imports/inheritance/calls plus `UNRESOLVED` candidate-set edges; seeded graph property suite |
| FR-011 | Symbol resolution | P0 | Unique local matches, re-export chains, `tsconfig paths`, nested `index.*`, Java static/qualified imports; ambiguous cases stay `UNKNOWN` |
| FR-012 | Impact traversal | P0 | Bounded reverse BFS with head graph, baseline evidence for deleted/renamed seeds, truncation disclosure, property-bound invariants |
| FR-013 | Service/module discovery | P0 | Two-module Maven fixture with per-line `MANIFEST` provenance, explicit `.changetrace.yml` precedence, Compose services, `detectionMethod` labels |
| FR-014 | Contract discovery | P1 | Implemented (bounded): standard paths, bounded build-config references and `.changetrace.yml` `apiSpecs`; invalid/missing/non-OpenAPI candidates are disclosed as warnings, not guessed |
| FR-015 | OpenAPI comparison | P1 | Implemented (bounded): parameter requiredness/serialization/media-type, request range/pattern/format, response statuses and auth rules at LLD §10.3 severities; invalid YAML/version/duplicate-`operationId`/cyclic-`$ref` degrade with disclosure |
| FR-016 | Contract consumer mapping | P1 | Implemented (bounded): explicit config → generated client → endpoint literal → dependency declaration → name/path (`POSSIBLE`); no match yields the indexed-scope limitation and no edge |
| FR-017 | Test discovery | P1 | Implemented (bounded): JUnit/Vitest import mapping, convention tiers, coverage credit only for exact head-SHA or `.changetrace.yml` `coverage.currentReports` declarations; no execution |
| FR-018 | Verification gap | P0 | Implemented (bounded): indexed-scope gap wording, no “untested” claim, candidate/recommended/executed distinction |
| FR-019 | Risk assessment | P0 | Implemented (bounded): deterministic §13.1 per-factor caps, 0–100 clamp, coverage-subtraction gate and four recommendations; not a calibrated probability |
| FR-020 | Report generation | P0 | Implemented (bounded): versioned JSON/Markdown with committed goldens, exported schema envelope, `recommendedTests`, `testsExecuted: []`, diagnostics counters and truncations |
| FR-021 | Graph UI | P0 | Live impact view added; complete graph interactions/accessibility remain |
| FR-022 | Diff viewer | P0 | Source diff viewer remains a reported gap |
| FR-023 | Findings/test UX | P0 | Partial live presentation; all finding/test evidence and states not complete |
| FR-024 | Sample scenario | P0 | Reported implemented; retain explicit precomputed fixture label and offline behavior |
| FR-025 | Web live analysis | P0 | Browser flow exists; controlled real external public PR E2E remains unverified |
| FR-026 | Analysis cache | P1 | Opt-in IndexedDB report-only cache added in latest interrupted pass; acceptance still Partial |
| FR-027 | CLI analysis | P1 | Complete LLD §17.2 flag surface with typed validation, local/public modes, atomic output, 0/1/2/3/4/5/130 exit matrix, changed-commit subprocess fixture and three-surface parity hash; CT-056/055 Pass, CT-065 Partial pending a controlled-repository Action run |
| FR-028 | GitHub Action | P1 | Input bounds, report artifacts, step-summary Markdown and actionlint/permission audit make CT-057 Pass; CT-058 Partial (unit-level dispatch validation) and CT-065 Partial until a hosted controlled-repository run |
| FR-029 | Report download | P0 | JSON/Markdown reporting exists; UI/report downloads need CT-level proof |
| FR-030 | Capability disclosure | P0 | Unsupported disclosure partly present; full capabilities UI and AsyncAPI negative capability test pending |
| FR-031 | Cancellation | P0 | Partial; cancellation through every phase and E2E verification pending |
| FR-032 | Diagnostics | P1 | Parser diagnostics added; complete phase timing, correlation and redaction not established |
| FR-033 | Optional private GitHub access | P2 | Explicitly deferred by v1 LLD; do not treat as contest-release blocker |
| FR-034 | Optional runtime evidence | P3 | Explicitly deferred by v1 LLD; do not treat as contest-release blocker |

**Interpretation:** P0/P1 requirements are the core release scope. FR-033 and FR-034 are optional P2/P3 and should stay deferred unless all mandatory release gates pass and the participant explicitly expands scope.

## 3. CT-001–CT-065

The exact CT IDs and their FR mapping are in selected LLD section 22. Session Record 07 re-audited the local source/tests and recorded 39 Pass, 14 Partial and 12 Unverified at that time. The current matrix is **56 Pass / 8 Partial / 1 Unverified (86.2% strict)** after Session 15 upgraded CT-056 and CT-057 to `Pass` and CT-065 to `Partial`; per-test evidence and current FR notes are in [`implementation-audit.md`](../../implementation-audit.md). Do not infer CT coverage from unrelated unit-test totals.

Acceptance rule from the LLD continuation brief: at least 40 meaningful distinct automated acceptance cases should pass and all Critical/High cases must pass before calling the contest-release implementation complete. Passing unit-test count is not a substitute for CT coverage.

## 4. Progress history (do not average)

| Snapshot | P0/P1 implementation | Strict acceptance status | Why it changed |
|---|---:|---:|---|
| Initial foundation estimate | ~35% | Not audited against all CTs | Parser and graph pipeline absent |
| Parser/UI pass estimate | ~54% | 20/65 pass | Tree-sitter, Web Worker and live view introduced; optimistic pass estimate |
| Graph/OpenAPI pass estimate | ~40% | 21/65 pass | Re-audit used a different/coarser requirement weighting and revealed incomplete end-to-end integrations |
| Latest local Git/cache modifications | No refreshed percentage | Last complete count still 21/65 | Local Git and report-cache features added, but full audit/test rerun was cut off |
| Session 06 direct test impact | ~53% | 27/65 pass | Added import-backed JUnit/Vitest associations and exact indexed-scope gap evidence |
| Session 07 contract/graph/report/inventory slice | ~60% | 39/65 pass | Added source-backed contract edges, head-only graph traversal/truncation evidence, compatibility and ingestion acceptance cases |

Do not average 35, 54 and 40. A future assessment must establish one fixed weighting rubric at FR/P0/P1 level, inspect code, verify acceptance tests, then calculate the new number.

## Latest workspace audit — 6 December 2026

The LLD v1.0 hash matches the required baseline. Latest local acceptance status is **39 Pass, 14 Partial, 12 Unverified** (39/65 = 60.0% strict pass). CT-037–038 cover exact imported operationId calls and Possible path-name candidates; CT-043–044 cover contract/consumer/test-gap risk and unsupported changed scope; CT-047 covers report evidence sections. FR-014–016 remain partial for explicit mapping precedence, parameters and additional rules. FR-017–018 remain partial for coverage SHA validation. Other P0/P1 requirements and unverified cases are documented in [`implementation-audit.md`](../../implementation-audit.md). FR-033 (P2) and FR-034 (P3) remain deferred. See [Session Record 07](session-records/07-p0-p1-contract-graph-ingestion-and-report.md).

The separate coarse implementation estimate is approximately **60% complete / 40% remaining**, with about ±10 percentage points of judgment uncertainty. It is an effort-weighted source-inspection estimate, not a measured metric, CT pass rate, or release-readiness claim.

## Session 08 implementation update — 6 December 2026

The strict acceptance count remains **39 Pass, 14 Partial, 12 Unverified** because no tests or acceptance checks were run during Session 08. New implementation includes bounded LCOV/JaCoCo report capture and revision gating, explicit UNKNOWN graph edges for unresolved/ambiguous relations, selectable live edge-evidence details, a bounded ephemeral patch viewer with missing-patch fallback, coverage sections in reports, and a rebuilt Action bundle. Workspace lint, typecheck and build passed. Config-declared current coverage, base/head source navigation, broader ingestion/graph cases, and external execution-surface parity remain open. See [Session Record 08](session-records/08-p0-p1-coverage-graph-and-review-ui.md).

## Session 09 — fixed rubric, baseline percentages and roadmap to 100% — 6 December 2026

Agent/model: Codex, GPT 6 Luna, High mode (participant-reported). Prompts 10 and 11; see [Session Record 09](session-records/09-baseline-assessment-and-roadmap.md).

- **Scoring basis frozen.** `docs/implementation-plan.md` §0 defines nine fixed workstreams (A–I) summing to 100. All future percentages must use it; `implementation-audit.md` repeats it and labels the older eight-phase table as superseded.
- **Baseline under the fixed rubric:** ≈**59% complete / ≈41% pending** — A 16/70%, B 18/68%, C 10/60%, D 13/68%, E 15/45%, F 10/60%, G 5/60%, H 8/55%, I 5/15%. Consistent with the earlier 59.7% ±10pp and the 39/65 strict pass rate, but computed independently and reported separately.
- **CT status unchanged:** 39 Pass / 14 Partial / 12 Unverified. No code changed and no check ran (Node 24 toolchain missing on this machine), so no FR or CT status was upgraded.
- **Completed vs pending documented** in `implementation-audit.md` (rubric table + pending column + Session 09 section) and `implementation-status.md` (workstream completion snapshot; FR-024 and FR-029 are the only FRs recorded as fully implemented; FR-033/FR-034 are `N/A — deferred by LLD` and excluded from the denominator).
- **Plan to 100%:** `docs/implementation-plan.md` Stages 0–10, each task with CT/FR targets and a definition of done, plus the §1 per-task evidence-pack protocol and the §14 six-part definition of "100%". Stage 10 remains authorization-gated.

### Progress history additions

| Snapshot | P0/P1 implementation | Strict acceptance status | Why it changed |
|---|---:|---:|---|
| Session 09 fixed-rubric baseline (2026-12-06) | ≈59% (A–I rubric) | 39/65 pass (unchanged) | Independent code/spec re-assessment; rubric frozen; no code or test changes |
| Session 10 Stage 1 baseline + Session 08 acceptance tests (2026-12-06) | ≈60% (A–I rubric) | 42/65 pass (64.6%) | 7 new named acceptance tests green on pinned Node v24.23.0; CT-042/049/050 → Pass, CT-054 → Partial; rubric D 68→70, E 45→48, H 55→62 |
| Session 11 Stage 2 ingestion (2026-12-07) | ≈66% (A–I rubric) | 52/65 pass (80.0%) | 10 CT upgrades (CT-010/011/012/017/018/019/020/053/059/061 → Pass), suite 90→115, caps benchmark documented; rubric A 70→95, D 70→72, E 48→50, G 60→67, H 62→70 |
| Session 12 Stage 3 parsing/graph (2026-12-08) | ≈71% (A–I rubric) | 54/65 pass (83.1%) | 2 CT upgrades (CT-025, CT-028 → Pass), suite 115→129 incl. `fast-check` properties; rubric B 68→95 |
| Session 13 Stage 4 contracts (2026-12-08/09) | ≈74% (A–I rubric) | 54/65 pass (83.1%, unchanged) | CT-030-038 re-verified with 11 new contract tests; no CT status change because all were already Pass; suite 129→140; rubric C 60→95 |
| Session 14 Stage 5 verification/risk/report (2026-12-09) | ≈77% (A–I rubric) | 54/65 pass (83.1%, unchanged) | CT-039-047 re-verified with 7 new coverage/golden/ranking/risk tests; committed JSON/Markdown goldens; suite 140→147; rubric D 72→95 |
| Session 15 Stage 7 CLI/Action parity (2026-12-09) | ≈81% (A–I rubric) | 56/65 pass (86.2%) | CT-056/057 → Pass, CT-065 → Partial; full flag surface/exit matrix/changed-commit subprocess fixture/actionlint/parity hash/packaging; suite 147→186; rubric F 60→90, H 70→78 |
| Session 17 remediation closeout (2026-12-13) | ≈87.8% (A–I rubric) | 62/65 pass (95.4%) | CT-052/054/060/062/063/064 → Pass; real public PR `sindresorhus/slugify#78` on shipped CLI/Action; D-12 bundle parser fix; routed UI/capabilities/cache evidence; suite 186→256/32 files, E2E 3→14; rubric A 95→96, E 50→85, G 67→78, H 78→88 |

## Session 10 — Stage 1 baseline, Session 08 acceptance tests — 6 December 2026

Agent/model: Codex, GPT 6 Luna, High mode (participant-reported). Prompt 12; see [Session Record 10](session-records/10-stage-0.6-toolchain-and-stage-1-baseline.md).

- **Toolchain (task 0.6 DONE):** fnm-installed **Node v24.23.0** default + pnpm 10.34.9; `engine-strict` passes, `ERR_PNPM_UNSUPPORTED_ENGINE` gone.
- **Stage 1.1 validation (all exit 0 on Node 24):** `install --frozen-lockfile`, `lint` (0 warnings), `typecheck` (11 projects), `test` (83→90 after 1.3), `build`. `test:e2e` failed once (missing Playwright browsers — environment failure, recorded as rework), then **3/3 Chromium** after `playwright install chromium`.
- **Stage 1.2 CT re-audit:** confirmation only — every Pass row mapped to a named green test, every gap re-confirmed open (39/14/12 at that point).
- **Stage 1.3 acceptance tests (7 new, all green):** analysis-core +3 (CT-042 CURRENT/STALE/UNKNOWN coverage gating with exact limitation texts, risk-factor omission, UNKNOWN unresolved edges with base+head evidence and no fabricated relationship); web +4 (`live-results.test.tsx`: CT-049 patch-absent fallback, CT-050 selectable evidence drawer, coverage revision UI, CT-054 cancel with worker termination). One assertion failure during development was corrected (edge carries two provenance refs) — recorded, not hidden.
- **Stage 1.4 status changes:** CT-042 Unverified→**Pass**, CT-049 Unverified→**Pass**, CT-050 Partial→**Pass**, CT-054 Unverified→**Partial** → **42 Pass / 14 Partial / 9 Unverified = 64.6% strict** (≥40 Pass threshold met; Critical/High cases still open, so the contest-release gate is not).
- **Rubric movement:** D 68→70, E 45→48, H 55→62 → **≈60% complete / ≈40% pending**. Reported separately from the strict CT pass rate; never averaged.
- **Still open after this session:** FR-017–018 remain Partial (config-declared-current coverage), FR-021–023 remain Partial (router, base/head diff, a11y), FR-031 remains Partial (E2E cancellation). Stage 0.4 stack decision unanswered → Stage 6 blocked. Stage 10 authorization-gated. No Codex commit, push, deploy or publish.

## Session 11 — Stage 2 ingestion completeness — 7 December 2026

Agent/model: Codex, GPT 6 Luna, High mode (participant-reported). Continued under prompt 12 (`12-proceed-with-execution.md`); see [Session Record 11](session-records/11-stage-2-ingestion.md).

- **Stage 2 tasks 2.1–2.10 all DONE** on Node v24.23.0 / pnpm 10.34.9: paired immutable-SHA archive fetch (CT-011), truncated-stream `ARCHIVE_INVALID` (CT-012), rename/move confidence (CT-019), binary/unsupported inventory (CT-020), migration classification (CT-061), anonymous 404 public-only messaging (CT-053), 3,000-file boundary with displayed limit reason (CT-010), submodule gitlink skip (CT-017), rate-limit/bounded-retry policy (CT-059), and the caps benchmark (`docs/performance-benchmark.md`).
- **Stage 2 gate ("all CT in FR-001–005 = Pass") met**, after one extra test: CT-018 (added/removed/modified together) was still Partial and was closed rather than the gate being loosened.
- **Status changes:** 10 upgrades → **52 Pass / 10 Partial / 3 Unverified (80.0% strict)**. The ≥40 Pass threshold holds; Critical/High cases still open (CT-052, CT-057, CT-065), so the contest-release gate is **not** met.
- **Rubric movement:** A 70→95 (stops at 95 because live non-stubbed ingestion remains Unverified), D 70→72, E 48→50, G 60→67, H 62→70 → **≈66% complete / ≈34% pending** (weighted cross-check 66.0%). Reported separately from the strict CT pass rate; never averaged with historical estimates.
- **Validation (all exit 0):** `pnpm lint`, `pnpm typecheck` (11 projects), `pnpm test` (**115 tests / 16 files**, up from 90/14), `pnpm build`; `pnpm test:e2e` failed once with `net::ERR_ABORTED` on first navigation (transient environment failure, recorded), then **3/3 Chromium** on full re-run.
- **Rework recorded:** incompressible benchmark fixture exceeded the 15 MiB compressed cap (replaced with source-like text); CT-010 integration fixture initially `INSUFFICIENT` (added dependency edge); first Session 11 E2E run failed on first navigation (environment).
- **Still open after this session:** FR-006–013 (Stage 3 graph work), FR-014–016, FR-017–020, FR-021–024, FR-026–032 gaps as listed in [`implementation-audit.md`](../../implementation-audit.md); CT-052/057/065 require external/live runs; Stage 0.4 stack decision unanswered → Stage 6 blocked; Stage 10 authorization-gated. No Codex commit, push, deploy or publish.

## Session 12 — Stage 3 parsing/graph completeness — 8 December 2026

Agent/model: Codex, GPT 6 Luna, High mode (participant-reported). Continued under prompt 12 (`12-proceed-with-execution.md`); see [Session Record 12](session-records/12-stage-3-parsing-graph.md).

- **Stage 3 tasks 3.1–3.7 all DONE** on Node v24.23.0 / pnpm 10.34.9: candidate-set `UNKNOWN` evidence for overloads and non-`this`/`super` receivers (CT-025); two-child Maven fixture with per-line `MANIFEST` provenance (CT-028); config → Maven → Compose → directory-heuristic precedence with `detectionMethod` and unmatched-root warnings; seeded `fast-check` graph property suite; resolver breadth (re-exports, tsconfig `paths`, nested `index.*`, Java static/qualified imports); LLD §9.3 symbol statuses with a `SYMBOL_MAPPING_UNRESOLVED` fallback and normalized body/header hashes; baseline-graph seeding for removed symbols/renamed files.
- **Stage 3 gate ("all CT in FR-006–013 = Pass") met.** CT-025 and CT-028 are the only status changes; no other CT was loosened.
- **Status changes:** CT-025, CT-028 → **Pass** → **54 Pass / 8 Partial / 3 Unverified (83.1% strict)**. The ≥40 Pass threshold holds; Critical/High cases still open (CT-052, CT-057, CT-065), so the contest-release gate is **not** met.
- **Rubric movement:** B 68→95 → **≈71% complete / ≈29% pending** (weighted cross-check 70.9%). Reported separately from the strict CT pass rate; never averaged with historical estimates.
- **Validation (all exit 0):** `pnpm lint`, `pnpm typecheck` (11 projects), `pnpm test` (**129 tests / 17 files**, up from 115/16; analysis-core 54 incl. 4 properties), `pnpm build`; `pnpm test:e2e` failed once at `page.goto("/")` (transient dev-server race, recorded), then **3/3 Chromium** in 15.7 s.
- **Rework recorded:** `maxPaths` is not a real traversal option → corrected to `maxPathsPerSeed` so the property bound is exercised; class bodies were initially hashed into the header hash (only callables split) → corrected; Java primitive field names live on `variable_declarator` → fixed; signature changes were initially seeded against base → corrected to seed head while only removed symbols use base; first E2E run hit the known transient navigation failure.
- **Still open after this session:** FR-014–016 (contracts), FR-017–020 (tests/risk/report), FR-021–026 (web/UI/cache), FR-027–032 (CLI/Action/diagnostics/capabilities) as listed in [`implementation-audit.md`](../../implementation-audit.md); CT-052/057/065 require external/live runs; Stage 0.4 stack decision unanswered → Stage 6 blocked; Stage 10 authorization-gated. No Codex commit, push, deploy or publish.

## Session 13 — Stage 4 contract completeness — 8–9 December 2026

Agent/model: Codex, GPT 6 Luna, High mode (participant-reported). Continued under prompt 12 (`12-proceed-with-execution.md`); see [Session Record 13](session-records/13-stage-4-contract-completeness.md).

- **Stage 4 tasks 4.1–4.5 all DONE** on Node v24.23.0 / pnpm 10.34.9: parameter requiredness/serialization/media-type and request-body rules; range/pattern/format narrowing plus response-status add/remove at LLD §10.3 severities; discovery from standard paths, build-config references and `.changetrace.yml apiSpecs` with warnings for missing/non-OpenAPI/standard-path-invalid documents; declared consumer precedence explicit config → generated client → endpoint literal → dependency declaration → name/path, with the exact “No consumer found in the indexed supported scope.” fallback; and degradation fixtures for invalid YAML, version mismatch, duplicate `operationId` and cyclic `$ref`.
- **Stage 4 gate (“CT-030–038 Pass; contract golden suite documented”) met by re-verification.** All nine CTs were already `Pass`, so the matrix stays **54 Pass / 8 Partial / 3 Unverified (83.1% strict)** — no case was upgraded without new evidence.
- **Rubric movement:** C 60→95 → **≈74% complete / ≈26% pending** (weighted cross-check 74.4%). Reported separately from the strict CT pass rate; never averaged with historical estimates.
- **Validation (all exit 0):** `pnpm lint`, `pnpm typecheck` (11 projects), `pnpm test` (**140 tests / 17 files**, up from 129/17; analysis-core 65 incl. 11 new contract tests), `pnpm build`; `pnpm test:e2e` **3/3 Chromium in 20.4 s** on the first run.
- **Rework recorded:** `ParsedImport.path` → `.source`; `exactOptionalPropertyTypes`-safe `consumes` construction; the first range/pattern fixture produced zero findings because `String.replace` interpreted `$'` in the replacement (fixture-only fix); a spliced `compareResponseSchema` header from an intermediate edit was restored before validation.
- **Still open after this session:** FR-017–020 (tests/risk/report), FR-021–026 (web/UI/cache), FR-027–032 (CLI/Action/diagnostics/capabilities) as listed in [`implementation-audit.md`](../../implementation-audit.md); CT-052/057/065 require external/live runs; Stage 0.4 stack decision unanswered → Stage 6 blocked; Stage 10 authorization-gated. No Codex commit, push, deploy or publish.

## Session 14 — Stage 5 verification, risk and report completeness — 9 December 2026

Agent/model: Codex, GPT 6 Luna, High mode (participant-reported). Continued under prompt 12 (`12-proceed-with-execution.md`); see [Session Record 14](session-records/14-stage-5-verification-risk-report.md).

- **Stage 5 tasks 5.1–5.6 all DONE** on Node v24.23.0 / pnpm 10.34.9: coverage revision gating (base/foreign/unknown reports excluded); `.changetrace.yml coverage.currentReports` with declaration limitation and missing-path warning; `recommendedTests` ranked by direct symbol → service mapping → path convention → lexical plus tab-separated export; committed JSON/Markdown goldens validated against the exported `AnalysisReportJsonSchema` envelope and re-serialized byte-for-byte; `recommendedTests` + `testsExecuted: []` schema completeness; and §13.1 per-factor cap/clamp/recommendation mutation tests.
- **Stage 5 gate (“CT-039–047 Pass; golden files committed”) met by re-verification.** All nine CTs were already `Pass`, so the matrix stays **54 Pass / 8 Partial / 3 Unverified (83.1% strict)** — no case was upgraded without new evidence.
- **Rubric movement:** D 72→95 → **≈77% complete / ≈23% pending** (weighted cross-check 77.4%). Reported separately from the strict CT pass rate; never averaged with historical estimates.
- **Validation (all exit 0):** `pnpm lint`, `pnpm typecheck` (11 projects), `pnpm test` (**147 tests / 17 files**, up from 140/17; analysis-core 69, reporting 8), `pnpm build`; `pnpm test:e2e` **3/3 Chromium in 23.8 s** on the first run.
- **Rework recorded:** the golden JSON fixture initially contained JavaScript `"0".repeat(64)` expressions (invalid JSON), and the declared-current coverage fixture asserted the wrong changed line; both were fixture-only fixes. No production gate, risk weight or schema constraint was loosened.
- **Still open after this session:** FR-021–026 (web/UI/cache), FR-027–032 (CLI/Action/diagnostics/capabilities) as listed in [`implementation-audit.md`](../../implementation-audit.md); CT-052/057/065 require external/live runs; test execution/imported CI results are out of scope; Stage 0.4 stack decision unanswered → Stage 6 blocked; Stage 10 authorization-gated. No Codex commit, push, deploy or publish.

## Session 15 — Stage 7 CLI/Action parity — 9 December 2026

Agent/model: Codex, GPT 6 Luna, High mode (participant-reported). Continued under prompt 12 (`12-proceed-with-execution.md`); see [Session Record 15](session-records/15-stage-7-cli-action-parity.md).

- **Stage 7 tasks 7.1–7.5, 7.7 and 7.8 DONE** on Node v24.23.0 / pnpm 10.34.9: complete LLD §17.2 CLI flag surface through typed `parseCliOptions` and injectable `runCli`; bounded `--config` override disclosed by warning, bounded `--ignore` file, three-language `--languages` allow-list and parsed-facts-only `--cache-dir`; shared runtime-node snapshot/changed-file selection; atomic no-overwrite output and 0/1/2/3/4/5/130 exit matrix; real changed-commit subprocess fixture; Action `config`/`max-depth` inputs, bounds and canonical artifacts; actionlint v1.7.7 CI step and workflow-permission/README audit; three-surface canonical parity hash; `dist`-only `pnpm pack` tarball.
- **Task 7.6 remains PENDING** (participant-controlled public repository required), so the Stage 7 gate is **not** met even though 7 of 8 tasks are DONE.
- **Status changes:** CT-056 `Partial` → `Pass`; CT-057 `Unverified` → `Pass`; CT-065 `Unverified` → `Partial` → **56 Pass / 8 Partial / 1 Unverified (86.2% strict)**. CT-052 remains the only Unverified case.
- **Rubric movement:** F 60→90, H 70→78 → **≈81% complete / ≈19% pending** (weighted cross-check 80.99%). Reported separately from the strict CT pass rate; never averaged with historical estimates.
- **Validation (all exit 0):** `pnpm lint` (incl. `scripts/check-workflows.mjs`), `pnpm typecheck` (11 projects), `pnpm test` (**186 tests / 21 files**, up from 147/17), `pnpm test:e2e` **3/3 Chromium** (16.5 s final re-run), `pnpm build`; actionlint v1.7.7 local run 0 issues; `pnpm pack` listing `package.json` + `dist/` only; parity hash `478f8e2f947210f6f2c94003ac08d67ef13f30de4cd46e334a60dd0f5a4e19bf`.
- **Rework recorded:** output directory was not created before the atomic write (`ENOENT`); Action analyzer injection type was too narrow; CLI serializer-equality assertion compared the wrong (public-mode) fixture; `pnpm pack` initially included `src/`/tests/`tsconfig.json`; actionlint binary was not on PATH and was run from the temp download. No production gate or rule was loosened.
- **Still open after this session:** FR-021–026 (web/UI/cache), FR-027/028 hosted Action execution (task 7.6), FR-030–032 (capabilities/diagnostics) and test execution/imported CI results (out of scope); CT-052 needs a real public PR and CT-058/065 need the controlled-repository run; Stage 0.4 stack decision unanswered → Stage 6 blocked; Stage 10 authorization-gated. No Codex commit, push, deploy or publish.

## Session 17 - Remediation closeout, real-PR evidence and shipped-bundle parser fix - 13 December 2026

Agent/model: OpenCode, DeepSeek V4.1 Flash (participant-directed implementation of `docs/remediation-plan.md`). Session Record 16 records the preceding correctness-response pass; this section is the closeout pass.

- **Routed UI (FR-021-023, FR-031):** `/`, `/analyze`, `/sample`, `/sample/:scenarioId`, `/analysis/:reportId`, `/capabilities`, `/about` and the unknown-route state are implemented and directly loadable. Findings filters, graph plus synchronized keyboard list with 5,000-node aggregation, unified/side-by-side diff with hunk navigation, evidence drawer, sample index, JSON/Markdown downloads, responsive mobile layout and cancellation are Chromium-tested.
- **Capability/cache disclosure (FR-026, FR-030, FR-032):** the shared `CAPABILITY_MATRIX` drives both CLI and web; AsyncAPI changes emit a disclosed `ASYNCAPI_NOT_ANALYZED` finding; real `fake-indexeddb` tests cover key isolation, clear-all, source-free storage and seven-day expiry. Config warnings, correlation IDs and phase durations are surfaced without inventing support.
- **Real unseen public PR (CT-052):** `sindresorhus/slugify#78` (base `7c318bd1aa4b4affab29761f15a9604323fe2a3b`, head `9f31d620a761e3a6c5dcea2766c98d9044d1b9c1`) analyzed through the shipped CLI and Action bundles: `COMPLETE`, 4 changed files, 4 parsed files, 6 changed symbols, 438 graph nodes, 434 edges, 1 impact path, 1 candidate test, 0 parser errors, 0 findings, and no fixture identifier in the report.
- **P0 defect D-12 found and fixed:** the first real-PR run reported every changed source as `SYMBOL_MAPPING_UNRESOLVED` with `parserErrors: 8`, empty `supportedLanguages` and `INSUFFICIENT`. Root cause: esbuild's CJS shim replaces `import.meta` with `{}`; `web-tree-sitter` calls `createRequire(import.meta.url)` during `Parser.init`, throws, and the adapter catch converted every file into an unreadable source. Both build scripts and the dist-freshness check now use `--define:import.meta.url=__filename`; the CLI subprocess test asserts zero parser errors and real symbol changes, and `action/src/dist-smoke.test.ts` rejects any bundle containing `import_meta.url`. After the fix the same PR became `COMPLETE` with 438 nodes.
- **Shipped-bundle parity:** CLI JSON SHA-256 `D63D767DEC62AC18A4EA430240614B7579F6DC35CEBF24B654B65D063C36AE07`; Action JSON `DAA6A5AA19F8C486D7B56550846F592BF6BF58371EF6A62AD4E31F6B9A3F2B0C`; both Markdown files byte-identical at `9DA13FECE9772CF752C161D6F43AC65114EC1906D63E1981655EE8BE100AD32D`; canonical equality after removing `generatedAt`, `diagnostics.correlationId` and `diagnostics.durationsMs` is `5be392a49d19d531adb402de9ce81386f7308b08d31c2e36b3025f1fb17f069b`.
- **Additional adversarial/accessibility evidence:** ZIP truncation fuzz over >50 truncations, parser deep-nesting regression at 120k levels, Chromium axe checks with zero critical/serious issues, malicious-source E2E, cancellation E2E and a responsive viewport test.
- **Validation (all exit 0 on Node v24.23.0 / pnpm 10.34.9):** `pnpm verify` (lint, workflow invariants, typecheck, **256 tests / 32 files**, Action dist fresh-build check 6/6), `pnpm test:e2e` (**14/14 Chromium in 39.4 s**, final re-run 30.7 s), `pnpm build`. Action `dist/index.js` SHA-256 `162A506596D6F0EDC0533F2CBB7A4E22495615C8299414D93A1A3477BF9394B6`; CLI bundle `4CF9F80673E83FD36811C014F6999F4642A97167601F8842483105BFAA11810A`.
- **Status changes:** CT-052, CT-054, CT-060, CT-062, CT-063 and CT-064 -> `Pass` -> **62 Pass / 3 Partial / 0 Unverified (95.4% strict)**. Remaining: CT-048 (manual screen-reader record), CT-058 (hosted `workflow_dispatch` negative run) and CT-065 (hosted Action artifact/step-summary URL). Rubric **~87.8%** (weighted 87.75%), reported separately and never averaged with the CT rate.
- **Rework recorded:** the first real-PR report was wrong for the D-12 reason and its hashes were discarded rather than reported; the Action harness initially failed because `GITHUB_OUTPUT`/`GITHUB_STEP_SUMMARY` files did not exist (harness setup, not the Action); the dist-smoke guard ties to esbuild's current `createRequire3(__filename)` shim name, with the `import_meta.url` absence check as the primary assertion.
- **Still open after this session:** CT-048 needs a human screen-reader record; CT-058/065 need an authorized hosted Actions run and artifact URL; WP-12 deployment/publication/release remains authorization-gated; coverage thresholds (9.6) and p50/p95 benchmarks (9.5) are not claimed without measurement. No commit, push, deploy, publish, tag or release was performed; all work remains uncommitted.

## Session 18 — CI workflow correction and complete main-history record, 14 December 2026

- **Commit scope reviewed:** initialization commit `ddd936e` and commits #1–#11 through `87d2c88`; all 12 entries are documented with exact hashes/dates, patch-derived scope, related prompt links where supported, and labeled retrospective briefs where historical prompt linkage is absent.
- **CI finding:** hosted run 49272482164 failed in setup-node because pnpm was not available when `cache: pnpm` was initialized. Corepack was enabled after the failing action. The run did not reach installation or any repository checks.
- **Workflow correction:** pnpm 10.34.9 setup now precedes setup-node; Node 24 and pnpm caching remain; a toolchain version guard is added. No product source, LLD acceptance case or risk calculation changed.
- **Status:** no new product completion percentage is credited. The last documented measures remain ≈87.8% weighted and 62/65 CT cases passing. Hosted CI remains unverified pending a post-fix GitHub run.
- **Validation boundary:** static workflow ordering review and `git diff --check` only. actionlint was unavailable; repository package scripts/tests/builds were not run. Changes are local/unstaged; no push/commit was made.

## Session 19 — history coverage refresh

- **History count:** 20 commits total from initialization through commit #19, including eight newly documented commits #12–#19.
- **Product requirement/progress status:** unchanged by this evidence-pack-only work. The most recent documented score remains the Session 17 snapshot, not a claim that every implementation-plan item is complete.
- **CI status:** setup ordering, environment and E2E issues have code/test fixes in commits #12 and #14–#17, but a post-#19 successful hosted run remains unverified in this review.
- **Current workspace:** branch `main`, HEAD `c6e6d7958c752bddddce3aad60c21e0ed544806f`; `.pnpm-store/` is untracked and excluded from evidence integrity inputs.

## Session 20 — documentation and deployment evidence update

No implementation-plan item, CT case, or weighted workstream score is credited from this documentation task. The README continues to present the last complete audit (13 Dec 2026): 62/65 strict CT Pass (95.4%), separately from ≈87.8% weighted implementation / ≈12.2% pending. Both are historical evidence snapshots, not a fresh audit. The Pages root, Worker health, bundled endpoint, allowed-origin preflight and sample fixture label were checked on 15 Dec 2026; full production live PR analysis, disallowed-origin behavior, account plan/quota review and post-fix hosted CI remain unverified.

## Session 21 — code and evidence re-audit (16 Dec 2026)

- **Strict acceptance:** CT-058 automated dispatch-input safety is now Pass. Current tally is **63 Pass / 2 Partial / 0 Unverified (96.9%)**. CT-048 needs a human screen-reader record; CT-065 needs hosted Action artifact/step-summary evidence and corrected deployed-browser parity.
- **Weighted workstream estimate:** remains **≈87.8%** (A96/B95/C95/D95/E85/F90/G78/H88/I15), conservatively unchanged. It is not averaged with CT acceptance and is not a release-readiness score. Workstream I remains a later separately authorized phase.
- **Correctness fixes:** actual streamed-byte archive cap; authoritative GitHub/local PR change list with snapshot divergence disclosure; Java test-name correction; workflow YAML-only `uses:` checks; added change-classification edge cases. ADR-0009 records the material source-of-truth decision.
- **External PR set:** slugify #78, tsup #1429 and Spring Petclinic #2759 were analyzed locally. Exact available SHAs/results/hashes and known missing Petclinic base SHA are recorded in Session 21 of the validation ledger. No third-party repository command was run.
- **Validation:** `pnpm verify` passed (291 tests/11 packages); `pnpm build` passed. E2E test bodies 14/14 passed but Playwright shutdown hung (not a clean pass). Coverage and performance figures are in the ledger.
- **No release claim:** deployed browser showed stale behavior on tsup and Petclinic; hosted CI and Action artifact remain pending. No deploy/publication/release, commit or push was performed.

# Implementation plan — path from the current baseline to 100%

> **Superseding note (10 December 2026):** the defect-driven remediation and production-readiness plan is [`remediation-plan.md`](remediation-plan.md). It re-derives the baseline from the working tree (11 confirmed defects, 10 requirement gaps, 8 edge cases, 9 production blockers) and should be used for execution; this document remains the historical stage plan and evidence protocol.

**Plan version:** 1.0
**Authored:** 6 December 2026 (Asia/Kolkata)
**Authoritative agent/model record:** Codex, OpenAI GPT-6 Luna, High reasoning mode (participant-reported; recorded per `docs/codex-evidence-pack/README.md`)
**Primary specification:** [`docs/changetrace-lld.md`](changetrace-lld.md) v1.0 (design baseline)
**Companion (informational only):** [`docs/changetrace-free-deployment-plan.md`](changetrace-free-deployment-plan.md)
**Companion acceptance matrix:** [`implementation-audit.md`](implementation-audit.md)
**Status definitions:** every task below ends in one of `DONE` / `IN PROGRESS` / `PENDING` / `BLOCKED`. Only `DONE` may move a percentage.

This plan does not authorize deployment, publishing, cloud configuration, releases, tags, or pushes. Stage 10 is gated on separate explicit participant authorization, as required by `AGENTS.md`.

---

## 0. Fixed measurement rubric (do not re-weight between audits)

Percentages are only comparable if the weighting never changes. This rubric is now the single
scoring basis for `implementation-audit.md`, `implementation-status.md` and the evidence pack.

| ID | Workstream (LLD references) | Weight | Baseline (2026-12-06) | Current (Session 14, 2026-12-09) |
|---|---|---|---:|---:|
| A | Ingestion: repo/PR input, PR metadata, changed files, base/head snapshots, change classification (FR-001–005, §7) | 16 | 70% | 95% |
| B | Parsing, indexing, graph, symbol resolution, reverse impact, service discovery (FR-006–013, §8) | 18 | 68% | 95% |
| C | OpenAPI discovery, comparison, consumer mapping (FR-014–016, §10) | 10 | 60% | 95% |
| D | Test discovery, coverage, risk, report generation/downloads (FR-017–020, FR-029, §12–13, §16) | 13 | 68% | 95% |
| E | Web UI: routes, graph, diff, evidence, capabilities, a11y/responsive, live analysis UX (FR-021–025, FR-031, §14) | 15 | 45% | 50% |
| F | CLI and GitHub Action surfaces (FR-027–028, §17) | 10 | 60% | 60% |
| G | Config, cache, diagnostics, capability disclosure (FR-026, FR-030, FR-032, §18, §21) | 5 | 60% | 67% |
| H | Testing, acceptance evidence, security/performance validation (§19, §22) | 8 | 55% | 70% |
| I | Deployment, distribution, release artifacts and process (Phase 9–10, §26, deployment plan §4) | 5 | 15% | 15% |
| | **Weighted total** | **100** | **≈59% complete / ≈41% pending** | **≈77% complete / ≈23% pending** |

Current-column movement history (each row only ever moves on a named passing check):

- **Session 10, Stage 1:** D 68→70 and E 45→48 from CT-042/049/050 acceptance tests; H 55→62 from
  the 7 new named tests (suite 83→90) plus the green Node 24 full suite. Strict CT pass rate
  39/65 (60.0%) → 42/65 (64.6%).
- **Session 11, Stage 2:** A 70→95 — every FR-001–005 CT case now `Pass` (Stage 2 gate met: CT-010,
  011, 012, 017, 018, 019, 020, 061 upgraded by named tests); A stops at 95 rather than 100 because
  the live non-stubbed ingestion path (real unknown public PR, CT-052 Critical `Unverified`) and the
  browser archive-proxy flow have only been exercised under stubs. D 70→72 from the report
  "Completeness limits" section; E 48→50 from the live coverage-panel truncations display and the
  NFR-004 100-file browser-cap rejection test; G 60→67 from CT-059 (rate-limit no-retry, bounded
  5xx retry, 422 guidance); H 62→70 from the suite 90→115 growth (10 CT upgrades), the caps
  benchmark with measured numbers in `performance-benchmark.md`, and the green full Node 24
  validation. Strict CT pass rate 42/65 (64.6%) → 52/65 (80.0%).
- **Session 12, Stage 3:** B 68→95 — every FR-006–013 CT case now `Pass` (Stage 3 gate met:
  CT-025 candidate-set `UNKNOWN` evidence and CT-028 two-module Maven upgraded by named tests),
  plus the `fast-check` property suite, resolver breadth, LLD §9.3 symbol statuses and baseline
  seeding. B stops at 95 because bounded syntax-aware analysis cannot claim compiler/runtime
  semantics (LLD-declared limit). Strict CT pass rate 52/65 (80.0%) → 54/65 (83.1%).
- **Session 13, Stage 4:** C 60→95 — CT-030–038 re-verified by the 11-test contract golden suite
  (parameters, range/pattern/format/status rules, discovery, consumer precedence, degradation
  fixtures); no CT status changed because all nine were already `Pass`. C stops at 95 because
  external/multi-document `$ref` and AsyncAPI are LLD-deferred/unsupported. Strict CT pass rate
  stays 54/65 (83.1%).
- **Session 14, Stage 5:** D 72→95 — CT-039–047 re-verified by the coverage-gating,
  config-declared-current, ranked-recommendation, golden-report and risk-parity suite; the golden
  JSON/Markdown fixtures are committed and CI-checked. D stops at 95 because test execution,
  imported CI results and empirical risk calibration are explicitly out of scope (LLD §12.4,
  §13). Strict CT pass rate stays 54/65 (83.1%).

Rules:

1. A workstream reaches 100% only when **all** of its LLD acceptance conditions hold: code implemented, CT cases for that area at `Pass`, and validation recorded in `docs/codex-evidence-pack/04-validation-ledger.md`.
2. `Partial` and `Unverified` CT statuses count as **0** toward the pass-rate (they may still support a fractional *implementation* estimate, clearly labelled as such).
3. FR-033 (P2) and FR-034 (P3), AsyncAPI semantics, migration semantics, extra languages, AI explanation, multi-repo graphs, and execution services are **out of scope** and are excluded from the denominator. Their permanent exclusion is recorded as `N/A (deferred by LLD §2/§10.5/§11)`.
4. Two numbers are always reported separately: **implementation estimate** (this rubric) and **strict CT pass rate** (`n/65`). Never average historical estimates (see evidence pack §05.4).

---

## 1. Evidence-pack update protocol (required after every task, reasoning step and decision)

Every task executed from this plan must leave an evidence trail. Immediately after completing (or
halting) a task, update the following — only the entries that actually changed:

| # | File | When | What to record |
|---|---|---|---|
| 1 | `docs/codex-evidence-pack/session-records/NN-*.md` | After each session/batch | Starting/ending HEAD, `git status`, objective, files changed, decisions, exact commands + results, remaining issues. Never overwrite an earlier record. |
| 2 | `docs/codex-evidence-pack/prompts/` + `prompts/README.md` | When a new user prompt is received | Verbatim prompt text and SHA-256, next register row. |
| 3 | `docs/codex-evidence-pack/03-decision-log.md` | After each reasoning/decision | Decision ID, observable rationale, consequence, evidence, assessment. |
| 4 | `docs/codex-evidence-pack/04-validation-ledger.md` | After each validation run | Runtime versions, exact command, pass/fail, qualification (what it does *not* prove). |
| 5 | `docs/codex-evidence-pack/05-requirement-and-progress-status.md` | After any FR/CT change | FR status delta, CT delta, new weighted total under the §0 rubric, progress-history row (append, never average). |
| 6 | `docs/codex-evidence-pack/07-limitations-and-next-steps.md` | After any blocker change | Add/close release blockers and required evidence. |
| 7 | `docs/codex-evidence-pack/06-integrity-and-provenance.md` | End of each session | Prompt hash, start/end HEAD, staging/push/deploy statement. |
| 8 | `docs/codex-evidence-pack/evidence/evidence-pack.json` | After each audit refresh | `latest_complete_audit` values, pending-work list, flags for deploy/publish. |
| 9 | `docs/codex-evidence-pack/MANIFEST.sha256` | Last action of each session | Regenerate hashes for every pack file. |
| 10 | `docs/implementation-audit.md` | After each CT re-audit | Per-case status/evidence, weighted rubric totals, executed-validation table. |
| 11 | `docs/implementation-status.md` | After each FR change | FR status table and validation snapshot. |
| 12 | `README.md` | When user-visible scope changes | Current scope, known limitations, links to the two docs above. |

Honesty rules that apply to every update: no CT status upgrades without a named passing check; no
invented test/benchmark/coverage numbers; label each fact `Codex-reported` / `repository-observed` /
`verified document fact`; record failures and rework, not only successes.

---

## 2. Stage 0 — Baseline and governance (prerequisite for all stages)

| Task | Work | LLD / doc refs | Definition of done | Status |
|---|---|---|---|---|
| 0.1 | Adopt the fixed rubric in §0 of this plan | LLD §28, §26 | Rubric appears in `implementation-audit.md`; all future percentages computed from it | **DONE** (this session) |
| 0.2 | Record this plan and the current assessment in the evidence pack | Evidence pack protocol §1 | Session Record 09 + prompt 10 + timeline/decision/validation/status/integrity updates + refreshed `MANIFEST.sha256` | **DONE** (this session) |
| 0.3 | Verify specification provenance and AGENTS.md source-of-truth rename | `AGENTS.md`, evidence pack §06 | Repo copies `docs/changetrace-lld.md` and `docs/changetrace-free-deployment-plan.md` hash-verified and referenced by new names everywhere | **DONE** (hashes verified: LLD `35927063…`, plan `85c9af66…`; originals `2f575e4a…`/`14b4964e…` preserved in pack) |
| 0.4 | Resolve the stack-deviation question: LLD §6.1 specifies `@xyflow/react`, Monaco, Tailwind/shadcn, React Router; the implementation uses hand-rolled HTML/CSS, no router, a `<pre>` patch viewer | LLD §6.1, §14, `AGENTS.md` ADR rule | Either (a) implement the specified libraries in Stage 6, or (b) write **ADR-0002** documenting the deviation, its trade-offs and its UI consequences. Must be decided, not left implicit | **PENDING** |
| 0.5 | Reconcile the evidence-pack "no commits ever" statements with the repository's `Commit #1…#9` history | Evidence pack §06 | Add a provenance note stating that commits now exist locally (HEAD `448a252`), who made them, and that no push/deploy/publish has occurred | **DONE** (Session 10: consolidated provenance note `06-integrity-and-provenance.md` §11 — ten commits authored by `Fallen-Angel61 <debarshigupta47@gmail.com>` (participant, manual workflow per prompt 03); read-only `git ls-remote` shows `origin/main` = `448a252`, so the commits are **already on GitHub** — pushed outside any recorded Codex session; no tags/extra branches; no Codex deployment, publication or release) |
| 0.6 | Establish a runnable pinned toolchain on the execution machine (Node `>=24 <25`, pnpm `10.34.9`) | Deployment plan §2.6 | `node --version` reports 24.x and `pnpm test` runs without `ERR_PNPM_UNSUPPORTED_ENGINE` | **DONE** (Session 10: fnm-installed Node **v24.23.0** + pnpm 10.34.9; `node -v` = v24.23.0, `pnpm test` exit 0) |

Gate to leave Stage 0: tasks 0.1–0.3 done; 0.4–0.6 have owners/decisions recorded. **Status:** 0.1–0.3, 0.5, 0.6 DONE; **0.4 still PENDING** — the stack decision was put to the participant in Session 10 and came back unanswered, so it is not decided and Stage 6 stays blocked (do not treat silence as a decision).

---

## 3. Stage 1 — Verification bootstrap (re-establish a fresh, trustworthy baseline)

Starting risk (resolved in Session 10): Session 08 code (coverage ingestion, UNKNOWN edges,
edge-evidence UI, Action bundle) had **no test evidence at all** and the CT count was carried
forward. Stage 1.3 closed that gap with 7 named acceptance tests; the CT count now reflects
executed checks (42/14/9).

| Task | Work | CT / FR targets | Definition of done | Status |
|---|---|---|---|---|
| 1.1 | Full validation on pinned Node 24: `pnpm install --frozen-lockfile`, `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm test:e2e`, `pnpm build` | NFR-015 | All six commands pass; outputs appended to validation ledger §Session 09+ | **DONE** (Session 10: all six green on Node v24.23.0 — lint/typecheck/install/build exit 0; 83/83 unit tests; 3/3 E2E after `playwright install chromium` following one recorded environment failure) |
| 1.2 | Re-audit all 65 CT cases against current source; confirm or change each status with a named check | CT-001–CT-065 | New Pass/Partial/Unverified counts recorded in `implementation-audit.md` and pack §05; ≥40 Pass target reached by end of Stage 9 | **DONE** (Session 10: full named-test inventory extracted; every Pass row mapped to a named green test, every gap re-confirmed open; matrix unchanged at **39 Pass / 14 Partial / 12 Unverified**, now backed by executed Node 24 runs) |
| 1.3 | Add acceptance tests for the Session 08 delta (LCOV/JaCoCo revision gating, UNKNOWN edges, live edge evidence, patch-absent viewer) | CT-042, CT-049, CT-050, CT-054 | Named tests pass; statuses upgraded from `Unverified` only if the LLD condition is genuinely met | **DONE** (Session 10: 7 tests added — analysis-core +3 (CT-042 CURRENT/STALE/UNKNOWN gating, risk-factor omission, UNKNOWN unresolved edges with base+head evidence), web `live-results.test.tsx` +4 (CT-049 patch fallback, CT-050 evidence drawer, coverage UI, CT-054 cancel with worker termination). Suite 83→90, all green on Node v24.23.0. Upgrades: CT-042→Pass, CT-049→Pass, CT-050→Pass, CT-054→Partial (E2E type not fully met); first UNKNOWN-edge assertion failed and was corrected — rework recorded) |
| 1.4 | Refresh `implementation-status.md`, `implementation-audit.md`, pack §04/§05 with the verified numbers | — | Docs agree with each other and with test output | **DONE** (Session 10: audit matrix 42/14/9 = 64.6%, rubric current column D70/E48/H62 → ≈60%; status snapshot + Session 10 note; pack §02–§07, session record 10, `evidence-pack.json`, `MANIFEST.sha256` refreshed) |

Actual rubric movement after Stage 1 (Session 10): D 68% → 70%, E 45% → 48%, H 55% → 62%
(≈59% → ≈60% total); strict CT pass 39/65 → 42/65. Stages 1 did not add features; it converted
carried-forward statuses into executed evidence.

---

## 4. Stage 2 — Ingestion completeness (Workstream A: 70% → 95%)

| Task | Work | CT / FR targets | Definition of done | Status |
|---|---|---|---|---|
| 2.1 | End-to-end paired base/head archive fetch at distinct immutable SHAs through the Node runtime (stubbed GitHub) | CT-011 (Critical), FR-004 | Test proves both SHA snapshots received and content map matches expected | **DONE** (Session 11: `packages/runtime-node/src/public-pr.test.ts` — “receives both immutable SHA snapshots and matches the expected content map (CT-011)” asserts both zipballs fetched at exact SHAs, content map `core.ts` 1→2 and `util.ts` identical, distinct sha256, and the full phase list; green on Node v24.23.0) |
| 2.2 | Stream truncation / missing central directory → `ARCHIVE_INVALID`, no partial success | CT-012 | Dedicated test | **DONE** (Session 11: same file — “rejects a truncated archive stream with ARCHIVE_INVALID and produces no partial report (CT-012)” slices 12 bytes off the head zipball and asserts the typed error with no report) |
| 2.3 | Rename/move classification with confidence (`renamed` exact vs possible move) | CT-019, FR-005 | Both directions asserted | **DONE** (Session 11: `analysis-core` — “confirms an exact-content rename and downgrades an altered move to Possible (CT-019)” asserts `RENAMED`/`CONFIRMED` for byte-identical content and `MOVED`/`POSSIBLE` for altered content with both old/new paths; new optional `FileChange.confidence` in contracts (additive to LLD §9.4)) |
| 2.4 | Binary + unsupported-language inventory surfaced in report counters | CT-020, FR-005/007 | PNG and `.py` fixture asserted | **DONE** (Session 11: `analysis-core` — “surfaces binary and unsupported-language change counts (CT-020)” asserts PNG → `BINARY` category, `.py` → `OTHER`, `diagnostics.counters.binaryFiles = 1`, `completeness.unsupportedFiles = 2`) |
| 2.5 | Migration file detection/classification (`V14__*.sql`, Flyway/Liquibase paths) with "review required, no semantic claim" wording | CT-061, FR-005 | Fixture asserted | **DONE** (Session 11: `analysis-core` — “classifies a Flyway migration and recommends schema review without a semantic claim (CT-061)” asserts `MIGRATION` category, deferred-semantics limitation, and finding actions containing “schema migration” and “no semantic compatibility claim”) |
| 2.6 | Private/404 anonymous message; no auth prompt | CT-053, FR-025 | Integration test with stubbed 404 | **DONE** (Session 11: `public-pr.test.ts` — “explains an anonymous 404 as public-only with a single unauthenticated request (CT-053)” asserts `REPOSITORY_NOT_FOUND_OR_PRIVATE`, “public mode” wording, exactly 1 fetch, no `Authorization` header) |
| 2.7 | 3,000-file PR boundary: truncation flag + `PR_FILE_LIST_INCOMPLETE` completeness marking | CT-010, FR-003 | Boundary test at the documented cap | **DONE** (Session 11: three-layer evidence — `github-client` 30-page/3,000-file cap test; `runtime-node` integration asserting `completeness.status = PARTIAL` + displayed limit reason at `maxFiles: 1`; `analysis-core` unit with `fileListIncomplete`; display asserted in markdown “## Completeness limits” and the web live coverage panel. `analyzePublicPullRequest` no longer throws `PR_FILE_LIST_INCOMPLETE` — it reports partial per LLD L1403; CLI exit-4 dead branch removed) |
| 2.8 | Submodule gitlink in ZIP marked as reference, not content (completes CT-017) | CT-017, FR-004 | Test asserted | **DONE** (Session 11: `runtime-browser` — “marks an LFS pointer and a submodule gitlink as not hydrated in both snapshots with no false source content” patches central-directory external attributes to mode 0160000 and asserts `submodule_not_hydrated` + `lfs_pointer_not_hydrated` for both SHAs) |
| 2.9 | Rate-limit (403/429) no-retry with reset display, bounded 5xx retry with backoff+jitter, 422 handling | CT-059, FR-032, LLD §7.7 | Stubbed responses assert retry counts and displayed reset time | **DONE** (Session 11: `github-client` 4 tests — 403 rate limit: 1 fetch, no sleep, reset ISO time in message; 503 ×2 then success with `sleep` = [500, 1500] ms jittered at `random() = 0.5`; persistent 5xx bounded at 3 fetches; 422 → `GITHUB_API_ERROR` “instead of retrying” + retry-after. `runtime-node` archive: single 502/503 retry only, 404 never retried) |
| 2.10 | Validate and tune browser caps against a benchmark fixture (15 MiB / 20k entries / 1,500 files / 20 MiB / 512 KiB / 100 files) | NFR-002/004 | Documented measured justification or adjusted numbers in docs (still no performance *claims* without measurements) | **DONE** (Session 11: `docs/performance-benchmark.md` records single-run parse-only measurements on a named machine for all six caps — 15 MiB+1 rejected 5 ms; 20,000 entries 321 ms / 20,001 rejected 4 ms; 1,500 files 207 ms / 1,501 rejected 198 ms; 20 MiB text 1,662 ms / +1 file 1,618 ms; 512 KiB+1 skipped 0 ms; browser 100-file cap asserted behaviorally — caps unchanged, no performance claims; one fixture rework recorded) |

Gate: all CT in FR-001–005 = `Pass`. **Status: MET in Session 11** — CT-001–020 and CT-061 are all
`Pass` (CT-018 upgraded alongside the Stage 2 set: its “added/removed together” gap was closed by
“classifies added and deleted files together in one snapshot pair (CT-018)”). Strict CT pass rate
after Stage 2: **52 Pass / 10 Partial / 3 Unverified (80.0%)**.

---

## 5. Stage 3 — Parsing/graph completeness (Workstream B: 68% → 95%)

| Task | Work | CT / FR targets | Definition of done | Status |
|---|---|---|---|---|
| 3.1 | Ambiguous overload candidate-set evidence (no fabricated `CALLS` target, evidence emitted) | CT-025, FR-011 | Upgrade from `Partial` with a named test | **DONE** (Session 12: `analysis-core` — “emits candidate-set UNKNOWN evidence for overloads and unresolved runtime receivers with no sole Confirmed target (CT-025)” asserts zero `CALLS` edges; overload call and non-`this`/`super` receiver call each produce `UNRESOLVED`/`UNKNOWN` edges with `AST_CALL` evidence, line provenance and candidate-set limitations. Non-`this`/`super` receivers are never silently skipped) |
| 3.2 | Two-child Maven multi-module fixture with source-line provenance | CT-028, FR-013 | Second child module asserted | **DONE** (Session 12: “declares both child modules from a two-module pom with per-line source provenance (CT-028)” asserts the root and both `MODULE:modules/api`/`MODULE:modules/worker` nodes, two `maven-pom-modules` edges with `MANIFEST` evidence at lines 3 and 4, and per-module file containment) |
| 3.3 | `.changetrace.yml` service/module precedence over directory heuristics; Compose service declarations | FR-013, LLD §8.2 | Config-explicit mapping wins; Compose nodes labelled with `detectionMethod` | **DONE** (Session 12: `buildRepositoryBoundaryGraph` applies config → Maven → Compose → directory-heuristic precedence; every SERVICE/MODULE node carries `detectionMethod` (`explicit-config`, `maven-pom-modules`, `docker-compose`, `directory-heuristic`); config roots matched against snapshot files; unmatched roots become `diagnostics.warnings`; tests — “lets explicit .changetrace.yml service mapping win over the directory heuristic…” and “declares docker-compose services with detectionMethod and build-context containment…” show no duplicate heuristic edge and disclosed Compose limitations) |
| 3.4 | Graph property tests: every reverse path follows incoming edges, no repeated node, depth bound honored, deterministic ordering, no Confirmed edge inferred from Possible | LLD §22.4, NFR-015 | Property suite (fast-check) green in CI | **DONE** (Session 12: `fast-check` 4.11.0 added; `src/graph-properties.test.ts` — four seeded properties: incoming-edge chain, no repeated node, confidence never better than the weakest edge, deterministic sorted output, depth/per-seed budget with truncation. One test bug was found and recorded: `maxPaths` does not exist as an option (`maxPathsPerSeed`), so the budget silently defaulted to 100; fixed to exercise the real bound) |
| 3.5 | Resolver breadth: re-exports, alias/`tsconfig paths` hints, nested/`index.*` resolution, Java static imports and qualified type imports | FR-008–011 | Golden fixtures pass; unresolved cases stay `UNKNOWN` | **DONE** (Session 12: parser records `reExport` bindings and Java `staticImport`; resolver reads bounded JSONC `compilerOptions.baseUrl`/`paths` from snapshot tsconfig files with scoped aliases, follows re-export chains and nested `index.*`, resolves Java static/qualified type imports to the declaring file. Tests cover re-export chain + call resolution, tsconfig alias + index fallback, Java static/qualified imports with qualified receiver call staying `UNKNOWN`, and an unmatched alias staying `UNKNOWN` with no fabricated target) |
| 3.6 | Symbol-level change classification (`SYMBOL_ADDED/REMOVED/SIGNATURE_CHANGED/…`, `SYMBOL_MAPPING_UNRESOLVED` fallback) | LLD §9.3 | Unit tests for each status | **DONE** (Session 12: `compareParsedDeclarations` emits `SYMBOL_ADDED`, `SYMBOL_REMOVED`, `SIGNATURE_CHANGED`, `VISIBILITY_CHANGED`, `TYPE_CHANGED`, `ANNOTATION_CHANGED`, `BODY_CHANGED`, `DECLARATION_CHANGED`, `UNKNOWN_SYMBOL_DIFF`; parse-incomplete files emit `SYMBOL_MAPPING_UNRESOLVED` (UNKNOWN). Parser adds `declaredType`, whitespace-normalized `bodyHash`, `declarationHash`; body/header hashing ignores formatting/line shifts outside strings. A named test covers every status, formatting-only no-op, and ambiguous overloads. Field name extraction for primitive Java fields was fixed as part of the work) |
| 3.7 | Seed handling for deleted/renamed symbols traced against the baseline graph | FR-005/012 | Test proves deleted-symbol dependents are reported with base evidence | **DONE** (Session 12: removed symbols seed the baseline graph; added/re-signatured symbols seed head; deleted/renamed files seed base file + base declarations. Test — “seeds deleted symbols and deleted files against the baseline graph with base evidence (Stage 3.7)” — asserts the removed-symbol caller path and deleted-file import dependent both carry base-snapshot `AST_CALL`/`AST_IMPORT` evidence) |

Gate: all CT in FR-006–013 = `Pass`; graph property suite exists. **Status: MET in Session 12** —
CT-025 and CT-028 are upgraded to `Pass`; the remaining Stage 3 FR rows stay `Partial` only where later
stages own the evidence (contract/migration breadth), and the property suite is green (140 tests total after Stage 4).

---

## 6. Stage 4 — Contract completeness (Workstream C: 60% → 95%)

| Task | Work | CT / FR targets | Definition of done | Status |
|---|---|---|---|---|
| 4.1 | Parameter comparison rules (required/new parameter, style/explode, media-type narrowing) | FR-015, LLD §10.3 | Deterministic fixtures per rule | **DONE** (Session 13: “classifies added and made-required parameters, serialization changes and narrowed media types” asserts `OPENAPI-PARAMETER-MADE-REQUIRED`, `OPENAPI-PARAMETER-REQUIRED-ADDED`, `OPENAPI-PARAMETER-SERIALIZATION-CHANGED` (Medium), `OPENAPI-REQUEST-MEDIA-TYPE-NARROWED` and `OPENAPI-REQUEST-BODY-MADE-REQUIRED` at the stated severities) |
| 4.2 | Range/pattern/format narrowing + response status add/remove rules with stated severities | FR-015 | Fixtures match the §10.3 table exactly | **DONE** (Session 13: “narrows ranges, patterns and formats and classifies response status additions and removals” covers minimum/maximum, min/max length/items/properties, pattern, format for parameters and request properties, plus `OPENAPI-RESPONSE-STATUS-REMOVED` Medium/Probable and `OPENAPI-RESPONSE-STATUS-ADDED` Low/Possible) |
| 4.3 | Spec discovery: standard paths, build-config references, `.changetrace.yml` `apiSpecs` precedence | FR-014 | Discovery tests including unsupported/invalid docs → coverage gap, no guessing | **DONE** (Session 13: three named tests — standard path absent from the changed-file list; build-config reference via `package.json`; configured `apiSpecs` precedence including missing/non-OpenAPI warnings. A standard-path document that is not OpenAPI 3.0/3.1 now produces a `diagnostics.warnings` coverage gap instead of being silently skipped) |
| 4.4 | Provider/consumer mapping precedence: explicit config → generated-client import/endpoint constant → dependency declaration → name/path heuristic (`POSSIBLE` only) | FR-016, LLD §10.4 | Precedence test proves config beats heuristic; no evidence → "no consumer found in indexed scope" | **DONE** (Session 13: config mapping is `CONFIRMED` with detector `config-declared-consumer` and beats the heuristic; endpoint literal and dependency declaration are `PROBABLE` with distinct detectors; no match yields `UNKNOWN`, the exact “No consumer found in the indexed supported scope.” limitation and zero `CONSUMES` edges) |
| 4.5 | Cyclic local `$ref`, duplicate `operationId`, invalid YAML, version-mismatch fixtures | FR-014, LLD §22.4 | Each degrades to disclosed partial, never a fabricated finding | **DONE** (Session 13: invalid YAML and a 3.1→2.0 version mismatch return `supported: false`, no findings and the parse limitation; duplicate `operationId` values emit an ambiguity limitation and withhold generated-client mapping; a cyclic local `$ref` stays disclosed with no compatibility claim) |

Gate met (Session 13): CT-030–038 are `Pass`; the Stage 4 contract golden suite is documented in `implementation-audit.md` (Session 13) and [`codex-evidence-pack/session-records/13-stage-4-contract-completeness.md`](codex-evidence-pack/session-records/13-stage-4-contract-completeness.md).

---

## 7. Stage 5 — Verification, risk and report completeness (Workstream D: 68% → 95%)

| Task | Work | CT / FR targets | Definition of done | Status |
|---|---|---|---|---|
| 5.1 | Coverage revision acceptance test (base/other SHA not used as head evidence; stale/unknown excluded from risk) | CT-042, FR-017 | Test with mismatched SHA asserted | **DONE** (Session 14: existing head-SHA test plus new “keeps a report declaring an unrelated third revision out of head evidence (CT-042)” — base, foreign and revision-less reports stay `STALE`/`UNKNOWN` with zero hits and no `VERIFIED_CHANGED_LINE_COVERAGE` factor) |
| 5.2 | `config`-declared-current coverage reports (requires `.changetrace.yml` schema field + validator + tests) | FR-017 | Schema, validation and gating test | **DONE** (Session 14: `coverage.currentReports` added to `ChangeTraceConfigSchema`; a declared head-snapshot report becomes `CURRENT` with an explicit declaration limitation, a declared but missing path produces a `diagnostics.warnings` entry, and “credits a coverage report declared current by config…” asserts both plus the `-3` risk factor) |
| 5.3 | `recommendedTests` ranked list (direct symbol refs → service mapping → path convention → lexical) and test-list export | LLD §12.3 | Report field + ordering test | **DONE** (Session 14: `rankRecommendedTests` emits `rank` + `reason` by the §12.3 tier order; `renderTestList` exports rank/path/reason/confidence; Markdown gains “Recommended tests” and “Tests executed”; tests assert direct → service → path ordering and the empty-execution wording) |
| 5.4 | Golden report round-trips: committed fixture report files validated against the exported JSON Schema; Markdown snapshot without source excerpts | CT-046/047, NFR-015 | Golden files exist in `fixtures/` and are CI-checked | **DONE** (Session 14: `packages/reporting/fixtures/report.v1.json` is schema-parsed, checked against exported `AnalysisReportJsonSchema` and re-serialized byte-for-byte; `report.v1.md` is a CI file snapshot asserted to exclude source excerpts and `excerptHash`) |
| 5.5 | Report schema completeness vs LLD §16.2 (`recommendedTests`, `testsExecuted: []`, diagnostics counters, `completeness.truncations`) | FR-020 | Schema + serializer tests | **DONE** (Session 14: contracts add `recommendedTests` and `testsExecuted` constrained to an empty array; exported JSON Schema envelope requires all top-level members; the golden test asserts the parsed key set equals `required`, `testsExecuted` is `[]`, and ranks are sequential) |
| 5.6 | Risk rule-table parity with §13.1 (per-factor caps, coverage subtraction gating, 0–100 clamp, four recommendations) | CT-043–045 | Rule-mutation tests | **DONE** (Session 14: “matches the LLD 13.1 per-factor caps, coverage subtraction gate and four recommendations” asserts every cap, the low clamp with `-10` coverage subtraction, omission without hits, and all four recommendation states) |

Gate met (Session 14): CT-039–047 are `Pass`; `packages/reporting/fixtures/report.v1.json` and `report.v1.md` are committed and CI-checked.

---

## 8. Stage 6 — Web UI completeness (Workstream E: 45% → 95%) — largest remaining block

Depends on decision 0.4 (adopt specified libraries vs ADR-0002 deviation).

| Task | Work | CT / FR targets | Definition of done | Status |
|---|---|---|---|---|
| 6.1 | Routing: `/analyze`, `/analysis/{local-id}`, sample routes with SPA fallback; deep-link + refresh works | FR-021/024, LLD §14.1 | E2E deep-link test passes | **PENDING** |
| 6.2 | Interactive impact graph for **live and sample** reports: node select, path highlight, filters (type/confidence/depth/severity), search, zoom/fit, direction arrows, legend, aggregation above 5,000 nodes | FR-021, LLD §14.3–14.4 | Selected affected node traces back to changed source with evidence | **PENDING** |
| 6.3 | Accessible synchronized list/table alternate + keyboard operation + screen-reader announcements | CT-048, NFR-011 | Keyboard-only path to any node/edge evidence; manual a11y checklist recorded | **PENDING** |
| 6.4 | Real diff viewer: base/head hunk rendering with line navigation, lazy-loaded; file-level fallback when patch absent; symbol summary | FR-022, CT-049 | Patch-present and patch-absent E2E | **PENDING** |
| 6.5 | Evidence drawer: path, range, SHA, detector, confidence, limitations, copy, trace-path action; stale-evidence wording | FR-023, CT-050 | Acceptance check recorded | **PENDING** |
| 6.6 | Validation summary screen (repo visibility, PR state, SHAs, file count, fork badge, rate-limit state) before download | LLD §14.2 | Screen implemented + test | **PENDING** |
| 6.7 | Capabilities/About screen: supported/unsupported matrix, limits, confidence semantics, retention/privacy, CLI quickstart | FR-030, CT-064 | Java/TS supported with boundaries; Python/AsyncAPI marked unsupported with reason and version | **PENDING** |
| 6.8 | History/cache screen (opt-in, clear, open, remove) with quota errors non-blocking | FR-026 | Implemented + tests from Stage 8 | **PENDING** |
| 6.9 | Cancellation through every phase (download, extract, parse, graph, serialize) with `ANALYSIS_CANCELLED` and no complete-looking report | FR-031, CT-054 | E2E cancel test passes | **PENDING** |
| 6.10 | Live-analysis failure UX: `REPOSITORY_LIMIT_EXCEEDED` with measured value + cap + exact CLI/Action command; rate-limit reset display; no fixture substitution | CT-052 (paired), FR-025 | Error states asserted in E2E | **PENDING** |
| 6.11 | Responsive <768px, no horizontal overflow at 375px, reduced motion, contrast check, focus states | NFR-011/012 | Recorded accessibility/responsive checklist | **PENDING** |
| 6.12 | Security headers/CSP finalized for actual asset sources (Worker origin, GitHub API, WASM/Worker), `pnpm audit` clean, no secrets in bundle | LLD §19.2, deployment plan §6.3 | Grep/audit evidence recorded | **PENDING** |

Gate: CT-048–054 `Pass`; NFR-011/NFR-012 evidence recorded.

---

## 9. Stage 7 — CLI and Action parity (Workstream F: 60% → 95%)

| Task | Work | CT / FR targets | Definition of done | Status |
|---|---|---|---|---|
| 7.1 | Complete CLI flag surface: `--ignore`, `--languages`, `--config` on both modes, `--no-cache`, `--cache-dir`, `--verbose`, `--max-*` bounds | FR-027, LLD §17.2 | Flag parsing + validation tests | **DONE** (Session 15: typed `parseCliOptions` validates the full flag surface; `--config` is a bounded, schema-validated snapshot-config replacement; `--ignore` is a bounded gitignore-subset file; `--languages` is a Java/TypeScript/JavaScript allow-list; `--cache-dir` enables a parsed-facts-only cache and conflicts with `--no-cache`; `--max-files`, `--max-bytes`, `--max-depth` are mode-bounded. `options.test.ts` 5 tests, CLI runner tests 11, subprocess contract tests 5.) |
| 7.2 | Exit-code matrix tests (0/1/2/3/4/5/130) incl. `--fail-on` behavior and overwrite protection | LLD §17.3 | Automated CLI subprocess tests | **DONE** (Session 15: `run.test.ts` maps 0/1/2/3/4/5/130 incl. `--fail-on critical/high`, unknown flags, analyzer codes, cancellation and a thrown value without a code; subprocess test proves existing output is preserved with exit 2 and repository limits exit 4.) |
| 7.3 | Automated local-Git changed-commit fixture test (replaces the manual smoke) | CT-056 | Named test passing with exact SHAs and output files | **DONE** (Session 15: `packages/cli/src/cli-subprocess.test.ts` creates a two-commit Git fixture, bundles the CLI with esbuild, runs it as a subprocess and asserts the exact base/head SHAs, JSON+Markdown outputs, ignore/language exclusion reasons and the opt-in cache.) |
| 7.4 | `actionlint` on all workflows in CI; sample user workflow in README pinned to full SHA | CT-057 | actionlint green; permissions audited as `contents: read`, `pull-requests: read`, no `pull_request_target` | **DONE** (Session 15: actionlint v1.7.7 reports 0 issues on all 4 workflows; `.github/workflows/ci.yml` pins the v1.7.7 download step; `scripts/check-workflows.mjs` enforces explicit permissions, no write permissions, no `pull_request_target`, action metadata inputs/outputs and full-SHA README samples; README sample pins `448a2527fa18719dd1d3912f4629658939931f18`.) |
| 7.5 | Action input/dispatch failure tests (missing `repository`/`pull-number`, invalid format/fail-on, bounds) | CT-058 | Tests passing | **DONE** (Session 15: `action/src/inputs.test.ts` covers missing repository/PR number, `0`/`1e3`, invalid format/fail-on, numeric bounds and workspace-escaping config paths; `action/src/run.test.ts` covers artifact formats, step-summary Markdown, `--fail-on` severity mapping and canonical renderer parity. No live `workflow_dispatch` run was performed.) |
| 7.6 | Action end-to-end run on a controlled public test repository producing artifact + step summary | CT-057/065 | Run URL + artifact recorded in evidence pack (requires a repo the participant controls; no dispatch from this workspace) | **PENDING** (requires a participant-controlled public repository; no Action dispatch, artifact upload or step-summary URL exists yet) |
| 7.7 | Three-runtime parity: canonicalized report equality browser ↔ CLI ↔ Action (strip `generatedAt`, durations, environment) | CT-055/065 | Parity hash recorded | **DONE** (Session 15: the shared `PARITY_FIXTURE` is analyzed by the browser E2E test, the CLI runner and the Action runner; all three canonicalize `durationsMs` to `{}` and match. Recorded canonical SHA-256 `478f8e2f947210f6f2c94003ac08d67ef13f30de4cd46e334a60dd0f5a4e19bf`. CT-065 still needs the controlled-repository execution in 7.6.) |
| 7.8 | CLI install/packaging smoke: `pnpm pack` inspection, no secrets/source maps/fixtures in tarball | Deployment plan §9.2 | Pack listing recorded | **DONE** (Session 15: `pnpm --filter @changetrace/cli pack` tarball contains only `package.json` and `dist/` (CLI bundle + four grammar WASM + runtime WASM); `files: ["dist"]` excludes `src/`, tests, `tsconfig.json`, fixtures and source maps. Listing recorded in the evidence pack.) |

Gate not yet met: CT-056 and CT-057 moved to `Pass` in Session 15, but CT-058 remains `Partial` (unit-level dispatch validation only) and CT-065 remains `Partial` (three-surface parity harness passes, but no controlled public-repository Action run with artifact/step-summary evidence) until task 7.6 executes.

---

## 10. Stage 8 — Config, cache, diagnostics, capability disclosure (Workstream G: 60% → 95%)

| Task | Work | CT / FR targets | Definition of done | Status |
|---|---|---|---|---|
| 8.1 | IndexedDB tests: engine/schema/config-key isolation, TTL expiry, quota exceeded, corrupt entry, eviction, no source blobs stored | CT-063, FR-026 | All cases green in a real browser context | **PENDING** |
| 8.2 | Diagnostics: phase timings and counters per LLD §21.1, safe correlation IDs, redaction guarantees (no owner/repo/source in logs) | FR-032 | Unit tests + log-redaction scan | **PENDING** |
| 8.3 | Versioned capability output in CLI (`--format json` style) and UI matrix bound to build version | FR-030, CT-064 | Dedicated capability test | **PENDING** |
| 8.4 | `.changetrace.yml` sample file + full schema/precedence tests (unknown keys warn, unknown roots warn, no executable content) | LLD §18 | Sample committed; validator tests pass | **PENDING** |
| 8.5 | AsyncAPI negative capability fixture: `asyncapi.yaml` change reported unsupported, never a compatibility finding | CT-062 | Fixture test | **PENDING** |

Gate: CT-059–064 `Pass`.

---

## 11. Stage 9 — Security, performance and acceptance closure (Workstream H: 55% → 100%)

| Task | Work | CT / NFR targets | Definition of done | Status |
|---|---|---|---|---|
| 9.1 | Archive adversarial/fuzz corpus: duplicate-case collisions, encoded traversal, nested bombs, malformed central directory, giant entry — bounded memory | LLD §22.4, NFR-008 | Corpus + seed id recorded in ledger | **PENDING** |
| 9.2 | Worker security suite: non-GET, bad origin, redirect off-allowlist, oversized body, upstream outage, query/`url=` override | LLD §15.3, §19 | Tests added beyond current 4 | **PENDING** |
| 9.3 | Malicious-source rendering test: script tags/prompt-injection/huge nested syntax → escaped, bounded, never executed | CT-060 | E2E/unit asserted | **PENDING** |
| 9.4 | Coverage measurement vs NFR-015 targets (≥85% graph/risk, ≥90% normalizer/archive/diff, ≥75% parser, ≥90% serializer) | NFR-015 | Coverage report attached; gaps fixed or explicitly waived with rationale | **PENDING** |
| 9.5 | Benchmark suite (small/medium/boundary/adversarial) with named machine, p50/p95 for the §4 NFR targets | NFR-001/002/003 | Measurements recorded; no claims without numbers | **PENDING** |
| 9.6 | Dependency/license audit: `pnpm audit --prod`, license inventory/NOTICE file, Dependabot config | LLD §6.3, §19.2 | Files committed; audit output recorded | **PENDING** |
| 9.7 | Live controlled public PR E2E through the browser (metadata + both archives + report, SHAs match GitHub) | CT-052 | Repository/PR/SHAs/run date recorded (no source copied) | **PENDING** |
| 9.8 | Final CT re-audit: ≥40 `Pass` and **all Critical/High `Pass`**; update both docs + pack §05 | LLD §28.15 | Recorded | **PENDING** |
| 9.9 | Mandatory release gates A–D evidence assembled | LLD §26.1 | Each gate's evidence listed and verifiable | **PENDING** |

Exit: Workstream H = 100% only when 9.1–9.8 are `DONE`.

---

## 12. Stage 10 — Deployment, distribution and release (Workstream I: 15% → 100%)

**Authorization gate:** nothing in this stage may run until the participant explicitly authorizes a
separation release task. Until then, only preparation (config review, workflow authoring, dry runs,
checklists) may be marked `DONE`.

| Task | Work | Deployment-plan ref | Definition of done | Status |
|---|---|---|---|---|
| 10.1 | Release repo hygiene: `LICENSE`, `CHANGELOG.md`, `README` capability sync, `.env.example` final values, example `.changetrace.yml`, `fixtures/` golden reports | Plan §2, §3 | Files committed | **PENDING** (preparation allowed) |
| 10.2 | Replace the three gated no-op workflows with real deploy/release pipelines (still requiring manual confirmation) | Plan §10 | Workflows authored + actionlint; **not executed** | **PENDING** |
| 10.3 | Deploy archive Worker, run the §5.3 security/acceptance checklist | Plan §5 | Live `/health`, CORS, redirect and stream checks recorded | **PENDING (authorization required)** |
| 10.4 | Deploy static app to Cloudflare Pages; `_redirects`/`_headers`/CSP verified live | Plan §6 | `*.pages.dev` URL + smoke record | **PENDING (authorization required)** |
| 10.5 | Production smoke test list (20 items) on a clean profile | Plan §11 | Checklist completed with results | **PENDING (authorization required)** |
| 10.6 | Publish CLI (`@changetrace/cli` or GitHub Releases tarball) with checksums | Plan §9 | Published artifact + verification | **PENDING (authorization required)** |
| 10.7 | Tag/publish GitHub Action `v1` after parity passes | Plan §8 | Tag + example workflow verified | **PENDING (authorization required)** |
| 10.8 | Release evidence: rollback notes, version matrix (web/CLI/Action/schema), Gate E record, final evidence-pack snapshot + `MANIFEST.sha256` | LLD §26, §28.16 | All §28 acceptance criteria demonstrably true | **PENDING** |

**Deployment status update — 15 December 2026:** the participant reports manually deploying the frontend to Pages project `changetrace` (`changetrace-3ws.pages.dev`) and Worker `changetrace-archive` (`changetrace-archive.debarshigupta47.workers.dev`) on Cloudflare Free. Read-only checks confirmed basic endpoint reachability, the built frontend's Worker URL and an allowed-origin preflight. Tasks 10.3–10.5 remain pending because the specified redirect/archive-stream/security checks, live PR analysis and full production smoke checklist have not been recorded. This later deployment does not itself change the 13 December weighted audit; see [`deployment-guide.md`](deployment-guide.md).

---

## 13. Suggested execution order and dependency notes

```
Stage 0 (governance, toolchain) ──► Stage 1 (fresh baseline evidence)
        │
        ├─► Stage 2 (ingestion)   ─┐
        ├─► Stage 3 (graph)        │─► Stage 9 (security/perf/acceptance closure)
        ├─► Stage 4 (contracts)    │        │
        ├─► Stage 5 (risk/report)  │        └─► Stage 10 (deployment — authorization gated)
        ├─► Stage 6 (UI, after 0.4)┤
        ├─► Stage 7 (CLI/Action)   │
        └─► Stage 8 (config/cache) ─┘
```

- Stages 2–8 are largely independent and can interleave; **Stage 9 must follow all of them** because
  it re-audits the whole CT suite and measures coverage/benchmarks.
- Stage 6 blocks on decision 0.4; Stage 7.6 needs a participant-controlled public test repository;
  Stage 10 needs explicit authorization.
- After **every** task: run at minimum `pnpm lint`, `pnpm typecheck`, `pnpm test` on pinned Node 24
  and apply the evidence-pack protocol in §1 before moving on.

## 14. Definition of "100%"

All of the following, simultaneously:

1. Every workstream A–I at 100% under the §0 rubric (out-of-scope items excluded as `N/A`, never as 0).
2. CT-001–CT-065 all `Pass`, or `N/A` only where the LLD itself defers the case; ≥40 meaningful
   automated cases and all Critical/High passing (LLD §28.15).
3. Release gates A–E (LLD §26.1) each have recorded evidence.
4. NFR targets measured (NFR-001/002/003/015) with attached numbers, or explicitly re-baselined
   through an ADR.
5. Deployment/distribution steps executed **under separate authorization**, with smoke results.
6. Evidence pack, `implementation-audit.md`, `implementation-status.md` and `README.md` all agree,
   `MANIFEST.sha256` regenerated, and a final provenance statement (clean/dirty status, what was
   staged/committed/pushed/deployed) recorded.

Until all six hold, the correct public statement remains: **implementation is not LLD
release-ready.**

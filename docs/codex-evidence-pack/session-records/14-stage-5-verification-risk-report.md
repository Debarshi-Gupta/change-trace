# Session Record 14 — Stage 5 verification, risk and report completeness

Date: 9 December 2026 (Asia/Kolkata)
Prompt: continued under [`12-proceed-with-execution.md`](../prompts/12-proceed-with-execution.md) (SHA-256 `514B29E61C0DBC08BBBFDD26BB9248E1542FFAE3BBE128C15D217D870674B281`) — no new participant prompt was supplied for this stage
Agent / model / mode: **Codex**, **GPT 6 Luna**, **High** reasoning mode (participant-reported; not telemetry-verified)
Authoritative specification: [`docs/changetrace-lld.md`](../../changetrace-lld.md) SHA-256 `35927063D230A301DF2330EE439EECE972EBE59458CA119E483F1B5C2029A3E7`
Roadmap: [`docs/implementation-plan.md`](../../implementation-plan.md) v1.0, Stage 5 (tasks 5.1–5.6)

## Starting state and objective

HEAD `448a2527fa18719dd1d3912f4629658939931f18`, branch `main`, equal to `origin/main`; Session 09–13 changes present and unstaged. Objective: execute roadmap **Stage 5 (Verification, risk and report completeness, Workstream D 72% → 95%)** — coverage revision gating, config-declared-current reports, ranked `recommendedTests` plus test-list export, golden report round-trips against the exported JSON Schema, LLD §16.2 report completeness, and risk rule-table parity, then run full validation and refresh all status/evidence documentation. No deployment, publication, staging, commit, push, tag, release or PR was authorized or performed.

## Tasks 5.1–5.6 (all DONE)

| Task | What was implemented | Named evidence (all green, Node v24.23.0) |
|---|---|---|
| 5.1 Coverage revision acceptance | `collectCoverageEvidence` still credits line hits only when a report declares the exact head SHA. Added an unrelated third-SHA fixture on top of the existing base-SHA and unknown-report cases; every mismatched report stays `STALE` with zero hits and no `VERIFIED_CHANGED_LINE_COVERAGE` contribution | “keeps a report declaring an unrelated third revision out of head evidence (CT-042)”; existing “counts coverage line hits only for an exact head-SHA revision…” and “omits the verified-coverage risk factor…” |
| 5.2 Config-declared-current coverage | `.changetrace.yml` now accepts `coverage.currentReports` (repository-relative paths, schema-validated). A matching head-snapshot report is `CURRENT` by declaration, the limitation says so, and a declared path that is absent from the head snapshot produces a disclosed `diagnostics.warnings` entry instead of silent credit | “credits a coverage report declared current by config and discloses a missing declared path (FR-017)” |
| 5.3 `recommendedTests` ranking + export | `rankRecommendedTests` orders candidates by LLD §12.3 signal tier: direct symbol reference → service mapping → path convention → lexical fallback, with a stable `rank` and `reason`. `renderTestList` exports a tab-separated list (rank, path, reason, confidence); Markdown gains “Recommended tests” and “Tests executed” sections | “ranks recommended tests by direct symbol, service mapping, path convention and lexical order (FR-017)”; reporting “renders the ranked recommended tests and an explicit zero-execution section” |
| 5.4 Golden report round-trips | Committed `packages/reporting/fixtures/report.v1.json` and `report.v1.md`. The JSON fixture is parsed by `AnalysisReportSchema`, checked against the exported `AnalysisReportJsonSchema` envelope, and must re-serialize byte-for-byte; the Markdown file-snapshot is compared in CI and asserts no source excerpts/hashes | “validates the committed golden JSON report against the exported schema and round-trips it”; “matches the committed Markdown golden report without source excerpts” |
| 5.5 Report completeness vs LLD §16.2 | Contracts add `recommendedTests` (ranked, reason-bearing) and `testsExecuted` (schema-constrained to `[]`). The report envelope now requires both alongside `diagnostics.counters` and `completeness.truncations`; an exported JSON Schema envelope fixes the top-level member set and closed-envelope rule | Golden JSON test asserts the parsed key set equals `AnalysisReportJsonSchema.required`, `testsExecuted` is `[]`, and recommended ranks are `[1, 2]` |
| 5.6 Risk rule parity | Added a rule-mutation test covering every §13.1 cap: confirmed/probable breaking contracts, confirmed/probable consumers, depth, no-test gap, candidate-without-execution, configuration, unsupported region, parser error, and coverage subtraction. Asserts the `[0,100]` clamp, the coverage gate (no hits ⇒ no subtraction), and all four recommendations | “matches the LLD 13.1 per-factor caps, coverage subtraction gate and four recommendations” |

## Stage 5 gate (DONE — met)

Gate: **CT-039–047 all `Pass`; golden files committed.** All nine CTs were already `Pass`; Stage 5 re-verified the verification/risk/report path with seven new tests and committed the golden corpus. The CT matrix therefore stays **54 Pass / 8 Partial / 3 Unverified (83.1% strict)** — no case was upgraded without new executed evidence. Remaining Partial CTs (048, 054, 056, 058, 060, 062, 063, 064) and Unverified CTs (052, 057, 065) belong to later stages or external runs.

Workstream **D 72% → 95%**: the report now distinguishes candidate, recommended and not-executed tests, credits coverage only for verified/declared-current revisions, and is locked by golden fixtures. D stops at 95 rather than 100 because live test execution, imported CI results and empirical risk calibration are explicitly out of scope (LLD §12.4, §13).

## Rework recorded (not hidden)

1. **Golden JSON authored with JavaScript expressions (task 5.4, first test run failed).** The fixture contained `"0".repeat(64)` / `"1".repeat(64)` literals, which are invalid JSON. They were replaced with the actual 64-character hex digests; the test and schema were unchanged.
2. **Coverage fixture used the wrong changed line (task 5.2, first test run failed).** The declared-current fixture asserted a hit on line 4 while the hunk parser correctly marked the inserted first line as line 1; the fixture LCOV record was corrected to `DA:1,5`. No production rule changed.

## Validation (all exit 0, Node v24.23.0 / pnpm 10.34.9)

| Command | Result |
|---|---|
| `pnpm --filter @changetrace/analysis-core typecheck` / `test` | Pass; **69/69** (65 unit + 4 properties; was 65) |
| `pnpm --filter @changetrace/reporting typecheck` / `test` | Pass; **8/8** (was 5) |
| `pnpm lint` | Pass, no errors/warnings |
| `pnpm typecheck` | Pass, all 11 projects |
| `pnpm test` | Pass, **147 tests / 17 files** (was 140/17) |
| `pnpm test:e2e` | Pass on first run: **3/3 Chromium in 23.8 s** |
| `pnpm build` | Pass; web bundle, Action bundle regenerated, Worker `--dry-run` |

## Status changes

None at the CT level. **54 Pass / 8 Partial / 3 Unverified (83.1% strict)** remains. Rubric: D 72→95 → **≈77% complete / ≈23% pending** (weighted cross-check 77.4%). Only `DONE` Stage 5 tasks moved the estimate; the implementation estimate is reported separately from the strict CT pass rate.

## Decisions

- **Declaration must be explicit and path-scoped.** `coverage.currentReports` names the exact head-snapshot artifact; it is not a repo-wide “trust all coverage” switch. The `CURRENT` limitation states the declaration, so a reader can tell SHA-verified from config-declared evidence.
- **Missing declared paths are warnings, never silent.** A declaration that cannot be honoured produces a `diagnostics.warnings` entry and no credit, consistent with Stage 4 contract discovery.
- **`recommendedTests` is a deterministic ordering, not a new confidence claim.** It reuses candidate association evidence and adds `rank`/`reason`; no test is said to pass or cover behavior.
- **`testsExecuted` is schema-constrained empty.** The LLD requires the distinction; an empty typed array prevents a surface from implying execution.
- **The exported JSON Schema is an envelope.** It fixes the closed top-level member set and types; nested validation remains `AnalysisReportSchema`, documented in the schema description, so the two cannot silently diverge at the envelope level.
- **Risk parity is proven by mutation tests.** Existing caps were already implemented; the new test asserts each cap, the low clamp and the coverage gate rather than changing weights.

## End state

Working tree only; nothing staged, committed, pushed, tagged, released, published or deployed. Next roadmap stage: **Stage 6 (Web UI completeness, Workstream E 50% → 95%)**, which remains blocked on the unanswered Stage 0.4 stack decision; Stage 7 (CLI/Action) can proceed independently.

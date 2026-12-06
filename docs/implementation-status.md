# Implementation status

This status reflects the code and validation run in the current working tree. A passing build or unit test does not imply that an LLD acceptance case is complete. The individually mapped CT-001–CT-065 statuses and evidence are in [`implementation-audit.md`](implementation-audit.md).

## Implemented paths

- Public GitHub repository/PR normalization, metadata resolution, exact immutable base/head SHAs, paginated changed-file metadata, fork head repository selection, and bounded archive retrieval/extraction.
- Shared Java, TypeScript, TSX, and JavaScript Tree-sitter WASM parsing in browser and Node runtimes. Syntax declarations, imports, selected references, source ranges, parser diagnostics, and parser versions are included in report generation.
- Deterministic file/declaration graph, unique local TypeScript imports, explicit Java package imports, limited inheritance/implementation links, reverse impact traversal, evidence provenance, and cautious test convention discovery.
- Bounded OpenAPI same-document comparison for removed response properties, required request properties, response property type/enum changes, optional response additions, enum additions, operation-level authentication tightening, and explicit limitations for unresolved external references.
- Bounded LCOV/JaCoCo artifact capture with explicit head-revision gating, changed-line evidence, and risk deductions only for matching head SHA reports.
- Versioned Zod report contracts, deterministic JSON/Markdown serialization, risk heuristic, actual snapshot-derived browser worker analysis, labelled offline sample, browser/Node parity fixture, and live report impact/changes/contracts/tests/risk sections.
- Declarative `.changetrace.yml` Zod validation and JSON Schema, CLI public-PR mode/capabilities/config validation, Node 24 GitHub Action input checks, read-only archive Worker, and CI E2E step.

## LLD requirement status

| Requirements | Status | Notes |
|---|---|---|
| FR-001–005 (P0 input, PR metadata, file list, snapshots, classification) | Partial | Closed/merged state, missing fork-head errors and three-page changed-file pagination now have direct fixtures; archive streaming/base-head integration and broader inventory boundaries remain. |
| FR-006–007 (P0 indexing/language inventory) | Partial | Bounded syntax inventory exists; manifest/service/module precedence, generated-file handling, and full inventory metadata are incomplete. |
| FR-008–009 (P0 Java/TS/JS syntax) | Partial | Grammar parsing, ranges, imports, declarations and dynamic-import uncertainty are tested; extraction and symbol semantics are not full LLD coverage. |
| FR-010–012 (P0 graph/resolution/impact) | Partial | Reverse impact now follows head graph edges while the union report retains base evidence; traversal depth/path truncation is explicit in completeness and diagnostics. Unresolved/ambiguous imports, inheritance links and calls now appear as UNKNOWN edges with source evidence. Broad resolution and additional graph-boundary cases remain. |
| FR-013 (P0 service/module discovery) | Partial | Maven module nodes and heuristic `services/*`, `apps/*`, and `packages/*` groupings now appear in the graph; explicit config precedence and Compose discovery remain incomplete. |
| FR-014–016 (P1 OpenAPI and consumer mapping) | Partial | Exact imported operationId calls now map to source declarations with AST evidence, API operation nodes and impact paths; name/path-only matches remain `POSSIBLE`. Added JSON/YAML 3.0/3.1 fixtures, removed-status and request type/enum/nullability narrowing, and response nullability/format cases. Config precedence, parameter comparisons, broader range/format rules and multi-file refs remain incomplete. |
| FR-017–018 (P1 test/verification mapping) | Partial | Java JUnit and TS Vitest candidates now link to uniquely resolved direct imports with AST evidence and `TESTS` graph edges; convention matches retain lower confidence. Missing-test wording is scoped to indexed content. Bounded LCOV/JaCoCo changed-line coverage is used only when explicit revision SHA matches head; config-declared-current reports remain unsupported. |
| FR-019–020 (P1 risk/reports) | Partial | Risk now consumes contract consumers, head impact, indexed-scope gaps, unsupported changed areas and revision-verified coverage; Markdown includes coverage status alongside findings, contracts, paths, tests, gaps, risk and evidence without source excerpts. Broader golden/schema round trips remain. |
| FR-021–023 (P0 graph/diff/findings UX) | Partial | Live graph edges have keyboard-operable selection and exact evidence details. The changes view renders bounded ephemeral PR patch hunks and provides a metadata-only fallback when absent; base/head source navigation, path highlighting, and full accessibility/mobile audit remain incomplete. |
| FR-024 (P0 offline sample) | Implemented | Synthetic precomputed sample is labelled and tested with browser offline after the app loads. |
| FR-025 (P0 live analysis) | Partial | Actual GitHub metadata and base/head snapshots feed the browser worker when configured; no real unknown public PR has been exercised in this task. |
| FR-026 (P1 analysis cache) | Partial | Opt-in browser-local IndexedDB stores validated reports only, keyed by repository, PR, base/head SHAs, default-config fingerprint, schema, engine and grammar versions; seven-day TTL, 10-report/100 MiB eviction, disable/clear and unavailable/quota fallback exist. Direct quota/corruption/version-rotation browser tests remain incomplete. |
| FR-027 (P1 CLI) | Partial | Public PR and local immutable base/head modes, config validation, capabilities, exclusive report output and AbortSignal/SIGINT/SIGTERM handling exist; config/ignore/language parity, CLI cache, richer exit-code coverage and automated changed-commit acceptance remain incomplete. |
| FR-028 (P1 Action) | Partial | Node 24 Action input contract, report output/summary path, PR number resolution, and bundled parser assets exist; no end-to-end Action or three-runtime integration test. |
| FR-029 (P0 report downloads) | Implemented | JSON and Markdown paths are present and validated by shared reporting tests. |
| FR-030 (P0 capability disclosure) | Partial | CLI and live UI disclose supported syntax and unsupported Python/AsyncAPI; no dedicated complete capability matrix or version-bound reasons. |
| FR-031 (P0 cancellation) | Partial | Browser abort terminates the worker and archive requests; cancellation at every phase and Node CLI AbortSignal behavior are not acceptance-tested. |
| FR-032 (P1 diagnostics) | Partial | Phase progress, duration/counters/warnings, and sanitized UI/CLI/Action errors exist; correlation IDs and redaction/rate-limit acceptance coverage are incomplete. |
| FR-033 (P2 optional private GitHub access) | Deferred by LLD | Not in public MVP. |
| FR-034 (P3 optional runtime evidence) | Deferred by LLD | Not in initial scope. |

## Validation snapshot — 2026-12-06

- Node `v24.22.1` (runtime selected from the Codex bundled Node installation); pnpm `10.34.9`. The system-default Node was `v26.14.0` and was not used for project commands. Java is not required by the selected LLD.
- `pnpm install --frozen-lockfile`: first sandbox attempt failed with an `EPERM` workspace-state symlink error; elevated rerun completed, lockfile was already up to date, exit 0.
- `pnpm lint`: passed, exit 0.
- `pnpm typecheck`: passed across workspace packages, exit 0.
- `pnpm test`: passed, exit 0; 83 workspace tests, including 32 analysis-core, 6 runtime-browser, 14 GitHub-client and 4 reporting tests.
- `pnpm test:e2e`: sandbox invocation stalled after Vite startup. Elevated `pnpm --filter @changetrace/web exec playwright test --reporter=line --timeout=15000` passed all 3 Chromium tests in 27.6 seconds.
- `pnpm build`: passed, exit 0. Wrangler used its local `--dry-run` bundling path. Vite reports two upstream `eval` warnings from `web-tree-sitter`.
- Local CLI smoke, Action metadata/workflow lint, live GitHub ingestion, security fuzzing, benchmark measurements, and production smoke checks were not run in this task.

## Session 08 validation delta — 2026-12-06

After the implementation additions in this session, `pnpm lint`, `pnpm typecheck` and `pnpm build` passed under Node `v24.22.1`/pnpm `10.34.9`, including Worker `--dry-run` and regenerated Action bundle. Tests and E2E were not run; the acceptance status remains 39 Pass, 14 Partial, 12 Unverified from Session 07. No live PR or external Action parity was checked.

## Release and Git state

No deployment, publication, release, branch creation, staging, commit, push, or PR operation was performed. The outstanding P0/P1 work means this implementation is not LLD release-ready. The available LLD is version 1.0 (design baseline), SHA-256 `2F575E4AD54B287B91135D0F74BD48648B1B51A426457018ACD47B678A60A6B4`; it defines Tree-sitter and CT-001–CT-065. See `implementation-audit.md` for the canonical acceptance IDs and remaining verification.

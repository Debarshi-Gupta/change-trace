# Implementation status

This status reflects the code and validation run in the current working tree. A passing build or unit test does not imply that an LLD acceptance case is complete. The individually mapped CT-001–CT-065 statuses and evidence are in [`implementation-audit.md`](implementation-audit.md).

## Implemented paths

- Public GitHub repository/PR normalization, metadata resolution, exact immutable base/head SHAs, paginated changed-file metadata, fork head repository selection, and bounded archive retrieval/extraction.
- Shared Java, TypeScript, TSX, and JavaScript Tree-sitter WASM parsing in browser and Node runtimes. Syntax declarations, imports, selected references, source ranges, parser diagnostics, and parser versions are included in report generation.
- Deterministic file/declaration graph, unique local TypeScript imports, explicit Java package imports, limited inheritance/implementation links, reverse impact traversal, evidence provenance, and cautious test convention discovery.
- Bounded OpenAPI same-document comparison for removed response properties, required request properties, response property type/enum changes, and explicit limitations for unresolved external references.
- Versioned Zod report contracts, deterministic JSON/Markdown serialization, risk heuristic, actual snapshot-derived browser worker analysis, labelled offline sample, browser/Node parity fixture, and live report impact/changes/contracts/tests/risk sections.
- Declarative `.changetrace.yml` Zod validation and JSON Schema, CLI public-PR mode/capabilities/config validation, Node 24 GitHub Action input checks, read-only archive Worker, and CI E2E step.

## LLD requirement status

| Requirements | Status | Notes |
|---|---|---|
| FR-001–005 (P0 input, PR metadata, file list, snapshots, classification) | Partial | Core flows exist; rename/move confidence, some boundaries, and real GitHub PR integration cases are not complete. |
| FR-006–007 (P0 indexing/language inventory) | Partial | Bounded syntax inventory exists; manifest/service/module precedence, generated-file handling, and full inventory metadata are incomplete. |
| FR-008–009 (P0 Java/TS/JS syntax) | Partial | Grammar parsing, ranges, imports, declarations and dynamic-import uncertainty are tested; extraction and symbol semantics are not full LLD coverage. |
| FR-010–012 (P0 graph/resolution/impact) | Partial | Provenance-bearing unique import and selected inheritance links plus bounded reverse BFS exist; broad framework/call resolution is deliberately unresolved and more graph boundary cases remain untested. |
| FR-013 (P0 service/module discovery) | Partial | Maven module nodes and heuristic `services/*`, `apps/*`, and `packages/*` groupings now appear in the graph; explicit config precedence and Compose discovery remain incomplete. |
| FR-014–016 (P1 OpenAPI and consumer mapping) | Partial | Same-document OpenAPI subset is compared; external/multi-file refs, several compatibility rules, consumer-to-contract mapping, and full security/auth cases remain incomplete. |
| FR-017–018 (P1 test/verification mapping) | Partial | Convention-based candidate discovery and conservative gaps exist; import-linked JUnit/Vitest and coverage SHA association are incomplete. |
| FR-019–020 (P1 risk/reports) | Partial | Deterministic heuristic and schema-valid reports exist; full LLD factor table and report golden coverage are incomplete. |
| FR-021–023 (P0 graph/diff/findings UX) | Partial | Live graph/path data is visible in its own report section; no source diff viewer, complete evidence drawer, or full accessibility/mobile audit. |
| FR-024 (P0 offline sample) | Implemented | Synthetic precomputed sample is labelled and tested with browser offline after the app loads. |
| FR-025 (P0 live analysis) | Partial | Actual GitHub metadata and base/head snapshots feed the browser worker when configured; no real unknown public PR has been exercised in this task. |
| FR-026 (P1 analysis cache) | Missing | The supplied LLD requires a browser IndexedDB cache with revision/config/engine isolation and clear/TTL/quota behavior; none is implemented. |
| FR-027 (P1 CLI) | Partial | Public PR CLI, config validation, capabilities and output exist; local Git base/head mode, full flag parity and cancellation are missing. |
| FR-028 (P1 Action) | Partial | Node 24 Action input contract, report output/summary path, PR number resolution, and bundled parser assets exist; no end-to-end Action or three-runtime integration test. |
| FR-029 (P0 report downloads) | Implemented | JSON and Markdown paths are present and validated by shared reporting tests. |
| FR-030 (P0 capability disclosure) | Partial | CLI and live UI disclose supported syntax and unsupported Python/AsyncAPI; no dedicated complete capability matrix or version-bound reasons. |
| FR-031 (P0 cancellation) | Partial | Browser abort terminates the worker and archive requests; cancellation at every phase and Node CLI AbortSignal behavior are not acceptance-tested. |
| FR-032 (P1 diagnostics) | Partial | Phase progress, duration/counters/warnings, and sanitized UI/CLI/Action errors exist; correlation IDs and redaction/rate-limit acceptance coverage are incomplete. |
| FR-033 (P2 optional private GitHub access) | Deferred by LLD | Not in public MVP. |
| FR-034 (P3 optional runtime evidence) | Deferred by LLD | Not in initial scope. |

## Validation snapshot

- Node `v24.22.1`; pnpm `10.34.9`; no engine override.
- `pnpm typecheck`: passed.
- `pnpm test`: passed, 55 unit tests across workspace packages.
- `pnpm test:e2e`: passed, 3 Chromium tests including a browser WASM versus Node report-parity comparison.
- `pnpm lint`: passed with zero warnings in the final run.
- `pnpm build`: passed; Wrangler ran only its local `--dry-run` bundling path. Vite reports two upstream `eval` warnings from `web-tree-sitter`.
- CLI config-validation and capabilities smoke checks: passed. Live GitHub ingestion, Action execution, security fuzzing, benchmark measurements, and production smoke checks were not run.

## Release and Git state

No deployment, publication, release, branch creation, staging, commit, push, or PR operation was performed. The outstanding P0/P1 work means this implementation is not LLD release-ready. The available LLD is version 1.0 (design baseline), SHA-256 `2F575E4AD54B287B91135D0F74BD48648B1B51A426457018ACD47B678A60A6B4`; it defines Tree-sitter and CT-001–CT-065. See `implementation-audit.md` for the canonical acceptance IDs and remaining verification.

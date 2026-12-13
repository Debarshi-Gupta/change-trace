# Session Record 16 — Defect-driven remediation (correctness, contract, scale, packaging)

Date: 11 December 2026
Agent / model / mode: **OpenCode**, **DeepSeek V4.1 Flash** (participant-directed)
Authoritative specification: [`docs/changetrace-lld.md`](../../changetrace-lld.md)
Execution plan: [`docs/remediation-plan.md`](../../remediation-plan.md) v2.0
Starting HEAD: `448a2527fa18719dd1d3912f4629658939931f18` (branch `main`, equal to `origin/main`)

## Scope

Implemented the unblocked correctness packages of the remediation plan: snapshot/local-diff integrity, parse budget disclosure, derived completeness and service counts, OpenAPI spec-scoped identity, bounded migration classification, config dispositions, Action dispatch/dist reproducibility, graph caps, and diagnostics correlation. No deployment, publication, release, tag, push, commit or command from an analyzed repository was performed.

## Work completed in this record

| Plan tasks | What is now verifiable |
|---|---|
| 1.1–1.7 | Oversized local blobs are sized with `git cat-file --batch-check` and never parsed as empty; `source_file_too_large` is disclosed. Local diffs use real `--numstat` counts and bounded patches; `PATCH_CAP` is disclosed. A real local-mode LCOV fixture credits the changed line and the −3 risk factor. |
| 2.1–2.6 | Both parser adapters return `{ parsed, candidates, skippedByCap }`, prioritise changed files before the cap, and feed `PARSE_CAP` plus diagnostics counters. A 10,000-file Node parse benchmark completes in 1,726 ms with zero omissions. |
| 3.1–3.4, 3.7 | `deriveCompletenessStatus` has an eight-case truth table. `impactedServices` comes from boundary `CONTAINS` edges (two-service and zero-service tests). Truncation codes are built by `buildTruncations` and tested for `PARSE_CAP`, `PATCH_CAP`, `IMPACT_DEPTH`, `GRAPH_CAP`, `FILE_LIST_CAP` and runtime extras. Markdown and JSON agree on the service count. |
| 4.1–4.6 | OpenAPI findings and `API_OPERATION` nodes include the spec path; `changedNodeIds` and impact paths are per finding; ADR-0003 records the migration. |
| 5.1–5.5 | Table-driven migration tests cover destructive, uncertain, safe, commented, string-literal and unsupported-dialect SQL. Findings and risk factors agree (+20 DESTRUCTIVE/CONFIRMED, +8 UNCERTAIN/PROBABLE); no dialect semantics or data-loss claim is made. |
| 6.1, 6.5, 6.7 | ADR-0005 lists applied versus rejected fields. Validated-but-unapplied fields emit named warnings; runtime flags stay authoritative. |
| 7.1–7.3, 7.6–7.8 | Manual dispatch never falls back to `GITHUB_REPOSITORY`; README sample permissions are linted; `pnpm build:action` plus `scripts/check-action-dist.mjs` verify a fresh build byte-for-byte; `config validate` and the fail-on matrix are tested. |
| 9.1–9.2, 9.4 | `boundGraph` is a testable deterministic cap at 15,000 nodes / 60,000 edges with a boundary test; the total traversal path cap and all NFR-002 archive caps have tests. |
| 10.1, 10.4 | A supplied correlation ID is echoed, a generated one is stable per run, and the parity normalizer strips it together with durations. |

## Rework recorded

1. The parity hash moved as report fields changed; it was updated only after the final normalizer change. Current canonical SHA-256: `bd843cdc9c8b25af599f4b0748044572a3c67f0f84298b02ce60f4cdbc0d1011`.
2. A local LCOV fixture initially asserted the patch body in the report; reports deliberately exclude source excerpts, so the assertion now checks `patchAvailable` and the credited coverage line instead.
3. The graph cap was originally inline; it was extracted to `boundGraph` so the 15,001/60,001 boundary can be tested without a 15,000-file fixture.
4. The Windows Action-dist check could not spawn `esbuild.CMD` directly; it now resolves the esbuild JavaScript entry and runs it with `process.execPath`.

## Validation (all exit 0, Node v24.23.0 / pnpm 10.34.9)

| Command | Result |
|---|---|
| `pnpm lint` | Pass; workflow invariants include README sample `contents: read`, no `pull_request_target`, full-SHA pins |
| `pnpm typecheck` | Pass; 11 projects |
| `pnpm test` | Pass; **224 tests / 24 files** (analysis-core 103, reporting 9, runtime-node 26, cli 21, action 11, web 11) |
| `pnpm test:e2e` | Pass; **3/3 Chromium** (last recorded run 17.8 s) |
| `pnpm build` | Pass; web, CLI, Action bundle, Worker dry-run |
| `pnpm build:action` | Pass; two builds produce identical SHA-256 for all 6 dist files |
| `pnpm verify` | Pass; lint + typecheck + test + fresh-build dist check |
| `node scripts/check-action-dist.mjs` | Pass; 6 files match a fresh build |

## Status

Remediation plan: **41 DONE / 13 PARTIAL / 35 PENDING** (remaining blocked rows excluded). The strict CT matrix was not re-tallied and remains at the 10 December baseline **57 Pass / 7 Partial / 1 Unverified (87.7%)**. Production readiness remains **No**: WP-8 UI work is blocked on the ADR-0002 stack decision, external-repository evidence (CT-052/058/065) needs a participant-controlled repository, and WP-12 release work needs explicit authorization. Nothing was committed, pushed, deployed, published, tagged or released.

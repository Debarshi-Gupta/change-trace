# 03 — Observable Codex Decision Log

This log captures decisions explicitly described in Codex responses or directly observable from the reported implementation behavior. It is not a hidden chain-of-thought transcript.

| ID | Decision / issue | Observable rationale reported by Codex | Implementation consequence | Evidence / validation | Assessment |
|---|---|---|---|---|---|
| ADR-E01 | Preserve modular monorepo and shared analysis core | Existing project already contained separate contracts, analysis core, GitHub client, runtimes, CLI, Action, web and reporting packages; duplicating analysis logic would undermine parity. | Browser, Node and Action use a common snapshot-analysis path. | Browser/Node canonical report parity test reported passing. | Aligned with LLD |
| ADR-E02 | Use Tree-sitter WASM for supported language syntax | Selected LLD v1.0 explicitly specifies Tree-sitter WASM, not JavaParser or TS Compiler API. | Java, TypeScript, TSX and JavaScript parser adapter package. | Parser smoke and tests; coverage of all grammar constructs remains incomplete. | Aligned with LLD |
| ADR-E03 | Keep graph relationships conservative | A local import is resolved only where the target is unique; ambiguous imports/overloads are not assigned fabricated targets. | Unresolved references remain diagnostics/unknown; unique local call matches can create `CALLS` edges. | Source graph and index tests added; symbol-resolution coverage remains incomplete. | Correct safety posture |
| ADR-E04 | Include both base and head dependency evidence | A removed import or relation in head may still be important to explain the change; retaining only head edges loses deletion evidence. | Graph builder retains evidence and dependency edges from both snapshots. | Graph tests added according to Codex. | Aligned with change-impact semantics |
| ADR-E05 | Add module/service nodes with explicit confidence | Maven module declarations provide direct manifest evidence; directory naming is a heuristic and must not look confirmed. | Maven module nodes carry provenance; path-based groupings are marked heuristic/probable. | Tests and implementation status updated. | Correct confidence labeling |
| ADR-E06 | Resolve OpenAPI `$ref` locally only | Fetching remote refs would introduce network/SSRF risk and non-determinism; malformed/missing refs and cycles should degrade to partial diagnostics. | External refs are blocked; missing pointers, cycles and depth limits are handled. | Tests expanded; broader compatibility and consumer mapping still pending. | Correct security boundary |
| ADR-E07 | Suppress invalid symbol comparison when parse is incomplete | A parse failure can make a base/head symbol comparison misleading. | Comparison withheld and report marked partial rather than inventing changes. | Source analysis tests/diagnostics. | Correct uncertainty behavior |
| ADR-E08 | Local CLI should read Git objects without checkout | `git checkout` mutates worktree; filters/hooks/builds could execute or alter repository state. Reading trees/blobs by immutable commit SHA is safer and reproducible. | Argument-array Git process calls; resolve refs to SHAs; read trees/blobs; skip symlinks/submodules; exclude uncommitted worktree changes. | Six runtime-node tests and `HEAD^`→`HEAD` CLI smoke reported passing. | Strong LLD/security alignment |
| ADR-E09 | Avoid report overwrite with atomic/exclusive output | Windows denied hard-link publication in the workspace; output must still refuse overwrites and avoid partial reports. | Changed to exclusive-create reservation + same-directory temp file + rename. | Windows CLI smoke reported success. | Environment-specific fix |
| ADR-E10 | Cache reports, not source blobs; make opt-in | Persisting source increases privacy risk. Browser cache should be user-local, revision/version isolated, bounded and clearable. LLD specifies opt-in cache and no source retention by default. | IndexedDB stores validated report metadata; keyed by repo/SHA/config/schema/engine/grammar, 7-day expiry, 10 reports/100 MiB bounds, opt-in and clear action. | Unit coverage reported; quota/corruption/cache-hit E2E still Partial. | Aligned with privacy design |
| ADR-E11 | Treat test timeout as harness contention, then raise local Git test timeout | Local Git startup exceeded Vitest's 5-second default under workspace load; a 20-second test timeout was chosen rather than weakening assertions. | Runtime-node test timeout adjusted. | Serial rerun was started, but final result was not reported due usage limit. | Pending final verification |
| ADR-E12 | Keep deployment disabled and do not publish | User expressly limited task to implementation and later manual commit/push. | No Pages/Worker deploy, npm publish, GitHub release, staging, commit or push. | Repeated Codex statements; latest turn cut off before final Git summary. | Required constraint |

## Important correction to earlier prompt guidance

One earlier continuation prompt incorrectly described an alternate LLD version and JavaParser/TypeScript Compiler API. Codex correctly rejected that deviation after checking the selected workspace document. The selected LLD is version 1.0 design baseline, Tree-sitter WASM, and CT-001–CT-065. This pack records the correction so a future agent does not repeat the architecture switch.

## Design principles demonstrated

1. Prefer source-backed edges over guessed relationships.
2. Mark heuristic grouping and ambiguous resolution as probable/unknown.
3. Parse source as data; do not execute repository content.
4. Preserve immutable base/head identity in reports.
5. Fail closed on invalid references and resource limits.
6. Keep browser, CLI and Action on the same engine/report semantics.
7. Store no source in browser cache by default; make report caching opt-in.
8. Separate implementation completion from verified acceptance coverage.

## Session 05 decision

- **OpenAPI compatibility findings:** the LLD classifies optional response additions as compatible/Low, enum additions as Medium/Possible, and tightened authentication as High. An unauthenticated `security` alternative means a caller can still proceed without credentials. The implementation emits a generic enum-addition finding without source values, compares effective document/operation security alternatives, and suppresses a tightening finding if an anonymous alternative remains. Direct cases pass in `packages/analysis-core/src/index.test.ts` (22 core tests). This follows the LLD; no architecture deviation or ADR was needed.

## Session 06 decision

- **Test association evidence:** reuse the shared source graph's uniquely resolved import edges from test files rather than creating a separate resolver. Mark such a candidate `CONFIRMED` only for the observed import relation; explicitly state that this does not establish test execution or assertions. Keep same-stem/service naming matches as lower-confidence convention evidence. Missing-test claims are scoped to the indexed snapshot. This preserves provenance and avoids treating inferred test presence as execution evidence.

## Session 07 decisions

- **Contract consumer certainty:** confirm only a parsed call within a declaration when the caller imports the exact OpenAPI `operationId`; retain AST import and call ranges, and connect the caller to the changed API operation using dependent-to-provider edge direction. A source/spec path-name resemblance is only `POSSIBLE` with an explicit limitation. No consumer evidence yields “No consumer was confirmed in the indexed supported scope.”
- **Graph revision:** traverse reverse impact over head edges, while keeping base-only relationships in the union graph with base SHA evidence for change context. Report path/depth bound truncation instead of presenting a bounded traversal as complete.
- **Unsupported impact:** any changed unsupported area contributes to `INSUFFICIENT_EVIDENCE`; a resolved path elsewhere does not erase that unknown area. Risk factors remain deterministic and carry the LLD heuristic caveat.
- **Archive collisions:** compare NFC-normalized, lowercased paths to reject collisions across case-insensitive filesystems, while preserving original path spelling in error messages.

## Session 08 decisions

- **Coverage certainty:** parse only bounded LCOV/JaCoCo files from the immutable head snapshot. Use line hits only when an explicit revision marker exactly matches the head SHA and the source line is added in the PR patch. Keep stale/unknown reports visible but out of risk calculations. No configuration-declared-current shortcut was invented without a defined schema.
- **Ambiguous graph links:** preserve unresolved/ambiguous local imports, inheritance and calls as UNKNOWN nodes/edges with source ranges and target-count limitations; do not direct impact traversal through them.
- **Review surface:** select existing graph edges to inspect their evidence provenance. Missing patches are disclosed as metadata-only; source excerpts are not embedded into reports.

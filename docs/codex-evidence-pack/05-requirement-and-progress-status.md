# Verified Capability Map

This page summarizes implemented and evidenced behavior. It is not a release approval or a claim of full compiler/runtime coverage.

| Capability | Evidence-backed behavior |
|---|---|
| Public PR ingestion | Resolves exact base/head SHAs, reads PR changed-file metadata, fetches bounded snapshots, and reports incomplete or divergent scope explicitly. Verified by public PR analysis across JavaScript, TypeScript, and Java. |
| Source parsing | Tree-sitter syntax analysis for Java, JavaScript, TypeScript, and TSX; bounded declarations, imports, source ranges, parser diagnostics, and language capability disclosure. |
| Dependency and impact graph | Deterministic evidence-bearing relationships, bounded reverse traversal, explicit confidence, path provenance, and disclosure for unresolved imports or traversal limits. |
| API contracts | Bounded OpenAPI 3.0/3.1 discovery and compatibility rules with local-reference handling, consumer evidence, and explicit limitation notices. |
| Candidate tests and coverage | Conservative candidate mapping from supported source evidence; LCOV/JaCoCo coverage is credited only with matching revision evidence. Test execution is never inferred. |
| Risk and reports | Deterministic review heuristic with reasons, source-free JSON and Markdown reports, immutable PR identity, schema validation, and canonical parity normalization. |
| Browser workflow | Web Worker analysis, graph and synchronized keyboard list, findings, diff and evidence views, explicit cancellation, local cache, and separately labelled precomputed samples. |
| CLI and GitHub Action | Public PR and local immutable-commit CLI modes, bounded inputs, shared engine, report files, Action artifacts/summary support, and a tracked bundle checked against a fresh build. GitHub Action v0.1.0 is published; hosted run details and the developer-reported three-runtime report comparison are in the validation ledger. |
| Security and limits | Untrusted archives are bounded; archive links are not materialized; analyzed repository code is never executed; unknown/unsupported evidence is disclosed. |

## Current code and validation baseline

The 18 December source-code validation baseline is commit `963a9dda5769d884ed26c2d8b1ee21f835803042` (#22). The evidence-pack/documentation HEAD at the start of this reconciliation was Commit #26, `d285a545d217ae33d01b16267acdb21b8c13abe9`; commits #23–#26 updated documentation, prompt provenance, and telemetry, not analyzer source. The 18 December local verification passed lint, workflow invariants, typecheck, 291 unit/integration tests, Action distribution freshness, production builds, and all 14 Chromium E2E tests with a clean process exit. The [validation ledger](./04-validation-ledger.md) records those checks, Commit #26 and post-smoke hosted CI, public-PR parity, and the published Action run/release. A fresh browser/CLI report match is recorded; the developer subsequently reports CT-065 three-runtime parity and CT-048 screen-reader validation complete.

## Evidence interpretation

- Counts from different dated runs are not cumulative.
- Candidate test counts do not imply executed tests or correctness of assertions.
- A `COMPLETE` report means the supported evidence set was complete for that input; it does not mean the repository was fully understood.
- A `PARTIAL` or `INSUFFICIENT` report describes the evidence available for that specific PR. It is not silently converted to a more confident result.
- Product status descriptions in this evidence pack are tied to code, test, report, or commit evidence and do not infer hosted execution from local results.

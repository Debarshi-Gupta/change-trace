# Session Record 13 — Stage 4 contract completeness

Date: 8–9 December 2026 (Asia/Kolkata)
Prompt: continued under [`12-proceed-with-execution.md`](../prompts/12-proceed-with-execution.md) (SHA-256 `514B29E61C0DBC08BBBFDD26BB9248E1542FFAE3BBE128C15D217D870674B281`) — no new participant prompt was supplied for this stage
Agent / model / mode: **Codex**, **GPT 6 Luna**, **High** reasoning mode (participant-reported; not telemetry-verified)
Authoritative specification: [`docs/changetrace-lld.md`](../../changetrace-lld.md) SHA-256 `35927063D230A301DF2330EE439EECE972EBE59458CA119E483F1B5C2029A3E7`
Roadmap: [`docs/implementation-plan.md`](../../implementation-plan.md) v1.0, Stage 4 (tasks 4.1–4.5)

## Starting state and objective

HEAD `448a2527fa18719dd1d3912f4629658939931f18`, branch `main`, equal to `origin/main`; Session 09–12 changes present and unstaged. Objective: execute roadmap **Stage 4 (Contract completeness, Workstream C 60% → 95%)** — close every open FR-014–016 acceptance gap with named tests (parameters, ranges/patterns/formats, response statuses, discovery precedence, consumer-mapping precedence, degradation fixtures), run full validation, and refresh all status/evidence documentation. No deployment, publication, staging, commit, push, tag, release or PR was authorized or performed.

## Tasks 4.1–4.5 (all DONE)

| Task | What was implemented | Named evidence (all green, Node v24.23.0) |
|---|---|---|
| 4.1 Parameter rules | `compareRequestParameters` compares parameters keyed by `in:name`, resolving local `$ref` parameters; emits added-required (High/Confirmed), made-required (High/Confirmed), removed parameter (Low/Possible), style/explode serialization change (Medium/Confirmed), and delegates schema narrowing. `compareRequestMediaTypes` emits removed request media type (High/Confirmed) and `requestBody` made-required (High/Confirmed) | “classifies added and made-required parameters, serialization changes and narrowed media types” |
| 4.2 Range/pattern/format/status rules | `pushRequestConstraintFindings` applies to request properties and parameters: type change, format change (when a format is introduced or changed), numeric/length/item/property constraint narrowing, pattern change, enum value removal, nullability narrowing — all High/Confirmed; response status removal stays Medium/Probable and status addition is Low/Possible. `constraintNarrowed` compares minimum/maximum, min/max Length/Items/Properties | “narrows ranges, patterns and formats and classifies response status additions and removals” |
| 4.3 Discovery | `discoverOpenApiSpecPaths` (via `analyzeSnapshots`) scans standard paths (`openapi|swagger` basenames and `openapi/`/`swagger/` directories), build-config references (`pom.xml`, Gradle, `package.json`, Makefile; bounded 256 KiB scan), and `.changetrace.yml` top-level/service `apiSpecs`. Missing configured specs, configured non-OpenAPI docs and standard-path documents that are not OpenAPI 3.0/3.1 produce `diagnostics.warnings`; invalid documents are never guessed at | “discovers a standard OpenAPI path that is absent from the changed-file list”; “discovers a spec referenced from a build config and warns about invalid standard-path documents”; “applies .changetrace.yml apiSpecs precedence and discloses configured specs that cannot be analyzed” |
| 4.4 Consumer precedence | `mapContractConsumers` order: explicit config mapping (top-level and service `consumes`, matched by operationId/operation/route; `CONFIRMED`, detector `config-declared-consumer`, `MANIFEST` evidence) → imported generated-client `operationId` call (`CONFIRMED`) → endpoint string literal (`PROBABLE`, detector `contract-endpoint-literal`) → dependency/import token match (`PROBABLE`, detector `contract-dependency-declaration`) → name/path heuristic (`POSSIBLE`, unchanged). No match yields `UNKNOWN`, the exact “No consumer found in the indexed supported scope.” limitation and no `CONSUMES` edge | “lets an explicit .changetrace.yml consumer mapping beat the source-name heuristic”; “maps consumers through endpoint literals and dependency declarations before falling back to names”; “reports no confirmed consumer without inventing one” |
| 4.5 Degradation fixtures | Invalid YAML, non-3.0/3.1 version (3.1→2.0), duplicate `operationId` (ambiguity limitation, generated-client mapping withheld), malformed/cyclic local `$ref` (disclosed limitation) and external `$ref` (unresolved limitation). None produces a fabricated finding, consumer or compatibility claim | “reports invalid YAML and version mismatches as unsupported with no fabricated findings”; “discloses duplicate operationIds and withholds ambiguous generated-client mapping”; “keeps a cyclic local reference disclosed instead of producing a compatibility claim” |

## Stage 4 gate (DONE — met)

Gate: **CT-030–038 all `Pass`; contract golden suite documented.** All nine were already `Pass`; Stage 4 re-verified each against the 11-test suite above rather than upgrading by assertion. The remaining Partial CTs (048, 054, 056, 058, 060, 062, 063, 064) and Unverified CTs (052, 057, 065) belong to later stages or external runs and were not touched. Workstream C stops at **95%** because external/multi-document `$ref` and AsyncAPI semantics are LLD-deferred/unsupported, not because required scope is missing.

### Documented contract golden suite (11 named tests)

1. added/made-required parameters, serialization, request media type and request-body requiredness;
2. range/pattern/format narrowing and response status add/remove severities;
3. standard-path discovery outside the changed-file list;
4. build-config discovery plus invalid standard-path warning;
5. `.changetrace.yml apiSpecs` precedence plus missing/non-OpenAPI warnings;
6. explicit config consumer mapping beats the heuristic;
7. endpoint-literal consumer mapping;
8. dependency-declaration consumer mapping;
9. no-consumer fallback with no invented edge;
10. invalid YAML and version mismatch → `supported: false`, zero findings;
11. duplicate `operationId` mapping withheld; cyclic `$ref` disclosed.

## Rework recorded (not hidden)

1. **Fixture replacement-string bug (task 4.2, first run failed).** The range/pattern test produced zero findings because JavaScript `String.replace` interpreted the `$'` sequence at the end of `'^[a-z]+$'` inside the replacement string. Fixtures were changed to patterns without a trailing `$` anchor; the comparator itself was correct.
2. **`ParsedImport` field name (task 4.4, typecheck failed).** The dependency-token rule referenced `item.path`; the parser contract exposes `item.source`. Corrected; no behavior change.
3. **`exactOptionalPropertyTypes` (task 4.4, typecheck failed).** Top-level `consumes` entries were pushed with `operation: undefined`, which the strict config type rejects. Entries are now built conditionally so the property is absent rather than undefined.
4. **Agent `compile` splice (task 4.2, typecheck/read audit).** An intermediate edit accidentally split `compareResponseSchema`; the function header was restored before validation. No validated state contained the splice.

## Validation (all exit 0, Node v24.23.0 / pnpm 10.34.9)

| Command | Result |
|---|---|
| `pnpm --filter @changetrace/analysis-core test` (iterative) | Pass, **62/62** after new rules; **65/65** after degradation fixtures |
| `pnpm lint` | Pass, no errors/warnings |
| `pnpm typecheck` | Pass, 11 projects |
| `pnpm test` | Pass, **140 tests / 17 files** (was 129/17) — analysis-core 65 (61 unit + 4 properties), parser-adapters 5, github-client 19, runtime-browser 12, runtime-node 12, web 11, reporting 5, contracts 2, archive-worker 4, action 2, cli 3 |
| `pnpm test:e2e` | Pass on first run: **3/3 Chromium in 20.4 s** |
| `pnpm build` | Pass; Action bundle regenerated, Worker `--dry-run` |

## Status changes

- **CT matrix unchanged: 54 Pass / 8 Partial / 3 Unverified = 83.1% strict.** CT-030–038 were already `Pass` and were re-verified with the expanded contract suite; no Partial or Unverified case was upgraded without evidence.
- **Rubric: C 60→95 → ≈74% complete / ≈26% pending** (weighted cross-check 74.4%). Reported separately from the strict CT pass rate; never averaged with historical estimates.
- The ≥40 Pass contest threshold holds; **Critical/High cases CT-052/057/065 remain open, so the contest-release gate is not met.**

## Decisions (see `03-decision-log.md`, Session 13)

Discovery precedence is deterministic and additive (standard + build config + config `apiSpecs`), with every unusable candidate surfaced as a warning rather than silently skipped. Consumer mapping is strictly ordered and each tier has its own detector label; explicit config cannot be outvoted by a heuristic. Duplicate `operationId` is treated as ambiguity: the mapping is withheld and disclosed instead of assigning the first match. Invalid YAML and version mismatch return `supported: false` with no findings, because a parse failure is `UNKNOWN`, not `LOW`. Pattern changes are reported conservatively as narrowing when the expression changes; this bounded behaviour is documented rather than claimed as semantic pattern comparison.

## End state

HEAD unchanged (`448a2527…`, equal to `origin/main`); all changes unstaged (44 dirty paths at session end, read-only `git status`). Nothing staged, committed, pushed, deployed, published, tagged or released by Codex. Next roadmap stage: **Stage 5 (verification/risk/report completeness, Workstream D 72% → 95%)**, tasks 5.1–5.6.

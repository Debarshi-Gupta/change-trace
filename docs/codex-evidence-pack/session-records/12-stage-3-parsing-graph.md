# Session Record 12 — Stage 3 parsing/graph completeness

Date: 8 December 2026 (Asia/Kolkata)
Prompt: continued under [`12-proceed-with-execution.md`](../prompts/12-proceed-with-execution.md) (SHA-256 `514B29E61C0DBC08BBBFDD26BB9248E1542FFAE3BBE128C15D217D870674B281`) — no new participant prompt was supplied for this stage
Agent / model / mode: **Codex**, **GPT 6 Luna**, **High** reasoning mode (participant-reported; not telemetry-verified)
Authoritative specification: [`docs/changetrace-lld.md`](../../changetrace-lld.md) SHA-256 `35927063D230A301DF2330EE439EECE972EBE59458CA119E483F1B5C2029A3E7`
Roadmap: [`docs/implementation-plan.md`](../../implementation-plan.md) v1.0, Stage 3 (tasks 3.1–3.7)

## Starting state and objective

HEAD `448a2527fa18719dd1d3912f4629658939931f18`, branch `main`, equal to `origin/main`; Session 09–11 changes present and unstaged. Objective: execute roadmap **Stage 3 (Parsing/graph, Workstream B 68% → 95%)** — close every open FR-006–013 acceptance gap with named tests (overload candidate evidence, two-module Maven, config/Compose precedence, graph properties, resolver breadth, symbol-level diff, baseline seeds), run full validation, and refresh all status/evidence documentation. No deployment, publication, staging, commit, push, tag, release or PR was authorized or performed.

## Tasks 3.1–3.7 (all DONE)

| Task | What was implemented | Named evidence (all green, Node v24.23.0) |
|---|---|---|
| 3.1 Overload/receiver candidates | Non-`this`/`super` runtime receivers and ambiguous overloads emit one `UNRESOLVED` edge with confidence `UNKNOWN`, `AST_CALL` evidence, line provenance and a candidate-set limitation naming the receiver/same-name count; no per-candidate or fabricated `CALLS` edge | “emits candidate-set UNKNOWN evidence for overloads and unresolved runtime receivers with no sole Confirmed target (CT-025)” |
| 3.2 Two-module Maven | Root plus both child modules declared from a two-module pom; `MANIFEST` evidence points at the declaring pom line; files contained per module | “declares both child modules from a two-module pom with per-line source provenance (CT-028)” — `MODULE:modules/api`, `MODULE:modules/worker`, lines 3 and 4 |
| 3.3 Boundary precedence | `buildRepositoryBoundaryGraph`: `.changetrace.yml`/`.yaml` → Maven → Compose (`docker-compose.yml|yaml`, `compose.yml|yaml`) → directory heuristic; every SERVICE/MODULE node carries `detectionMethod`; build contexts claim their directory and suppress the heuristic; unmatched config roots become `diagnostics.warnings` | “lets explicit .changetrace.yml service mapping win over the directory heuristic…” and “declares docker-compose services with detectionMethod and build-context containment…” |
| 3.4 Graph properties | New `fast-check` 4.11.0 devDependency and `src/graph-properties.test.ts` with four seeded properties: reverse paths follow incoming edges; no repeated node; path confidence never better than its weakest edge; deterministic sorted output; depth/per-seed budgets truncate | 4/4 properties green (analysis-core suite 54/54) |
| 3.5 Resolver breadth | Parser records `reExport` bindings and Java `staticImport`; resolver reads bounded JSONC `compilerOptions.baseUrl`/`paths` from snapshot tsconfig files (aliases scoped to nearest config dir), follows re-export chains (≤16) and nested `index.*`, resolves Java static/qualified type imports to the declaring file; unmatched aliases/receiver calls stay `UNKNOWN` | Re-export chain + call, tsconfig alias + index fallback, Java static/qualified import with qualified receiver `UNKNOWN`, unmatched alias `UNKNOWN` |
| 3.6 Symbol-level diff | `compareParsedDeclarations` emits all LLD §9.3 statuses (`SYMBOL_ADDED`, `SYMBOL_REMOVED`, `SIGNATURE_CHANGED`, `VISIBILITY_CHANGED`, `TYPE_CHANGED`, `ANNOTATION_CHANGED`, `BODY_CHANGED`, `DECLARATION_CHANGED`, `UNKNOWN_SYMBOL_DIFF`); parse-incomplete files emit `SYMBOL_MAPPING_UNRESOLVED` (`UNKNOWN`). Parser adds `declaredType`, whitespace-normalized `bodyHash` (callables) and `declarationHash` over the non-body header | “classifies every LLD §9.3 symbol status from parser facts (Stage 3.6)” — every status, formatting-only no-op, ambiguous overloads |
| 3.7 Baseline seeds | Removed symbols and deleted/renamed files seed the **base** graph; added/re-signatured symbols seed head; base file plus base declarations are seeded for deleted/renamed files | “seeds deleted symbols and deleted files against the baseline graph with base evidence (Stage 3.7)” — removed-symbol `AST_CALL` and deleted-file `AST_IMPORT` dependents carry base-SHA evidence |

## Stage 3 gate (DONE — met)

Gate: **all CT in FR-006–013 = `Pass`.** CT-025 and CT-028 were the only Partial cases in that range; both were upgraded by the named tests above. The remaining Partial CTs (048, 054, 056, 058, 060, 062, 063, 064) belong to later stages and were not touched. Workstream B stops at **95%** because bounded syntax-aware analysis cannot claim full compiler/runtime semantics (an LLD-declared limit), not because scope is missing.

## Rework recorded (not hidden)

1. **Property-budget option bug (task 3.4).** The first property suite passed `maxPaths`, which is not a real option; the per-seed budget silently defaulted to 100. Corrected to `maxPathsPerSeed` so the bound is actually exercised. Test-only defect; no production behavior changed.
2. **Class-body hashing (task 3.6, first run failed).** Only callable declarations had body/header split, so a class-body edit was included in `declarationHash` and misclassified as a header change. Corrected so any declaration with a body excludes the body from the header hash; whitespace normalization outside string literals keeps formatting/line shifts non-semantic.
3. **Java primitive field names (task 3.6, second run failed).** Field names live on a `variable_declarator` child, so primitive fields were dropped. Added `fieldNameNode` and removed the obsolete anonymous-variable guard; field add/remove is now real.
4. **Baseline-seed direction (task 3.7).** The first iteration traced `SIGNATURE_CHANGED` against base, and an earlier file-impact assertion expected only file nodes. Removed symbols now seed base, added/re-signatured symbols seed head; the assertion was updated to include the newly seeded symbol nodes (correct behavior, not a loosened check).
5. **E2E first navigation (Session 12 attempt 1).** `pnpm test:e2e` failed at `page.goto("/")` (2 passed, 1 failed); the isolated/full re-run passed **3/3 Chromium** in 15.7 s. Transient dev-server warm-up race — environment, recorded; the re-run is the evidence.

## Validation (all exit 0, Node v24.23.0 / pnpm 10.34.9)

| Command | Result |
|---|---|
| `pnpm lint` | Pass, no errors/warnings |
| `pnpm typecheck` | Pass, 11 projects |
| `pnpm test` | Pass, **129 tests / 17 files** (was 115/16) — analysis-core 54 (50 unit + 4 properties), parser-adapters 5, github-client 19, runtime-browser 12, runtime-node 12, web 11, reporting 5, contracts 2, archive-worker 4, action 2, cli 3 |
| `pnpm test:e2e` | Attempt 1: 2 passed, 1 failed at `page.goto("/")` (environment); re-run **3/3 Chromium** in 15.7 s |
| `pnpm build` | Pass; Action bundle regenerated, Worker `--dry-run` |

## Status changes

- **CT matrix: 52 Pass / 10 Partial / 3 Unverified → 54 Pass / 8 Partial / 3 Unverified = 83.1% strict.** Upgrades: CT-025, CT-028. Remaining Partial: CT-048, CT-054, CT-056, CT-058, CT-060, CT-062, CT-063, CT-064. Remaining Unverified: CT-052, CT-057, CT-065 (each requires an external/live run).
- **Rubric: B 68→95 → ≈71% complete / ≈29% pending** (weighted cross-check 70.9%). Reported separately from the strict CT pass rate; never averaged with historical estimates.
- The ≥40 Pass contest threshold holds; **Critical/High cases CT-052/057/065 remain open, so the contest-release gate is not met.**

## Decisions (see `03-decision-log.md`, Session 12)

Unresolved receivers become explicit `UNKNOWN` candidate-set evidence; boundary precedence is declared then labelled with `detectionMethod`; property tests use seeded `fast-check` with real budgets; resolver hints come from snapshot files only; symbol diffs map only to LLD §9.3 statuses with no guessed overload pairing; deleted/renamed symbols seed base while added/re-signatured symbols seed head; the gate is met by named tests, not lowered; E2E first-run failure treated as environment then re-verified.

## End state

HEAD unchanged (`448a2527…`, equal to `origin/main`); all changes unstaged. Nothing staged, committed, pushed, deployed, published, tagged or released by Codex. Next roadmap stage: **Stage 4 (Contracts, Workstream C 60% → 95%)**, tasks 4.1–4.5.

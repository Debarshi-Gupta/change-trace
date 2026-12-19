# Prompt 03 — Codex Continuation Prompt — Finish the Existing ChangeTrace Implementation

## Record metadata

- **Date:** 2026-12-06
- **Commit:** #2
- **Implementation environment:** Existing local ChangeTrace workspace
- **Project:** ChangeTrace
- **Repository:** [https://github.com/Debarshi-Gupta/change-trace](https://github.com/Debarshi-Gupta/change-trace)

## User prompt text

# Codex Continuation Prompt — Finish the Existing ChangeTrace Implementation

**Repository:** `https://github.com/Debarshi-Gupta/change-trace`  
**Expected local path:** `D:\\change-trace` (use the actual current workspace path if different)  
**Primary specification:** `CHANGETRACE_LLD.md`  
**Supplementary reference:** `CHANGETRACE_FREE_DEPLOYMENT_PLAN.md`  
**Task:** Continue the implementation in the already initialized Codex session and existing cloned repository; complete the remaining LLD P0/P1 scope.  
**Git restriction:** Do not stage, commit, push, create branches, open PRs, or otherwise publish changes. The user will review, commit, and push manually.  
**Deployment restriction:** Do not deploy, publish, release, or configure live cloud infrastructure during this task.

---

> **IMPORTANT — THIS IS NOT A FRESH-START TASK.** You are already initialized on the cloned `change-trace` repository in this same Codex chat. Continue from the current workspace and existing files. Do not clone, recreate, reinitialize, or scaffold a second project. Preserve all existing and uncommitted work. **Do not stage, commit, push, publish, deploy, or open a PR.** The user will do all Git staging/committing/pushing manually after reviewing your changes.

## 1. Mission and authority of the documents

This is a **continuation of the same Codex conversation and workspace** in which the initial ChangeTrace implementation was performed. The repository has already been cloned, opened, and initialized in Codex. You are already operating in that existing project context.

**Do not start a new project, do not clone the repository again, do not initialize another workspace, do not run `pnpm init`, do not recreate the monorepo from scratch, and do not repeat completed setup work.** Do not ask the user to restart Codex or provide a new working directory. Continue from the current working tree and the context already present in this conversation.

Your job is to inspect the current local repository state (which may contain newer work than the public GitHub branch), protect all existing and uncommitted work, verify what is actually implemented, and then implement the remaining requirements until the mandatory contest-release scope in the LLD is complete and validated. **The current local working tree is the implementation source of truth; the public GitHub repository is reference-only and must not be used to overwrite local files.**

Read these documents fully before making code changes:

1. `CHANGETRACE_LLD.md` — the authoritative product, functional, non-functional, architecture, data-model, security, testing, and acceptance specification.
2. `CHANGETRACE_FREE_DEPLOYMENT_PLAN.md` — informational reference for deployment-oriented configuration and release preparation only.
3. `AGENTS.md`, `README.md`, `docs/implementation-status.md`, all package manifests, and relevant source/tests already in the repository.

If either specification document is not in the repository root, search the current workspace and the paths supplied with the task. Do not rewrite or replace the source specifications. If the LLD is genuinely unavailable, stop and request it rather than guessing at its requirements.

### Continuation-session rules (read carefully)

- The previous Codex response in this same conversation is context, not a substitute for inspecting the current files. Reconcile that response with the actual local working tree.
- Do not repeat already completed project initialization, dependency setup, README scaffolding, or `AGENTS.md` creation. Improve existing files only when a concrete LLD gap requires it.
- Do not assume the local tree matches the public `main` branch. It may contain unpushed implementation work. Never pull, reset, checkout, rebase, or overwrite local changes to make it match GitHub.
- If the current local tree is more advanced than the known baseline below, keep the more advanced implementation and update the audit. If it is less advanced, investigate why before changing anything.
- Continue implementation in this same session. Do not return only a plan or ask the user to start another Codex run. Work through the phases and validation gates in this prompt as far as the environment permits.

### Precedence rules

- The LLD is the implementation contract. Follow its interfaces, requirement IDs, scope boundaries, limits, security model, architecture, and acceptance criteria as closely as possible.
- The deployment plan is **not** a second product specification. Use it only to prepare deployment-compatible project configuration, scripts, workflows, environment templates, and documentation where these are consistent with the LLD.
- Where the two documents disagree, the LLD wins. In particular, manual GitHub Action runs accept repository + PR number and resolve immutable SHAs from GitHub metadata; callers must not supply arbitrary branch names or SHAs as a substitute. LLD processing limits and semantics take precedence over looser examples in deployment instructions.
- Make only logical implementation decisions required to complete the LLD. Record any unavoidable deviation in an ADR or implementation-status note with its rationale, impact, and tests.
- Do not add features merely because they are technically interesting. Complete P0 and P1 before considering P2/P3.

## 2. Current state and important known gaps

The public repository currently contains a pnpm TypeScript monorepo with a React/Vite web app, shared contracts, GitHub client, browser and Node runtimes, analysis core, reporting package, CLI, archive Worker, JavaScript GitHub Action, documentation, and basic CI/build setup. Retain this overall modular-monolith/package architecture.

The current source already has useful work that must be preserved and improved:

- GitHub repository/PR input normalization and validation.
- Public PR metadata resolution and paginated changed-file retrieval, including base/head SHA metadata.
- Immutable base/head archive retrieval and bounded ZIP extraction with path, symlink, compression, size, and file filtering checks.
- Versioned Zod report contracts and JSON/Markdown reporting.
- A reverse-impact traversal utility and deterministic risk-scoring function.
- A bounded OpenAPI 3.0/3.1 comparator for a subset of local-reference compatibility changes.
- A synthetic offline demo, basic live PR ingestion flow, optional archive proxy Worker, public-PR CLI, and Node 24 GitHub Action skeleton.
- Initial tests and an implementation-status document.

These items are not equivalent to full product completion. The current analysis pipeline still does not construct a useful source-derived dependency graph. The current `analyzeSnapshots()` logic classifies file changes and emits changed-file nodes, but its graph edges and impact paths are empty; Java and TypeScript/JavaScript source syntax is not parsed. The current sample graph is synthetic/precomputed and must remain clearly separated from live results. The live UI does not yet provide the actual graph and code-diff experience required by the LLD. The CLI's local-repository mode and declarative configuration validation are incomplete. Browser IndexedDB cache, full diagnostics, test traceability, CLI/Action integration tests, and the full acceptance suite remain incomplete.

The prior Codex run reported:

- Typecheck and workspace build passed.
- 36 unit tests passed.
- Lint passed with six warnings.
- Playwright smoke tests were added but the runner stalled before Vite became ready; they were not validated.
- Wrangler dry-run bundled but encountered a local environment permission error.
- Validation used Node 26.14.0 with a per-command engine override; actual Node 24 validation was not established.

Treat these as reported baseline results, not as independently proven current results. Re-run the checks and investigate failures.

### Initial completion estimate for planning

The previous state is estimated at approximately **35% of the LLD P0/P1 implementation scope complete, with approximately 65% still to implement or validate**. This is an engineering-effort estimate, not a line-count or file-count metric. The central AST/index/graph/impact capability is largely missing and therefore the overall percentage must not be inflated by the amount of scaffolding already present. Refine the estimate after your own repository audit and document the method.

## 3. Non-negotiable safety and work constraints

1. **Do not deploy anything.** No Cloudflare Pages deploy, Worker deploy, remote infrastructure mutation, production environment setup, npm publication, GitHub Release, Marketplace publication, Docker registry push, or cloud resource creation.
2. **Do not stage, commit, or push any work.** Do not run `git add`, `git commit`, `git push`, `gh pr create`, `gh release create`, or equivalent commands. Do not create a new branch or open a PR. Leave all edits in the existing working tree for the user to inspect, stage, commit, and push manually. Do not modify GitHub settings.
3. Do not run, build, install dependencies for, source, or execute arbitrary code from repositories being analyzed. In particular, never execute their package scripts, Maven/Gradle tasks, tests, hooks, workflows, or build files. ChangeTrace parses static source and metadata only.
4. Never use `pull_request_target` for untrusted PR execution. Keep the Action on `pull_request`, read-only `contents: read` and `pull-requests: read` permissions, and no automatic PR comments/check writes.
5. Do not add GitHub PATs, OAuth secrets, Cloudflare tokens, or other credentials to frontend variables, source, tests, logs, repository files, or prompts. Public repository mode must not require a token.
6. Never put secrets in `VITE_*` variables; all such variables are public browser configuration.
7. No database, Redis, queue, hosted analysis API, paid LLM, or paid runtime is to be added. Keep the static-first architecture and browser + local Node + GitHub Action execution model.
8. Do not make the LLM part of analysis. Dependency and contract findings must remain deterministic, evidence-backed, and explainable.
9. Do not represent unsupported or heuristic relationships as confirmed. Do not fabricate a graph, consumers, test associations, or coverage.
10. Do not delete, overwrite, stage, stash, or reset uncommitted user work. Start with `git status --short --branch`; record the initial state and protect all existing changes. Never run `git clean`, `git reset --hard`, `git checkout --`, `git restore` on user changes, or any destructive clean/reset command. Do not assume a dirty working tree is yours to discard. Do not run `git add`; the user will stage changes manually.
11. Do not suppress tests, weaken type checks, widen engine versions, or add `--passWithNoTests` as a workaround for missing required tests.
12. If an environment restriction prevents a check, record exactly what failed, what you tried, and which validation remains unverified. Continue with all work that can be completed safely.

## 4. Required execution method

Work incrementally, but do not stop after a plan or after creating a few files. Implement, run tests, debug, and continue through all phases below.

### Phase 0 — Audit and baseline

1. Inspect the complete repository tree and current branch/status. Read the existing `AGENTS.md` first and preserve its safety rules. Do not reinitialize or recreate the existing project.
2. Map every existing package, exported interface, script, test, and workflow to the LLD. Do not rely solely on `docs/implementation-status.md`; verify implementation in source.
3. Run the existing install/check commands using the committed lockfile and supported runtime. Capture current results before changing code.
4. Verify Node.js **24.x**. The root `package.json` explicitly requires `>=24 <25`; do not validate by bypassing the engine check under Node 26. Use an installed Node 24 runtime or a user-approved local version manager. Do not silently change the Node engine requirement to make the current machine pass.
5. Inspect all six reported lint warnings and eliminate them unless a warning is demonstrably unavoidable; any retained warning requires a comment and explanation.
6. Investigate the Playwright startup stall. Check the webServer command, working directory, port, strict-port behavior, readiness URL/timeout, process termination, and Windows shell compatibility. Fix the runner rather than omitting E2E tests.
7. Investigate the Wrangler dry-run permission issue. Use workspace-local cache/config/temp paths where supported; do not change global permissions or write credentials. A local build/dry-run is allowed; deployment is not.
8. Produce or update `docs/implementation-audit.md` with a concise FR-001–FR-034 status table, test mapping, baseline command results, and prioritized gaps. Preserve any existing audit information that remains accurate.

### Phase 1 — Shared language-aware parser and repository index (P0)

Implement the LLD's Java and TypeScript/JavaScript syntax adapters. Use the LLD's Tree-sitter approach: `web-tree-sitter` WASM plus Java, TypeScript/TSX and JavaScript grammar support. Use one shared parser/indexing implementation that can run in browser and Node. Pin exact compatible package versions in the lockfile, verify current package interfaces, verify the exact licenses, and document parser/runtime versions in reports.

Do not use regex as the primary source parser. Regex may be used only for simple path/header/config detection. Do not claim full compiler or runtime semantics.

Required extractions (within the bounded LLD scope):

- Java: packages, imports/static imports, classes, interfaces, enums/records, nested types, annotations, fields, methods/constructors, modifiers/visibility, parameter and return type text, `extends`, `implements`, and source ranges.
- TypeScript/TSX and JavaScript/JSX: imports, exports/re-exports, type aliases, interfaces, classes, functions, methods, call expressions, decorators and JSX-related declarations/references where supported, dynamic imports and unresolved import forms.
- Stable symbol identifiers that survive harmless line movement; include language/module/package, symbol kind, qualified name, and a signature component for overloads where available.
- Syntax-error recovery with per-file parser diagnostics; malformed files must not crash the full analysis.
- Ignore generated/vendor/build output according to LLD defaults and config; still disclose skipped/unsupported changed files.
- Preserve source evidence with snapshot SHA, path, line/column ranges, evidence kind, detector, rule version, and confidence.

The shared Node and browser runtimes must load grammars in their respective environments correctly. Keep the WASM/grammar loading compatible with Vite's static asset bundling and Node 24 packaging. Avoid main-thread parsing in the browser.

### Phase 2 — Module/service discovery and dependency graph (P0)

Implement deterministic repository inventory and graph construction from each snapshot.

Use the LLD discovery precedence:

1. Explicit `.changetrace.yml` service/module roots.
2. Maven multi-module declarations.
3. Gradle settings includes.
4. package.json/pnpm/yarn/npm workspaces.
5. Docker Compose service declarations.
6. `services/*`, `apps/*`, `packages/*` and other documented conventions as Probable heuristics.

Build normalized node and edge IDs for the LLD graph model. At minimum support repository/service/module/package/file/class/interface/method/function/API operation/schema/test nodes where evidence exists. Support containment, imports, extends, implements and limited calls/injection relationships only where extraction and resolution support them.

Edge semantics must follow the LLD exactly. For example, an importer/caller/consumer points **to** the imported/called/provider dependency; reverse-impact traversal from a changed dependency follows incoming edges to discover its dependents. Structural `CONTAINS` edges must not pollute impact traversal.

Implement bounded local resolution:

- Resolve Java package/type imports to unique source declarations when possible.
- Resolve TypeScript/JavaScript relative imports, exports/re-exports, common extension candidates, index files and workspace boundaries.
- Handle common workspace/module aliases only as hints when they are explicitly declared and resolvable within the indexed repository.
- Extract supported Spring/framework annotations only as documented in the LLD; annotation presence is evidence of a declaration/convention, not proof of runtime registration.
- Mark overloaded/ambiguous calls, dynamic imports, reflection, dependency-injection ambiguity, generated code, missing symbols and framework/runtime behavior as Probable/Possible/Unknown according to the LLD.

Do not build a fictitious full runtime call graph. Confirmed edges need direct unambiguous static evidence. Every meaningful edge must have a source range and provenance. The graph output must be derived from live/base-head repository content, not from the sample JSON.

Implement reverse BFS with cycle safety, deterministic ordering, max-depth and path-count caps, confidence propagation, and the required direct/transitive impact paths. Add property tests for direction, cycles, duplicate paths, ordering, and bounds.

### Phase 3 — Change and symbol classification (P0)

Improve the current snapshot/diff comparison to classify added, modified, deleted, renamed, moved, binary, generated, configuration, contract, migration, test, documentation, and unsupported files as defined by the LLD.

Compare parsed base and head symbols to identify additions/removals and supported signature/declaration changes. Use exact content hashes and GitHub rename metadata where available. A move inferred heuristically must not be promoted to Confirmed unless the LLD evidence rule is met. Every changed file must be accounted for as classified or explicitly unsupported.

Map changed file/symbol nodes to the head/base repository index and use the actual PR base/head SHAs. When a symbol cannot be resolved, retain a file-level change record and an explicit Unknown limitation instead of dropping it.

### Phase 4 — OpenAPI contract discovery, comparison, and consumers (P1)

Preserve and expand the existing OpenAPI comparator. Discover relevant OpenAPI 3.0/3.1 YAML/JSON specifications in base and head snapshots, using configured `apiSpecs` and supported repository conventions. Do not fetch remote `$ref` documents. Resolve only local JSON pointers with cycle/bounds protection.

Implement and test the LLD's compatibility rules, at least:

- Removed operations/endpoints and HTTP methods.
- Removed response properties.
- Response property renames when deterministically inferable; otherwise report remove/add without guessing rename.
- Added required request properties.
- Response/request type changes.
- Removed/changed success status codes.
- Authentication/security requirement tightening.
- Enum removal/addition, with compatible additions and breaking removals distinguished.
- Optional response property additions as compatible/informational where the LLD says so.
- Requiredness changes and unresolved/malformed/external references as explicit Unknown/partial conditions.

Associate API provider specs and consumers using exact evidence where available: configured service/spec/consumer metadata, provider declarations, parsed client imports/types/operation references, and tested naming conventions. Exact source references may produce Confirmed/Probable edges according to rule strength; name-only matching must remain Possible. Populate `consumerNodeIds`, impact paths, and related tests only when the graph contains evidence. Do not leave synthetic consumer IDs in real findings.

AsyncAPI/event producer-consumer semantics are P2 and are not required to complete the core release. Keep AsyncAPI explicitly disclosed as unsupported, as required by CT-062/CT-064. Do not silently parse event files as OpenAPI.

### Phase 5 — Test discovery, verification gaps and risk (P0/P1)

Extend existing convention-only test discovery with evidence-backed associations from:

- Java JUnit test markers/layouts, class/method imports and direct references.
- Jest/Vitest test naming/layouts, imports and direct references for TS/JS.
- Test-to-module/service proximity only as weaker Probable/Possible evidence.
- Explicit `.changetrace.yml` `tests` metadata where defined by the LLD.
- Coverage files only when present, parsable, and attributable to the exact relevant commit/SHA; reject or flag stale base-SHA coverage as CT-042 requires.

Distinguish clearly between discovered candidate tests, recommended tests, executed tests (always zero in hosted analysis), passed/failed tests (only if supplied as trustworthy external metadata), and missing verification evidence. Never run tests from a submitted repository. Missing candidates means only “not discovered in indexed scope”, not proof that no test exists.

Update the deterministic risk engine so real parser/impact/contract/test evidence feeds it. Implement the LLD's rule weights, severity levels and recommendation precedence. Show contributing factors, impacted components, confidence, evidence, and caveats. A score is a deterministic review heuristic, not a calibrated failure probability. Unsupported changes or significant parser gaps must produce `INSUFFICIENT_EVIDENCE` when the LLD says confidence is inadequate; never reward an empty graph as Low risk.

### Phase 6 — Browser UI and full live user journey (P0)

Keep the current visual identity and landing experience where it is useful, but implement real data-driven UI. The precomputed sample may retain a curated graph/results fixture, prominently and persistently labelled as synthetic/precomputed. **No sample node, edge, finding, path, or hard-coded line number may leak into a live report.**

Implement the full live flow with these screens/sections from the LLD:

- Repository/PR input and validation, including PR URL parsing and actionable failures.
- Progress by phase and reliable cancellation.
- Results overview with actual SHAs, completeness, changed files, impact counts and release recommendation.
- Interactive dependency/impact graph based on `report.graph`, not JSX hard-coded example nodes. Use the LLD-selected `@xyflow/react` (React Flow) stack unless a documented compatibility issue requires an equivalent. Provide zoom/pan, fit/reset, search, type/service/edge/confidence/depth/severity filters, selected-node details, impact-path highlighting, and a keyboard-accessible synchronized node/path list.
- Change/diff viewer comparing actual base/head file content. Lazy-load Monaco or the LLD-approved code-diff alternative to control bundle size. If content or patches are unavailable, show a truthful file-level summary.
- Contract findings with exact base/head schema evidence and consumer paths.
- Candidate tests and verification gaps with confidence and evidence.
- Risk factors, source evidence, completeness and explicit limitations.
- JSON and Markdown report downloads.
- Capabilities/unsupported-language disclosure.

Run parsing/indexing/graph/risk/report analysis in the dedicated Web Worker, not on the UI thread. The current Worker only extracts archives; move the full compute-heavy analysis to the worker or create a clearly separated worker pipeline with progress messages, cancellation, error propagation, transferables, cleanup and memory limits. Keep the engine implementation shared with Node; do not fork the algorithms.

All live UI components must be report-data-driven. The live interface must present actual graph results, including an honest empty/Unknown state where warranted. Do not hardcode OpenAPI example details in live results.

Meet the LLD's accessibility/responsive requirements. Run component and Playwright tests at desktop and mobile viewports. Ensure keyboard-only users can inspect graph nodes and evidence through the alternate list.

### Phase 7 — Cache, config, CLI and GitHub Action (P1)

#### Declarative config

Implement `.changetrace.yml` version 1 using Zod validation and a JSON Schema. Support the fields in LLD section 18: services/modules and roots, languages, `apiSpecs`, `consumes`, `provider`, tests metadata where specified, `ignore.paths`, analysis impact depth and possible-edge settings, and language overrides. Unknown keys should produce warnings unless the schema version itself is unsupported. Reject executable hooks, shell commands, arbitrary JS, remote refs, package-install directives and arbitrary URL fetch rules.

Implement:

`changetrace config validate --file .changetrace.yml`

with actionable diagnostics, line/field context where available, and documented exit codes.

#### CLI

Preserve public PR analysis and capabilities commands. Implement the full LLD CLI surface:

```bash
changetrace analyze --repo https://github.com/owner/repo --pr 142
changetrace analyze --local . --base origin/main --head HEAD
changetrace analyze --repo https://github.com/owner/repo --pr 142 --format json,md --out ./changetrace-report
changetrace analyze --local . --base main --head HEAD --no-cache
changetrace config validate --file .changetrace.yml
changetrace capabilities
```

Support `--repo` or `--local`; `--pr` with `--repo`; `--base` and optional `--head` with `--local`; `--format`, `--out`, `--config`, `--ignore`, `--languages`, `--max-files`, `--max-bytes`, `--max-depth`, `--no-cache`, `--cache-dir`, `--quiet`, `--verbose`, and `--fail-on` as specified by the LLD. Validate bounds and reject unknown/malformed flags rather than silently ignoring them.

Local mode must resolve base/head to immutable SHAs, exclude uncommitted working-tree changes by default, and use safe Git invocations without a shell. Do not run hooks, filters, ext-diff, textconv, repository scripts or build tools. Add tests for Windows paths, paths with spaces, missing git, invalid refs, dirty working tree, symlink/path handling, cancellation and exit-code semantics. Report the exact commit SHAs.

Implement local metadata/index caching where defined, with `--no-cache`; source code must not be persisted by default. Ensure cache entries are isolated by repository, commit SHA, config hash and engine version.

#### IndexedDB browser cache

Implement the LLD `changetrace-cache` schema: reports, indexes and preferences. Key indexes by repository + SHA + engine version + config hash. Do not store source code by default. Implement opt-in behavior, 7-day TTL, max 10 reports / 100 MiB LRU eviction, quota/private-mode fallback, clear-local-data controls and CT-063. Cache failure must never fail an otherwise valid analysis.

#### GitHub Action

Preserve Node 24 runtime and use the shared engine. Implement Action inputs from LLD: `repository`, `pull-number`, `config`, `max-files`, `max-bytes`, `max-depth`, `format`, `fail-on`; validate each. Resolve exact SHAs from public PR metadata for PR event and manual dispatch; for fork PRs, fetch base archive from base repo and head archive from head repo. Never trust caller-supplied branch or SHA to replace PR metadata. Use `pull_request` (not `pull_request_target`) and read-only permissions. Manual dispatch requires explicit repository + pull number. Write report files and `$GITHUB_STEP_SUMMARY`; sample workflow uploads artifacts as a separate step. Do not add comment publishing or write permissions.

Bundle the Action as required by `action.yml` using the selected build approach, with pinned exact dependency versions. The checked-in bundle, package scripts and `action.yml` must agree. Add integration tests for event context, fork PR, manual dispatch missing inputs, output files, summary, fail-on and permission posture.

### Phase 8 — Diagnostics, reliability, security, performance and documentation (P0/P1)

Implement real phase timing/counters and structured diagnostics in report. Do not leave `durationsMs` empty by default if timing instrumentation is enabled. Keep logs redacted: no source contents, archive bytes, credentials, tokens, or private data. Report useful, bounded counters such as selected files/bytes, parsed files, parser errors, graph nodes/edges, skipped files, cache hits, phase durations and truncation reasons.

Implement bounded retry only for transient network failures and 5xx as allowed by the LLD. Do not retry permanent 404/validation failures or rate-limit responses before reset. Propagate abort signals throughout fetch, parser/worker, graph and CLI stages. Ensure temporary buffers/workers are released on cancel/error.

Complete security tests for untrusted repository content, malformed archives, path traversal, symlinks, ZIP bombs, decompression limits, oversized files, SSRF/redirect allowlists, CORS, query/path injection, XSS/HTML escaping, log redaction, secrets, prompt injection as inert source text, Action permissions and no-code-execution policy. Review archive parser hardening; do not treat the Worker as an analysis host.

Add a deterministic fixture corpus for each required scenario. Add benchmark scripts and record machine/runtime/repository fixture details; do not invent performance figures. Measure archive acquisition, extraction, parse/index, graph, contracts, test mapping, risk and total analysis separately.

Update `README.md`, `AGENTS.md`, `docs/implementation-status.md`, CLI/Action quickstarts, `.env.example`, known limitations, and supported-language capabilities. Include exact tested Node/pnpm/runtime versions. Keep status honest: distinguish implemented, automated-tested, manually-tested, unverified and deferred.

## 5. Required test completion — CT-001 through CT-065

The LLD catalogue defines 65 stable acceptance test IDs. Implement and map all of them to actual automated tests wherever marked automated. Existing tests may satisfy an ID only if they test the stated behavior; map the exact test file/name to the ID. Do not merely create a table that claims coverage. Do not duplicate trivial tests to reach a count.

At minimum, cover these groups:

- CT-001–004: repository input normalization and unsafe URL rejection.
- CT-005–010: PR metadata, forks, immutable SHAs, pagination and truncation.
- CT-011–017: archive integrity, limits, traversal, symlinks, LFS/submodules and ZIP abuse.
- CT-018–020: file change classification, rename/move confidence, binary/unsupported language.
- CT-021–029: Java/TS AST, dynamic imports, local symbol resolution, overload ambiguity, cycle-safe traversal, transitive paths and service/module detection.
- CT-030–038: OpenAPI parsing/compatibility, external refs, exact/probable consumers.
- CT-039–042: JUnit/Vitest association, missing verification evidence and stale coverage handling.
- CT-043–045: risk score inputs, insufficient evidence and deterministic output.
- CT-046–050: report schema/evidence and accessible graph/diff/evidence UX.
- CT-051–054: offline fixture, real unknown public repo/PR, private/inaccessible repo behavior and cancellation.
- CT-055–058: web/CLI parity, local CLI, Action permission posture and manual-dispatch validation.
- CT-059–064: rate-limit/transient errors, adversarial source, migration detection without semantic claims, AsyncAPI unsupported disclosure, IndexedDB isolation/clear and capability disclosure.
- CT-065: shared-engine report parity across web, CLI and GitHub Action.

Add a traceability matrix `Requirement -> CT test ID(s) -> actual test path/name -> status -> last validation command` covering FR-001–FR-034. P2/P3 must be marked deferred rather than falsely tested as supported.

The previous 36 passing unit tests are a useful starting point, but they do not automatically prove that 36 of the 65 CT scenarios are covered. Verify each CT ID. At least 40 meaningful distinct acceptance cases must be automated, and all Critical/High cases must pass before calling the contest-release implementation complete. The Playwright smoke tests must actually execute successfully. The live external test should be opt-in or use a controlled public test repository so normal CI is deterministic and does not depend on GitHub availability or rate limits.

Include tests for both Node and browser runtimes against the same synthetic snapshots and assert canonical report parity. Test the Action runtime with a safe local integration harness and a manually documented controlled GitHub workflow; do not publish it.

## 6. Deployment-plan usage: preparation only

Use the deployment plan to prepare the repository for a future manual deployment, while keeping this task strictly implementation-only.

Permitted preparation includes:

- `.env.example` with only public, non-secret frontend settings and documented Worker vars; no real secret values.
- Worker `wrangler.jsonc` (or equivalent current supported config) with safe placeholders, exact CORS allowlist placeholder, streaming route limits, and a compatible date chosen at implementation time.
- Static Pages build settings/scripts, SPA `_redirects`, and security `_headers` where consistent with the LLD and tested against actual worker/WASM needs.
- CI workflow for lint, typecheck, unit/integration tests, parser golden tests, Playwright, build, audit and artifact generation.
- CLI/Action packaging scripts and local build validation.
- A deployment README/runbook which clearly says “not deployed yet”.

Do not create an automatic deploy-on-push workflow. If a manual deployment workflow template is added, it must require explicit manual dispatch plus a confirmation input and protected environment; do not trigger it during this task. Prefer preparing configuration and leaving all actual deploy commands as documented manual instructions.

Do not run `wrangler deploy`, `wrangler pages deploy`, any Cloudflare publish/deploy command, npm publish, `gh release create`, package registry publish, or any other external publishing operation. Running local `wrangler deploy --dry-run`/build is allowed only if the tool supports a genuine no-publish dry run and it does not mutate remote resources; otherwise use local build/test commands only.

Keep provider settings aligned with the LLD: Cloudflare Pages serves only static files; the Worker is a narrow archive streaming proxy, not an analysis backend; compute-heavy analysis runs in the browser Web Worker or local/Action Node runtime; no database is added; no LLM key is required.

## 7. Engineering quality and change-management requirements

- Keep TypeScript strict and module boundaries explicit. Prefer pure deterministic functions in shared `analysis-core`; environment-specific I/O belongs in browser/Node runtime adapters.
- Preserve report schema versioning. If fields must change, update Zod schemas, JSON Schema, fixtures, CLI/Action/web consumers, report renderers and migration/compatibility notes together. Do not silently break v1 reports.
- Avoid cyclic package dependencies. Shared parser/graph/contract/risk logic must not import React, DOM, Node-only APIs, GitHub Action APIs, or Cloudflare Worker globals.
- Do not embed huge WASM/grammar payloads in every route; lazy-load where possible, record bundle size, and verify browser asset paths.
- Keep source excerpt display safe and bounded. Escape untrusted source and Markdown/HTML. Do not render repository README/source as trusted HTML.
- Respect resource limits in each runtime. Browser limits must be conservative and display exact limit; CLI local limits may be higher but must remain bounded. Never silently downgrade an exceeded analysis into a misleading “complete” result.
- Reports must include immutable base/head SHAs, engine and parser versions, ruleset version, completeness, unsupported files, findings, evidence, impact paths, candidate tests, limitations and diagnostics.
- No output may say tests passed unless test execution evidence is explicitly supplied from a trusted source; ChangeTrace itself does not execute analyzed tests.
- Keep `CHANGELOG`/implementation notes meaningful if added; avoid documentation claims not covered by tests.

## 8. Definition of done and release gates

Do not declare the task complete until all P0/P1 items below are implemented and supported by validation evidence.

### Gate A — Source/index correctness

- Java and TypeScript/JavaScript parser adapters work in Node 24 and browser runtime.
- Golden parser fixtures prove declarations, imports, references, ranges and uncertainty semantics.
- Module/service index is deterministic and respects config/manifest discovery precedence.
- Every graph edge has provenance, detector, rule version and confidence.
- Changed symbols map to actual base/head source; no invented call graph.

### Gate B — Impact correctness

- Direct and transitive reverse impact is correct for known fixture dependencies.
- Cycles, ambiguous dependencies, dynamic import, unresolved DI and parser errors are bounded and labelled.
- Breaking OpenAPI findings map to consumers only with source evidence.
- Tests are associated conservatively; missing evidence is explicit.
- Risk factors and recommendations match LLD rules and are deterministic.

### Gate C — End-to-end browser product

- Offline synthetic sample works without network and is visibly labelled.
- A previously unregistered public GitHub repo + PR within stated limits is resolved to actual base/head SHAs and analyzed from actual snapshots.
- Live graph/diff/contracts/tests/risk/evidence screens are data-driven and do not reuse demo data.
- Cancellation, limits, API errors, unsupported language and partial analysis states are useful and truthful.
- JSON and Markdown download and validate.

### Gate D — CLI and Action parity

- Public PR CLI and local base/head CLI modes both work.
- Config validation and capabilities commands work.
- CLI, browser and Action produce semantically equivalent core results for the same immutable snapshots/config/engine version.
- Action supports `pull_request` and explicit manual dispatch, fork heads and artifacts/summary with read-only permissions.
- No analyzed repository code, tests, dependency installation, build or workflow is executed.

### Gate E — Quality/security/packaging preparation

- CT-001–CT-065 are individually mapped; at least 40 meaningful automated acceptance cases pass and all Critical/High tests pass.
- Playwright browser suite runs and passes; diagnose any flaky startup or Windows-specific issue.
- Node 24.x clean install, lint, typecheck, tests, E2E and build pass without engine overrides.
- Six previous lint warnings are fixed or explicitly justified.
- Archive, CORS, SSRF/redirect, XSS, log-redaction and no-execution security checks pass.
- CI and deployment-preparation configuration are valid; no deploy/publish action has been run.
- README, AGENTS, implementation status, limitations and run instructions match what is actually implemented.

The LLD section 28 has a deployment gate for eventual contest release, but **do not treat deployment as a task to execute now**. Mark the actual live URL, deployed Worker, published CLI/Action release and external production smoke test as pending manual release activities.

## 9. Final response required from Codex

At the end, provide a concise but evidence-based engineering completion report containing:

1. **Completed work:** modules/files changed and the user-visible capabilities now implemented.
2. **Requirement status:** FR-001–FR-034 status, grouped by P0/P1/P2/P3; explicitly identify any partial or deferred requirements.
3. **Test status:** CT-001–CT-065 mapping, actual passed/failed/skipped/unverified counts, commands executed, and test traceability file path. Do not substitute unit-test count for acceptance coverage.
4. **Runtime validation:** exact Node and pnpm versions; state clearly whether Node 24 was actually used.
5. **Quality validation:** lint warnings, typecheck, build, all unit/integration tests, Playwright, CLI tests, Action tests, security tests and benchmarks, with actual outputs/status.
6. **Known limitations:** every unsupported language or relationship, partial OpenAPI cases, unsupported event contracts, migration semantics, and any unverified live GitHub scenario.
7. **Implementation percentage:** refreshed effort-weighted completion percentage and pending percentage, with a short explanation of the weighting method. Keep implementation completion separate from test validation and deployment readiness.
8. **Deployment preparation:** list only configuration/scripts/templates prepared. State explicitly that nothing was deployed or published.
9. **Next steps:** only genuinely remaining work, prioritized by LLD requirement and blocker.
10. **Git state:** confirm that no files were staged, no commits were created, no branch was pushed, and no PR/release was opened. List the current modified/untracked files for the user to review.

Do not claim completion because the app builds or because the test count increased. The central ChangeTrace value is a verifiable chain from an actual PR change to parsed source evidence, impacted dependencies/consumers, contract risks, candidate tests and an explainable release recommendation. Complete that chain first.

**Start now with Phase 0 in this already-open repository and this same Codex conversation. Do not clone, reinitialize, scaffold a replacement, or start over. Audit the actual current working tree, preserve every existing valid or uncommitted change, and then implement the remaining scope phase by phase until the LLD P0/P1 release gates are met or a real external blocker prevents further progress. Leave all changes uncommitted and unstaged for the user.**

## Archive notes

None.

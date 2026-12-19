# Prompt 01 — Codex Master Implementation Prompt — ChangeTrace

## Record metadata

- **Date:** 2026-12-05
- **Commit:** Repository initialization
- **Implementation environment:** Existing local ChangeTrace workspace
- **Project:** ChangeTrace
- **Repository:** [https://github.com/Debarshi-Gupta/change-trace](https://github.com/Debarshi-Gupta/change-trace)

## User prompt text

# Codex Master Implementation Prompt — ChangeTrace

## Mission

You are the principal engineer and implementation agent responsible for building **ChangeTrace** from a completely empty application directory. Implement the supplied Low-Level Design (LLD) as a working, tested, maintainable product. You are expected to create the repository structure, engineering instructions, application code, analysis engine, tests, documentation, and supporting configuration yourself.

This is an **implementation task, not another architecture-planning task**. Do not stop after producing a plan, scaffold, README, or a few demonstration screens. Work through the implementation phases, run the tests and builds, fix failures, and deliver the most complete implementation the environment permits.

The two supplied documents are:

1. `CHANGETRACE_LLD.md` — the authoritative product and engineering specification.
2. `CHANGETRACE_FREE_DEPLOYMENT_PLAN.md` — deployment research and a future deployment runbook. It is **informational only for this task**. Use it to create deployment-friendly configuration and workflow files where useful, but do not deploy or publish anything.

---

## 1. Source-of-truth rules

### 1.1 Authority order

Use this precedence whenever documents, examples, or implementation details differ:

1. **The LLD is the primary authority** for product behavior, scope, architecture, requirements, limits, data models, algorithms, security, interfaces, and acceptance criteria.
2. **The deployment plan is secondary and informational.** It may guide directory layout, build configuration, hosting configuration, environment templates, and future workflow templates only where consistent with the LLD.
3. A necessary technical conclusion may be drawn where the LLD leaves an implementation detail open. Make the smallest reasonable decision, preserve the LLD's intent, and record material decisions in an ADR.
4. Do not silently change product scope or architecture because a different design appears easier.

The deployment plan does not authorize deployment, cloud-account configuration, publishing, release creation, or external side effects in this task.

### 1.2 Read the complete specifications first

Before writing application code:

- Inspect the current working directory and identify the project root.
- Locate and read **the complete contents** of both supplied Markdown specifications. Do not rely on summaries, excerpts, remembered context, or only their executive sections.
- The application directory may be empty while the reference documents are supplied as attachments or outside that directory. Do not mistake an empty application directory for missing reference documents.
- Treat the original specifications as read-only. Do not edit, rename, or overwrite them.
- If a reference document is genuinely inaccessible, do not invent its contents. State exactly which document could not be read and ask for that source before attempting implementation that depends on it.

Create a short implementation map in `docs/implementation-status.md` that maps LLD sections, FR identifiers, major modules, and tests to the work plan. Keep it updated as work is completed. The map is a progress/control document, not a substitute for implementation.

### 1.3 Reconcile known ambiguities in favor of the LLD

Apply these explicit resolutions:

- **GitHub Action manual dispatch:** require a repository identifier/URL and pull request number, then resolve the PR metadata and immutable base/head SHAs through GitHub. Do not require users to supply arbitrary SHAs as a substitute for PR resolution. This follows the LLD's Action contract; ignore the conflicting deployment checklist wording that mentions explicit SHAs.
- **Repository and file limits:** use the LLD's browser limits and runtime-specific CLI/Action limits as the source of truth. Do not copy looser sample limits from the deployment plan over the LLD. Browser baseline includes the proposed 15 MiB compressed archive cap per snapshot, 20,000 archive entries, 1,500 selected supported source/config/spec files, 20 MiB selected text per snapshot, 512 KiB per source file, and 100 changed PR files. CLI limits follow the LLD's CLI table, including its distinct larger local-processing limits. Keep limits configurable where specified and report when they are reached.
- **Shared package naming:** the LLD diagrams refer conceptually to a shared engine; map that concept to the modular packages in the deployment plan (principally `packages/analysis-core`, `packages/contracts`, and `packages/parser-adapters`). Do not create a second, duplicate engine under a different name.
- **Deployment workflow safety:** deployment workflow files may be created, but must be manual-only / explicitly gated. Ordinary pushes and pull requests must not deploy Pages or Workers.
- **Node runtime:** use Node.js 24 for the CLI and JavaScript Action. The Action metadata must use `runs.using: node24`, not a retired runtime.

If you find additional contradictions, follow the LLD, document the resolution in `docs/adr/`, and keep both the product and deployment-support files internally consistent.

---

## 2. First task: create the Codex project instructions yourself

The directory starts without an application project. Before implementing the application, create a root **`AGENTS.md`** containing the durable instructions future Codex sessions must follow. `AGENTS.md` is the Codex-recognized convention; do not create only a file named `Agent.md`.

At minimum, `AGENTS.md` must state:

- `CHANGETRACE_LLD.md` is the implementation source of truth; the deployment plan is informational and does not authorize deployment.
- The product is a deterministic, evidence-based PR impact analysis tool, not an LLM wrapper, runtime call-graph generator, test runner, security scanner, or release approver.
- Keep one shared TypeScript analysis engine for browser, CLI, and GitHub Action.
- Do not execute source code, build scripts, package installation commands, tests, migration scripts, containers, or workflows from analyzed repositories.
- Preserve provenance and confidence for graph edges and findings. Never fabricate a dependency, test association, execution result, benchmark, or completed feature.
- Mark unsupported or unresolved analysis explicitly; `UNKNOWN` is not `LOW`.
- Follow package boundaries, strict TypeScript, deterministic output, validation, testing, security, and reporting requirements in the LLD.
- List the standard install, lint, typecheck, test, E2E, and build commands once known.
- Do not commit secrets, tokens, source archives, real private repository data, local caches, or generated user reports.
- Do not deploy, publish packages, create releases, configure cloud accounts, or trigger deployment workflows during this implementation task.
- Record meaningful deviations and architectural choices as ADRs.

Create the initial root project skeleton and then refine `AGENTS.md` as concrete scripts and conventions are established. The instructions file must be useful to a future agent, not just a copy of this prompt.

---

## 3. Product to implement

ChangeTrace is a PR-centered change-impact and release-confidence workbench. A user enters a public GitHub repository URL and pull request number. The application resolves the real PR metadata and immutable base/head commits, retrieves the actual source snapshots, analyzes changed files and supported source/contract relationships, identifies potential downstream consumers, maps candidate tests, and produces explainable findings and a release-verification recommendation.

The central workflow is:

**actual PR change → changed files/symbols → evidence-backed dependencies and impact paths → contract findings → candidate tests and verification gaps → explainable risk/recommendation → JSON and Markdown report.**

The result must be derived from the submitted PR's actual base and head snapshots. A fixture must never be substituted for a live PR analysis.

The web application also needs bundled, deterministic sample scenarios that work offline and are prominently identified as **precomputed sample/fixture data**. Fixtures exist to make the first-use/judge experience reliable and to verify correctness; they are not the live analysis engine.

### 3.1 Mandatory product boundaries

Implement the LLD's P0 and P1 contest-release scope. Do not implement P2/P3 features merely to increase feature count. In particular:

- Java and TypeScript/JavaScript syntax-aware parsing are initial supported languages.
- Tree-sitter parsing is syntax-aware, not full compiler or runtime semantic analysis. Build a deliberately limited resolver and label its evidence/confidence.
- OpenAPI 3.0/3.1 comparison is in scope according to the LLD's supported rules.
- AsyncAPI/event-contract semantics and database migration compatibility semantics are deferred. Recognize and classify those files and disclose that they are not semantically analyzed.
- Private repository integration, GitHub App/OAuth, AI-generated explanations, runtime traces, historical analysis, and advanced ownership/coverage integrations are deferred unless the LLD explicitly includes a minimal capability disclosure for them.
- Tests are discovered/recommended; they are not executed. Never call a candidate test “passed” or “failed” unless the user separately provided trustworthy execution evidence, which is outside the public web workflow.
- The risk index is a deterministic review heuristic, not a calibrated probability of failure or release safety.
- There is no hosted analysis API, database, central report store, queue, Redis, or paid LLM dependency in the primary design.

Do not silently expand these boundaries.

---

## 4. Target architecture and repository structure

Implement a modular monorepo. Do not introduce microservices or a server-side analysis service.

Use this structure as the initial scaffold, adjusting only when a concrete LLD requirement calls for a well-reasoned change:

```text
changetrace/
├── apps/
│   ├── web/                         # React + Vite static SPA
│   └── archive-worker/              # Cloudflare Worker; archive streaming only
├── packages/
│   ├── contracts/                   # Zod schemas, domain types, report DTOs
│   ├── analysis-core/                # diff, indexing orchestration, graph, impact,
│   │                                # OpenAPI comparison, tests, risk, report rules
│   ├── parser-adapters/              # Tree-sitter grammars/queries and resolvers
│   ├── github-client/                # typed GitHub metadata and PR files clients
│   ├── runtime-browser/              # Web Worker, browser archive and cache adapters
│   ├── runtime-node/                 # Node archive/local snapshot adapters
│   ├── reporting/                    # JSON schema validation and Markdown renderer
│   └── cli/                          # changetrace CLI package
├── action/                           # Node 24 JavaScript GitHub Action wrapper
├── fixtures/                         # synthetic repository snapshots and golden reports
├── docs/
│   ├── adr/
│   ├── security/
│   ├── benchmarks/
│   ├── implementation-status.md
│   └── ...
├── .github/workflows/
│   ├── ci.yml
│   ├── deploy-pages.yml              # manual-only / gated; do not run now
│   ├── deploy-worker.yml             # manual-only / gated; do not run now
│   └── release.yml                  # manual-only / gated; do not run now
├── .nvmrc
├── .env.example
├── .gitignore
├── .npmrc
├── package.json
├── pnpm-workspace.yaml
├── pnpm-lock.yaml
├── tsconfig.base.json
├── README.md
├── AGENTS.md
└── LICENSE                           # only after a defensible license decision
```

The packages must have explicit responsibilities and one-way dependencies. Avoid circular imports. Keep contracts independent of UI and runtime-specific APIs. The core must not import React, DOM, Cloudflare, GitHub Action toolkit, Node filesystem, or browser globals. Use injected interfaces/adapters for I/O, clocks, IDs where needed, and cancellation.

### 4.1 Stack

Follow the LLD stack:

- React 19 + TypeScript + Vite.
- Tailwind CSS and accessible shadcn/ui-style local components.
- `@xyflow/react` for the impact graph, with a synchronized keyboard-accessible list/path alternative.
- Monaco Editor for diff display, lazy-loaded; provide a lightweight fallback if the bundle/performance budget requires it.
- Tree-sitter via `web-tree-sitter` WASM and Java / TypeScript grammars. Verify browser and Node 24 compatibility; use a consistent parser semantics contract across runtimes.
- `fflate` for ZIP processing, wrapped in strict archive validation/resource limits.
- Native `fetch`, Zod schemas, pnpm workspaces.
- Node.js 24 LTS for CLI and GitHub Action.
- Vitest, fast-check, Testing Library, and Playwright for tests.
- IndexedDB only for optional browser-local report/index metadata cache; disabled by default.
- Cloudflare Pages for static assets and one Cloudflare Worker for the narrowly scoped archive stream proxy.

Pin exact dependency versions in `pnpm-lock.yaml`. Choose a compatible, exact pnpm 10.x version and declare it with `packageManager`; do not leave floating ranges or placeholder versions. Keep Node engine range `>=24 <25` and add `.nvmrc` with `24`. Verify API/library usage against official docs where necessary. Do not add Spring Boot, database, queue, Redis, Docker runtime, LLM SDK, or unrelated dependencies.

---

## 5. Implementation requirements

Implement every applicable FR in LLD §3 and all relevant architecture, runtime, security, UI, and data requirements in LLD §§5–21. The following are the major deliverables; use the precise schemas and acceptance criteria in the LLD rather than inventing alternative ones.

### 5.1 Domain contracts and reports

Build the typed domain contracts first:

- Normalized repository and pull request input.
- PR metadata including base/head repository names, refs, SHAs, fork/merged/draft state, timestamps, and source URL.
- Base/head snapshot metadata and bounded source-file maps.
- `FileChange`, symbol changes, graph nodes, graph edges, evidence references, confidence, impact paths, contract models/findings, test candidates, risk findings, completeness/limitations, diagnostics, and the final `AnalysisReport`.
- Versioned JSON report schema and Zod runtime validation.
- Stable identifiers and deterministic sorting. Inject clocks/IDs where needed so golden tests are stable.

Follow the LLD's examples and interfaces, including confidence values `CONFIRMED`, `PROBABLE`, `POSSIBLE`, `UNKNOWN`; edge direction; evidence provenance; finding schema; risk index/factors; recommendation enum; report version, SHAs, engine/parser versions, completeness, and limitations.

Do not place source excerpts or entire repository contents in reports. Use path/range/hash references and retrieve/display excerpts only from the current local snapshot.

### 5.2 GitHub public PR ingestion

The live web path must accept only the LLD's permitted HTTPS `github.com` URL shapes or a GitHub PR URL. Reject other providers, SSH URLs, query/fragment, embedded credentials, unexpected path segments, encoded separators, malformed owner/repo/PR values, and arbitrary archive URLs.

Implement the real flow:

1. Normalize repository URL and PR number.
2. Fetch the real GitHub PR record.
3. Resolve and pin the exact `base.sha` and `head.sha`; do not re-resolve mutable branch names later.
4. Preserve base and head repository full names separately, especially for fork PRs.
5. Paginate PR changed-file metadata and handle its documented cap honestly.
6. Download the base and head ZIP archives for exact SHAs. Use base repo for base archive and head repo for fork head archive. If the fork/head SHA is unavailable, report the specified failure; never substitute a merge commit, current branch tip, fixture, or another SHA.
7. Use the Worker only for the fixed archive route specified in LLD §15.3: `/archive/v1/{owner}/{repo}/{sha}`.
8. Extract and validate both snapshots using bounded, shared archive policy.
9. Pass both actual snapshots, PR metadata, file metadata and config to the shared analysis engine.
10. Render the report from the returned actual analysis result.

The browser calls the GitHub REST API directly for public metadata/files. Do not require a PAT/OAuth token or signup for public analysis. Respect rate limits, ETags, Retry-After and reset timestamps. Never tight-loop retry a rate limit. No token may be put in a `VITE_*` variable or browser code.

### 5.3 Archive Worker

The Worker is a narrow, stateless reverse-proxy-like stream adapter, not a backend and not an analysis engine. Implement only the LLD-defined endpoints (including health/preflight where specified). It must:

- Accept GET/OPTIONS only.
- Validate path segments and immutable SHA format.
- Construct GitHub archive URLs itself; do not accept user-provided target URLs or redirect URLs.
- Follow only a small bounded number of redirects, validating every destination against the documented GitHub/codeload host allowlist.
- Enforce exact allowed-origin CORS without credentialed CORS.
- Stream the archive response; do not buffer, unzip, parse, persist, or log its contents.
- Return safe upstream error mapping and safe headers.
- Enforce declared length where available, while the browser/Node extractor independently counts observed streamed bytes.
- Have no database, KV, R2, Durable Object, token, or arbitrary fetch facility.

Do not treat the Worker as able to parse repositories under its free CPU budget.

### 5.4 Safe archive extraction

Treat every archive and file as untrusted. Implement strict limits for compressed bytes, expanded bytes, entry count, individual file size, compression ratio, path depth and selected files. Reject traversal, absolute paths, encoded traversal, symlinks and unsafe file types. Do not follow links or write outside a controlled temporary root in Node. In the browser, retain bounded in-memory selected text only. Handle truncated/corrupt archives, LFS pointers, submodules, binary files, generated files and oversized content as explicit outcomes.

Never run or evaluate repository code, package scripts, build steps, tests, migrations, workflows, containers, hooks or install commands. Do not load untrusted configuration as executable code. `.changetrace.yml` must be declarative and schema-validated, with no shell expressions or remote includes.

### 5.5 Parsing, indexing and graph

Implement Java and TypeScript/JavaScript support using Tree-sitter grammars and syntax tree queries. Extract, within the LLD's supported subset:

- Package/module declarations, imports/exports, classes, interfaces, methods/functions, signatures, inheritance/implementation relationships, call/reference candidates, framework annotations/conventions where specified, and source ranges.
- Workspace/module/service boundaries from manifests and documented conventions (Maven/Gradle and package workspaces as supported).
- Local import/path resolution with unique resolution marked Confirmed; ambiguous/dynamic/runtime-dependent cases Probable/Possible/Unknown as justified.
- Base/head declarations to identify added, removed, renamed/moved, signature, visibility, type, annotation, body and unresolved symbol changes.

Use the LLD graph schema and direction exactly. In particular, dependency edges are `consumer/dependent → provider/dependency`; reverse impact from a changed provider follows incoming edges. `CONTAINS` is parent→child. `CALLS` is caller→callee and impacted callers are found via incoming edges. Keep `DEPENDS_ON`, `IMPORTS`, `CALLS`, `IMPLEMENTS`, `EXTENDS`, `EXPOSES`, `CONSUMES`, `PRODUCES`, `READS`, `WRITES`, `TESTS`, and other edge types only when supported by evidence.

Each meaningful edge must retain detector, rule version, confidence, source file/range, snapshot SHA, and evidence kind. Implement cycle-safe, depth-bounded reverse BFS with deterministic sorting, duplicate-path handling, caps, and path evidence. Do not claim a complete runtime call graph. Unresolved dynamic dispatch, reflection, DI, generated code, external consumers, unsupported languages and unresolved symbols must remain visible as limitations/Unknown regions.

### 5.6 Diff and contract engines

Classify added, removed, modified, renamed, moved, binary, generated/ignored, config/dependency, contract, migration, test, docs, and unsupported files according to LLD §9. Use PR file metadata plus actual base/head snapshot comparison. If symbol mapping fails, keep the file-level change and explain the limitation.

Implement OpenAPI 3.0.x and 3.1.x parsing and the LLD's canonical operation/schema comparison and compatibility rule table. Include at least the specified removed response property, added required request property, endpoint/method/response/status/auth/enum/requiredness/type/nullability rules. Resolve only supported local `$ref` references. Never fetch external `$ref` URLs. Pair specs conservatively and map consumers only with declared/source evidence; name/path-only matches are Possible, not Confirmed.

AsyncAPI and database migration semantics are not part of the initial release. Detect and classify their files, surface the capability limitation, and do not make semantic compatibility claims. Add the migration detection case required by CT-061 without pretending to understand schema impact.

### 5.7 Test discovery and risk

Discover candidate Java JUnit and TypeScript Jest/Vitest tests using the LLD's evidence rules: imports/references, naming/layout conventions, annotations, explicit mappings, and optional supplied coverage evidence. Every association must include a reason, confidence and evidence. Distinguish candidate/recommended tests from tests actually run, passed, or failed. The web product does not execute repository tests.

Implement the LLD risk-factor accumulation, caps, overall recommendation rules and display caveats. Preserve factor contributions and supporting findings. A missing test message must say that no matching test was discovered in the indexed scope; it must not claim that no test exists anywhere. Unknown analysis is not Low risk.

### 5.8 Reports

Generate validated, versioned JSON and readable Markdown from the same `AnalysisReport`. Include repository/PR/base/head information, changed files/symbols, impact paths, impacted modules/services, contract findings, candidate tests, verification gaps, confidence/evidence, risk factors/recommendation, diagnostics and limitations. Output must be deterministic apart from explicitly variable metadata such as generated timestamp and durations. Sanitize filenames and protect against report injection.

### 5.9 Browser application

Implement all LLD core screens and states: landing/dashboard, repository+PR input, validation, progress/cancel, results overview, impact graph, changes/diff, impacted components/consumers, contracts, tests, risk/evidence, report downloads, capabilities/about, and optional local history/cache only when enabled.

The results screen must let the reviewer follow a changed node to its impacted dependents and inspect the exact edges/evidence that justify the claim. The graph is not decorative. Provide filters, search, path selection, confidence/type legends, zoom/pan/fit, selected-node details, and an accessible keyboard/list alternative. Lazy-load Monaco. Handle partial, unsupported, failed, cancelled, empty, rate-limited, over-limit and offline states. Do not show fabricated percentages or ETAs; report phases and actual counters.

The sample flow must work offline after the static app is loaded and must display a prominent `PRECOMPUTED SAMPLE` or equivalent label. Live analysis must show real PR metadata and exact SHAs, and must never fall back to a sample if network/API/archive/parse fails.

Meet the LLD accessibility/responsive targets for core workflows. Never render repository-controlled HTML as trusted markup. Escape source comments, README text, PR title/body, filenames and other untrusted strings.

### 5.10 CLI

Implement the LLD CLI command surface, including:

```bash
changetrace analyze --repo https://github.com/example-org/example --pr 142
changetrace analyze --local . --base origin/main --head HEAD
changetrace analyze --repo https://github.com/example-org/example --pr 142 --format json,md --out ./changetrace-report --max-files 500
changetrace analyze --local . --base main --head HEAD --no-cache
changetrace config validate --file .changetrace.yml
changetrace capabilities
```

Implement the documented validation, local base/head SHA handling, output files, limits, ignore/config options, cancellation, structured logs, and exact exit codes from LLD §17. Local mode must not run hooks or build/test scripts. Do not include uncommitted working tree changes unless the LLD explicitly supports them.

### 5.11 GitHub Action

Implement the Node 24 JavaScript Action, with `action/action.yml`, bundled `dist/index.js`, the LLD input/output contract, and tests. It must use the same analysis core and report serializer as the CLI/browser. It resolves PR metadata and immutable base/head SHAs, supports fork PRs safely, downloads archives, writes JSON/Markdown report files and `$GITHUB_STEP_SUMMARY`, and leaves artifact upload to the workflow. Do not post comments or write checks in the initial release.

Use least privilege (`contents: read`, `pull-requests: read` where required); do not use `pull_request_target`; do not checkout or execute PR code; do not install target-repository dependencies. For `workflow_dispatch`, require the repository and PR number inputs and resolve SHAs from GitHub. Verify behavior for forks and missing/deleted head repositories.

### 5.12 Config, cache and diagnostics

Implement `.changetrace.yml` v1 using Zod/JSON Schema and the LLD's declarative schema. Unknown keys are warnings; unsupported schema version is a validation error. No executable hooks, remote imports, arbitrary paths, or commands.

Implement optional IndexedDB cache keyed by repository, base/head SHA, engine version and config hash. Keep cache disabled by default. Store report/index metadata only, not source content. Use the LLD TTL/size/count/eviction policy, handle browser quota errors non-fatally, and implement a clear-local-data control. No central cache or database.

Emit structured phase timings/counters and safe reason codes. Never log tokens, archive content, source excerpts, private source or secret environment values.

---

## 6. Testing is a release requirement, not a finishing extra

Implement the complete LLD testing strategy. Preserve the exact test identifiers `CT-001` through `CT-065` and the requirements-to-test traceability matrix in code/docs. The LLD includes concrete inputs and expected outcomes for all 65 cases; turn those into automated tests, not merely a checklist.

Use:

- Vitest for unit/integration/parser/contract/risk/report tests.
- fast-check for graph/path/diff/limit properties.
- Testing Library for React component and interaction tests.
- Playwright for browser E2E, offline fixture, public-PR orchestration with mocked network, accessibility-critical interactions, cancellation and download workflows.
- Worker tests for route validation, redirects, streaming, CORS and upstream failures.
- CLI tests for argument validation, local/public modes, output files, cancellation and exit codes.
- Action tests for PR events, forks, workflow dispatch, read-only permissions, artifacts/summary and parity.
- Security/fuzz tests for archive traversal, symlink, ZIP bombs, malformed ZIP, oversized inputs, XSS/prompt-injection source content, URL validation and SSRF attempts.

At minimum implement all CT-001–CT-065, including:

- Actual immutable SHA and fork handling.
- PR pagination and documented maximum.
- Archive corruption, traversal, symlink, ZIP bomb, LFS/submodule and count/size caps.
- Java and TS/TSX AST extraction, dynamic import handling, local import resolution, ambiguous overloads.
- Cycle-safe and transitive reverse traversal.
- Maven/service discovery.
- OpenAPI 3.0/3.1 and all specified compatibility cases, external `$ref` refusal and conservative consumer mapping.
- JUnit/Vitest discovery, missing-test evidence and coverage SHA mismatch.
- Deterministic risk and insufficient-evidence behavior.
- JSON schema and Markdown evidence completeness.
- Accessible graph alternative, diff fallback and source evidence drawer.
- Offline precomputed fixture and real unknown public PR path without fixture fallback.
- Rate-limit handling, cancellation, CLI/web parity, Action/manual-dispatch validation and web/CLI/Action report parity.
- Migration detection only and AsyncAPI unsupported disclosure.
- IndexedDB version isolation and clearing.

The default CI suite must not depend on network access or a live personal GitHub token. Use mocked GitHub responses and deterministic fixture archives for stable tests. Add a separately opt-in live smoke test against a controlled public test repository when an explicit environment variable is provided. If that live external test cannot be run in the current environment, document it as not run; never claim it passed. The implementation must still exercise the real public GitHub code path using mocked API/archive transports.

Meet the LLD coverage targets: at least 85% line coverage for graph and risk modules and at least 75% for parser extraction packages, with coverage reports generated. Do not game coverage with trivial tests. Add property tests and targeted regression tests for every discovered defect.

### Required test gates

At each phase, run the smallest relevant suite; before declaring completion run all of:

```bash
pnpm lint
pnpm typecheck
pnpm test
pnpm test:e2e
pnpm build
```

Also run relevant Worker, CLI and Action-specific commands; run package-level coverage and security/fuzz suites. If a command fails, diagnose and fix it. Do not delete or weaken tests merely to make CI green. If an environment limitation prevents a test, preserve the test, report the exact limitation and mark it not run—not passed.

---

## 7. Documentation and engineering evidence

Create and maintain the following as part of implementation:

- `README.md`: what it does, live-vs-fixture distinction, feature/capability matrix, exact limits, setup, commands, screenshots or diagrams where useful, CLI, Action, data/privacy/security, known limitations and future deployment path. Do not claim anything that is not implemented and tested.
- `AGENTS.md`: project-specific Codex instructions as specified above.
- `docs/architecture.md`: actual package/runtime architecture and diagrams, kept consistent with code.
- `docs/adr/ADR-001-*.md` and further ADRs for material decisions/deviations.
- `docs/security/threat-model.md`: actual mitigations and residual risks.
- `docs/implementation-status.md`: requirements/phases/tests status with links to evidence.
- `docs/benchmarks/`: measured results only, including device/runtime, fixture, input sizes, p50/p95 and commands; never invent numbers.
- Example `.changetrace.yml` and validated JSON/Markdown reports from synthetic fixtures.
- A contribution/development guide if it materially helps future maintainers.

Keep contest evidence genuine. Record actual Codex-assisted milestones, debugging, failing/passing tests, design decisions, security findings, benchmarks and corrections. Do not fabricate agent sessions, logs, model/reasoning metadata, test runs, user feedback or benchmark results. Do not publish private data or hidden model reasoning.

---

## 8. Deployment-related files are allowed; deployment itself is prohibited

The deployment plan is informational only. You may create files needed to make a later deployment straightforward and reproducible, including:

- `.env.example` with placeholders only.
- `.nvmrc`, pnpm workspace/configuration, TypeScript/Vite/Tailwind configuration.
- `apps/archive-worker/wrangler.jsonc` with non-secret placeholder variables and a compatibility date appropriate to implementation time.
- `apps/web/public/_redirects` and `_headers` where appropriate.
- `.github/workflows/ci.yml` for normal CI.
- `.github/workflows/deploy-pages.yml`, `deploy-worker.yml`, and `release.yml` as **manual-only and explicitly gated templates**.
- `action/action.yml` and the action bundle build process.
- package/release scripts and a future deployment runbook if needed.

Do **not** perform any of the following in this task:

- Do not log in to Cloudflare or any hosting provider.
- Do not create or modify cloud resources, Pages projects, Workers, custom domains, secrets, account settings, billing settings, DNS, or provider tokens.
- Do not run `wrangler deploy`, `wrangler pages deploy`, or any equivalent deploy command.
- Do not connect the repository to Cloudflare or trigger a Pages/Worker deployment.
- Do not publish to npm, Docker registries, GitHub Marketplace, or any package registry.
- Do not create GitHub releases, tags for publication, Marketplace listings, or public deployments.
- Do not run deployment workflows. Ensure they cannot run automatically on ordinary pushes/PRs; use `workflow_dispatch` plus explicit required gate inputs or protected environments.
- Do not request or store credentials. All `.env.example` values must be placeholders; `.env*` secrets must be gitignored.
- Do not require a database, LLM API key, or paid hosting for core functionality.

The final product should be locally runnable and deployment-ready, but **not deployed**. Deployment credentials and user approval are outside this task.

---

## 9. Implementation sequence and exit gates

Work in dependency order. Do not skip ahead to visual polish while foundational correctness is missing. Do not stop after describing this sequence; execute it.

### Phase 0 — Inspect, bootstrap and govern

**Tasks**

- Read the two specifications completely.
- Verify the working directory and initialize Git only if it is not already a repository and doing so is safe.
- Create root `AGENTS.md` first.
- Create monorepo structure, pnpm workspace, Node 24 settings, TypeScript base config, root scripts, lint/format/test/build tooling.
- Create implementation map and initial ADRs for the LLD architecture/runtime split and package boundaries.

**Exit gate**

- Clean install works from lockfile.
- Each workspace package is discoverable by pnpm.
- Lint/typecheck/test/build scripts exist and run (empty test suites are not considered feature completion).
- AGENTS.md accurately describes real commands and constraints.

### Phase 1 — Contracts, fixtures and deterministic kernel

**Tasks**

- Implement domain types, Zod schemas, report schema/versioning, stable IDs, deterministic sorting and core interfaces.
- Create synthetic multi-service repository fixtures covering Java/TS dependencies, direct/transitive impacts, OpenAPI changes, JUnit/Vitest candidates, missing test evidence, unresolved dynamic dependency, unsupported language, migration detection and AsyncAPI unsupported disclosure.
- Create fixture metadata and golden expected reports.
- Build report serializer and JSON/Markdown output.

**Exit gate**

- Schema validation and golden reports pass.
- Fixture mode is deterministic, offline, explicitly precomputed, and has no network dependency.

### Phase 2 — GitHub ingestion and safe snapshots

**Tasks**

- Implement URL/PR input schemas and validation.
- Implement typed GitHub REST client, PR resolution, fork/head/base semantics, PR file pagination, ETag/rate-limit/error handling.
- Implement Worker stream route and CORS/redirect restrictions.
- Implement bounded browser/Node ZIP extraction and source inventory.
- Implement archive and GitHub error codes with useful user guidance.

**Exit gate**

- CT-001–020 pass.
- A previously unregistered public repo + PR can flow through the real code path using actual GitHub HTTP protocol logic; normal automated tests can mock transport.
- Base/head SHA and fork behavior is proven by tests; malicious archives fail safely.

### Phase 3 — Language parsing and dependency graph

**Tasks**

- Implement Tree-sitter WASM runtime loading and pinned Java/TypeScript/JavaScript grammar assets for browser and Node.
- Implement parser adapter interfaces, AST extraction, source ranges, module/service discovery and bounded local resolution.
- Implement graph construction, edge provenance/confidence, graph invariants and reverse impact BFS.
- Implement file/symbol change classification across base/head.

**Exit gate**

- CT-021–029 and graph property tests pass.
- Direct and transitive impact paths point to exact fixture evidence.
- No Confirmed edge is created from a name-only or unresolved relationship.

### Phase 4 — Contracts, tests and risk

**Tasks**

- Implement OpenAPI discovery/parser/canonical model and every LLD compatibility rule.
- Implement consumer mapping with confidence/provenance.
- Implement Java/TypeScript test discovery and conservative associations.
- Implement verification-gap findings, risk contributions, recommendation rules and limitations.

**Exit gate**

- CT-030–045 pass.
- Breaking contract fixtures identify affected consumers only when evidence exists.
- Candidate tests are never marked executed.
- Scores/recommendations are deterministic and their reasons are inspectable.

### Phase 5 — Browser UX and live PR vertical slice

**Tasks**

- Build React/Vite app shell, accessible design system, routing and landing/input/progress screens.
- Add Web Worker orchestration, typed progress events, cancellation, archive downloads and error handling.
- Build results overview, graph, changes/diff, contracts, tests, risk/evidence and report screens.
- Add offline fixture picker, capabilities and privacy/limits page.
- Add optional IndexedDB cache disabled by default.

**Exit gate**

- CT-048–054 and full browser E2E pass.
- A fixture can be inspected offline.
- A live supported public PR displays actual PR title/state/base/head SHAs and the report comes from downloaded base/head snapshots.
- A live failure never falls back to fixture data.
- Graph/evidence interactions are usable with keyboard and screen-reader-friendly alternative.

### Phase 6 — CLI and GitHub Action

**Tasks**

- Implement Node runtime adapters, public PR archive ingestion, local Git snapshot mode and CLI commands.
- Implement Node 24 Action with safe PR event/manual-dispatch handling, fork support, report files and step summary.
- Bundle Action dependencies into `action/dist/index.js` using a pinned bundler.
- Implement canonical report parity tests across browser, CLI and Action.

**Exit gate**

- CT-055–058 and CT-065 pass.
- CLI works against fixture/local test repositories and handles exit codes.
- Action is read-only, has no `pull_request_target`, never executes target code and produces reports/summary.
- Manual dispatch uses repository + pull number to fetch exact SHAs from PR metadata.

### Phase 7 — Security, performance and hardening

**Tasks**

- Complete archive fuzzing and security cases.
- Review SSRF, XSS, prompt injection, CORS, rate limiting, token/secret leakage, temporary files, cache privacy and dependency supply chain.
- Measure graph/parser/report performance against representative fixtures and tune only from evidence.
- Add diagnostics, phase counters, accessibility checks, failure-path tests and resilient cancellation.

**Exit gate**

- CT-059–064 and relevant security/property/performance suites pass.
- Coverage targets are met or exact gaps documented with reason.
- Benchmarks contain real reproducible measurements.
- No repository-controlled code is executed.

### Phase 8 — Local release readiness (not deployment)

**Tasks**

- Complete README, capability disclosure, user quickstarts, configuration examples and development instructions.
- Make deployment workflow templates manual-only/gated and verify they are not part of ordinary CI execution.
- Verify static web build, Worker build, CLI package and Action bundle locally.
- Create a clean-machine reproduction script/checklist.
- Run complete test/build suite and inspect final diff/status.

**Exit gate**

- LLD handoff acceptance criteria are satisfied as far as the local environment permits.
- `pnpm install --frozen-lockfile`, lint, typecheck, tests, E2E and all builds pass.
- No deployment, publishing, cloud-account change, tag/release or credential setup has occurred.
- README claims match real functionality and explicit limitations.

---

## 10. Working method and decision discipline

- Start by establishing a concrete task checklist from the LLD FRs, roadmap and test IDs. Then implement; do not spend the task repeatedly rewriting plans.
- Work in small, reviewable steps. After each logical unit, run its tests and typecheck. Fix regressions before moving forward.
- Use high reasoning effort for architecture, security, archive handling, parser semantics, graph algorithms, contract compatibility, risk behavior and cross-runtime parity. Use ordinary effort for routine UI/components/configuration. Do not use an LLM to generate factual graph relationships or risk findings.
- You may delegate independent work only when the environment provides reliable subagents and package boundaries are stable. The primary agent owns integration, shared contracts and final verification.
- Prefer precise, boring code over speculative abstractions. Keep functions cohesive and error types typed. Validate all external input at boundaries.
- Do not use regex as the primary parser for Java/TypeScript. Do not claim semantic compiler resolution when only AST parsing was done.
- Do not add an abstraction/library without a concrete requirement. Keep runtime adapters small and engine pure.
- Do not leave critical P0/P1 paths as TODOs, mocks, hard-coded fixture responses or “coming soon” screens. A mocked transport is acceptable in tests; live product adapters must be real.
- Never claim tests, builds, benchmark runs, live PR analysis or security reviews succeeded unless actually executed in this environment. Maintain a record of command, date, result and any limitation.
- Do not hide limitations. If part of a P0/P1 feature cannot be completed safely, implement a precise unsupported/partial state, add tests, update capability disclosure and implementation-status, and explain the blocker. Do not invent success.
- Keep the UI coherent and functional; do not substitute a decorative architecture graph for a traceable impact graph.
- Do not ask the user to decide routine implementation details. Draw logical conclusions from the LLD, document material assumptions, and continue. Ask only if a genuinely blocking, irreversible, credential, ownership/license or destructive decision cannot be safely resolved from the specs.

---

## 11. Final delivery report

When implementation reaches the local release-readiness gate, provide a concise but factual report containing:

1. What was built and the implemented user journeys.
2. The resulting project/package structure.
3. The exact commands to install, run the web app, run the CLI, run tests and build all packages.
4. The status of every LLD P0/P1 requirement, grouped as implemented, partial, or not implemented, with reasons.
5. CT-001–CT-065 test status; include tests not run and why.
6. Lint/typecheck/unit/integration/E2E/build results with actual commands and outputs summarized.
7. Security controls and remaining risks.
8. Actual benchmark results, or explicitly state that benchmarks were not run.
9. Files created for future deployment and the commands that would be used later, clearly labelled **not executed**.
10. Explicit confirmation that no deployment, cloud resource creation, package publication, GitHub release, or credential configuration was performed.

Do not describe the implementation as complete if release gates remain open. Do not finish with only a proposal or list of future tasks: implement as much of the LLD as possible first, then report any genuine remaining limitations.

**Begin now by inspecting the empty project directory, locating and reading both specifications in full, and creating the root `AGENTS.md`. Then execute the phases above in order.**

## Archive notes

None.

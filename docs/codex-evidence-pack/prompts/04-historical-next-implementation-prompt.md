# Prompt 04 — ChangeTrace — Continue Implementation to LLD v1.0.0 Completion

## Record metadata

- **Date:** 2026-12-06
- **Commit:** #3
- **Implementation environment:** Existing local ChangeTrace workspace
- **Project:** ChangeTrace
- **Repository:** [https://github.com/Debarshi-Gupta/change-trace](https://github.com/Debarshi-Gupta/change-trace)

## User prompt text

# ChangeTrace — Continue Implementation to LLD v1.0.0 Completion

## Mission

Continue implementing the **existing ChangeTrace repository in this already-initialized Codex session**. This is a continuation task, not a new project. The working directory is already the cloned repository (previously reported as `D:\change-trace`). The first implementation pass and the follow-up parser/graph pass have already changed the working tree.

Your task is to inspect the current local state, preserve all valid work, correct any drift from the authoritative Low-Level Design (LLD), and implement and verify the remaining mandatory P0/P1 scope.

**Do not restart, re-scaffold, or rewrite the project. Do not commit, push, publish, release, deploy, or stage any changes.** I will review, commit, and push the work myself.

The central product outcome is:

> Given a Git repository and two immutable revisions, ChangeTrace must produce a deterministic, explainable chain from Git changes to parsed symbols, evidence-bearing dependency relationships, direct and transitive impact, API contract changes, candidate tests, verification gaps, risk and confidence, and a versioned report.

A parser that merely recognizes syntax, a graph containing only changed-file nodes, or a UI that displays a synthetic graph is not sufficient to claim this outcome is implemented.

---

# 1. Non-negotiable operating rules

## 1.1 Continue the current repository and session

1. Use the existing cloned repository and current Codex conversation.
2. Do not create a new project, repository, workspace, branch, or monorepo.
3. Do not recreate `AGENTS.md`, the workspace, package structure, lockfile, existing app, or working modules unless the audit proves a specific file is missing or incorrect.
4. Read the current root `AGENTS.md`, README, implementation status, implementation audit, current configuration, and relevant source before editing.
5. Treat the latest local working tree as potentially containing valuable uncommitted changes from earlier Codex work. **The local tree is more authoritative than the public GitHub `main` branch for determining what is already implemented.**
6. Do not assume the public GitHub repository contains the latest work. Earlier Codex output explicitly reported unstaged and untracked changes.

## 1.2 Git safety — strict prohibition

You may edit files and run local tests/builds, but:

- Do not run `git add` or otherwise stage any file.
- Do not run `git commit`, `git push`, `git tag`, `git merge`, `git rebase`, `git cherry-pick`, or create a pull request.
- Do not deploy or publish anything.
- Do not run `git reset`, `git clean`, `git checkout`/`git switch` to discard or replace working-tree content, `git stash`, or any command that could destroy or hide existing work.
- Do not overwrite or delete untracked files merely because they are absent from the last commit.
- Do not amend or rewrite the existing commit history.
- Do not modify remote settings, secrets, repository permissions, Cloudflare settings, npm settings, or GitHub account configuration.

You must inspect and preserve the current Git state. At the start and end, record `git status --short` and `git diff --stat`. If a command might stage files implicitly, do not use it. Do not create a commit even if all tests pass.

## 1.3 No deployment or publishing

The deployment plan is informational only. You may create or fix local configuration and CI/release workflow files required to make a future deployment possible. You must not:

- deploy Cloudflare Pages or Workers;
- create/update hosted services, databases, buckets, secrets, DNS records, or accounts;
- publish npm packages, Docker images, GitHub Releases, tags, or Action versions;
- run production deployment/release workflows;
- claim a deployed URL or production integration was verified.

A local Wrangler dry-run/build is allowed if it stays within the workspace and does not need account credentials. If the environment blocks it, record that fact and continue with other validation.

## 1.4 Security boundary

Never execute any source code, package script, build script, test, install hook, workflow, annotation processor, or arbitrary command from a repository being analyzed. Do not run `npm install`, `pnpm install`, `mvn test`, Gradle, Maven builds, `gradle`, or tests **inside the analyzed target repository**. The JavaParser adapter itself is ChangeTrace-owned code and may be built/tested as part of this project. Treat all target repository files and metadata as untrusted data.

---

# 2. Specification authority and important reconciliation

Read the complete `CHANGETRACE_LLD.md` supplied earlier in this task/conversation. If a copy exists in the repository or working directory, compare it with the supplied authoritative LLD and report any version/hash mismatch. Do not silently substitute another draft. Also read `CHANGETRACE_FREE_DEPLOYMENT_PLAN.md`, but use it as **informational deployment guidance only**.

Authority order:

1. **Authoritative:** supplied `CHANGETRACE_LLD.md` v1.0.0, especially normative requirements, accepted ADRs, interface contracts, test definitions, safety constraints, and release gates.
2. **Informational only:** `CHANGETRACE_FREE_DEPLOYMENT_PLAN.md`. It may guide future configuration and packaging preparation, but cannot override the LLD or authorize deployment.
3. Current source code, current tests, prior implementation notes, and this continuation prompt are evidence or execution guidance, not permission to weaken the LLD.

## 2.1 Correct the requirement-numbering drift before further implementation

The authoritative LLD version supplied for this work has 34 functional requirements with these meanings:

- `FR-013` = safe resolution of OpenAPI `$ref` (internal JSON Pointer resolution; detect cycles; block external/network refs).
- `FR-026` = downloading JSON and Markdown reports.
- `FR-033` = cancellation/SIGINT/SIGTERM and stopping child processes/workers.
- `FR-034` = release artifact preparation/publication requirement; implement the local workflow/configuration preparation but do **not** execute publication in this task.

The latest Codex completion response described `FR-013` as service/module discovery, `FR-026` as caching, and `FR-033`/`FR-034` as deferred features. That mapping does **not** match the authoritative LLD version supplied here. Inspect the actual LLD available to you and correct `docs/implementation-audit.md` and `docs/implementation-status.md` to match it. Do not carry forward incorrect requirement IDs.

The authoritative LLD does not mandate IndexedDB. It allows process-local memoization and an optional persistent local cache keyed by content hash, adapter/parser version, and relevant configuration (see LLD cache/performance sections). Do not invent IndexedDB as a required release feature. Implement a safe, disposable local cache only to the extent justified by the LLD; it is never the source of truth.

The LLD does not mandate a separate manifest-discovery subsystem. Service/module nodes can be explicit mappings from `changetrace.config.json`; otherwise directory/package boundaries may be shown as inferred groupings, never as proven deployable services. Do not spend time implementing a new manifest format unless the supplied LLD explicitly requires it.

## 2.2 Reconcile the parser architecture with accepted ADRs

The authoritative LLD accepts:

- **Java:** JavaParser + JavaParser Symbol Solver in a shaded JAR, launched by Node as a bounded Java 21 child process using a versioned JSON Lines protocol. It must not build or execute the analyzed repository.
- **TypeScript:** TypeScript Compiler API using `Program`/`TypeChecker` over local source files, honoring `tsconfig.json` where available and using documented deterministic fallback settings otherwise.

The latest Codex response says the current work uses Tree-sitter WASM for Java, TypeScript, TSX and JavaScript. Tree-sitter may provide syntax parsing, but the LLD's accepted ADRs explicitly select JavaParser/Symbol Solver and the TypeScript Compiler API because ChangeTrace requires local symbol/type/module resolution. Do not equate a syntax tree or syntactic import edge with semantic call/reference resolution.

**Required action:** audit the actual parser implementation against the exact extraction requirements and ADR-002/ADR-003. Preserve the existing normalized parser contract, useful query fixtures, diagnostics and source-location model. Reuse any work that is genuinely compatible. Where Tree-sitter does not meet the LLD semantics, implement or migrate the canonical Node/CLI/Action analysis path to the mandated JavaParser and TypeScript Compiler API adapters. Avoid two conflicting canonical graph implementations. Tree-sitter may remain only as a clearly bounded optional syntax utility if it has demonstrated value and does not create divergent reports or violate package boundaries; it must not be presented as a substitute for the accepted LLD adapters.

The LLD's browser demo is a static viewer of committed, precomputed fixture reports. Full analysis is local/CI via the shared engine. Do not expand or rely on browser-side arbitrary-repository scanning or a hosted parser service as the v1 architecture. Existing browser Worker/archive Worker work may be retained only if it is isolated, does not undermine the prescribed architecture, does not create an unsupported promise, and does not delay P0/P1 completion. Do not deploy it.

## 2.3 Explicit v1 boundaries

Follow the LLD non-goals. Do not add these as required work:

- hosted live scanning of arbitrary GitHub repositories from the website;
- a hosted analysis backend, queue, database, auth system, or cloud report store;
- private-repository OAuth/GitHub App integration;
- AsyncAPI/Kafka event compatibility;
- database migration compatibility (Flyway/Liquibase/SQL semantics);
- runtime tracing or a complete runtime call graph;
- additional programming languages beyond the specified Java and TypeScript scope;
- LLM-generated facts, risk decisions, or explanations.

If any of these already exist partially, do not expand them. Clearly mark them experimental/outside v1 or remove their prominence from the core workflow only if necessary to restore LLD consistency. Do not break working v1 functionality unnecessarily.

---

# 3. First task: audit the real local state before editing

Before implementation, perform a focused, evidence-based repository audit.

1. Record:
   - `git status --short`
   - `git diff --stat`
   - whether any staged changes exist (`git diff --cached --stat` is read-only)
   - Node, npm, pnpm, Git and Java versions (`node -v`, `pnpm -v`, `git --version`, `java -version`, `mvn -version` only if Maven is relevant).
2. List modified and untracked files. Do not assume the prior response's file list is still current.
3. Read root and package `AGENTS.md` instructions, package manifests, lockfile, TypeScript configs, Java parser files, config schema, action metadata, CI workflows, current tests, implementation audit/status, README and report schema.
4. Inspect the exact source paths and call graph for:
   - snapshot analysis orchestration;
   - parser adapter interfaces and current Tree-sitter integration;
   - Java parser process protocol (if any);
   - TypeScript compiler integration (if any);
   - source-graph builder and edge resolver;
   - diff-to-symbol mapper;
   - reverse impact algorithm;
   - OpenAPI discovery/ref resolver/compatibility analyzer;
   - test discovery and association;
   - risk and confidence calculations;
   - canonical report serializer/validator;
   - CLI command implementation;
   - GitHub Action wrapper and event handling;
   - UI graph/evidence/report screens;
   - fixture generation and test harness.
5. Run baseline checks only after inspecting scripts and confirming they operate on the ChangeTrace project, not an analyzed user repository.
6. Compare each existing module to the LLD requirement and the latest Codex response. Distinguish `Implemented`, `Partial`, `Missing`, `Unverified`, and `Not applicable to v1`.
7. Produce a short internal work plan ordered by dependencies. Then start implementing; do not stop after the audit or ask the user to approve each routine step.

If the local tree contains work newer than the public `main` branch, preserve it and use it. Never restore files from remote just because the public branch is stale.

---

# 4. Current reported state to use as an audit starting point (not as proof)

The previous Codex pass reported the following additions. Verify each in the local tree; do not blindly assume every claim is correct:

- Tree-sitter WASM parsing for Java, TypeScript, TSX and JavaScript, with diagnostics and source ranges.
- Some source-graph edges for unique imports and selected Java inheritance relationships.
- Bounded reverse impact paths.
- Shared snapshot analysis called from Node and browser, plus a Chromium report-parity test.
- A live impact view driven by report graph/path/confidence/evidence.
- Version 1 declarative config validation and a JSON Schema.
- CLI capabilities/config-validation commands and Action input tests.
- Playwright E2E configured in CI; three Chromium E2E tests reportedly passed.
- Node 24.22.1 and pnpm 10.34.9; typecheck, lint (zero warnings), workspace build, 50 unit tests and three E2E tests reportedly passed.
- The prior audit reported 20 Pass, 15 Partial and 30 Unverified in a 65-case mapping, and approximately 54% P0/P1 implementation completion.

The above is a starting point only. Validate it against source, test output and the authoritative LLD. Do not inflate completion based on code presence alone.

---

# 5. Implementation priorities — complete the real end-to-end analysis chain

Work in vertical slices. Do not merely add disconnected parser methods or more UI. Every slice must connect to canonical reports and user-visible evidence.

## Phase A — Canonical parser adapters and normalized artifacts (highest priority)

### A1. Java adapter (LLD FR-005)

Implement the JavaParser + Symbol Solver adapter exactly as specified in LLD Sections 9, 17 and ADR-002.

Required behavior:

- Build a ChangeTrace-owned shaded JAR with pinned JavaParser/Symbol Solver versions and license notices/SBOM as specified.
- Run it from Node using `child_process.spawn` with an argument array, never a shell command string.
- Define and validate a versioned JSON Lines request/response protocol. Include protocol version, file/project identity, source payload or safe file reference, configured language level/source roots, declarations, relation candidates, source ranges, diagnostics and parser status.
- Enforce timeout, heap/resource limits, bounded stdout/stderr and cancellation. Terminate the child cleanly on timeout/SIGINT/SIGTERM.
- Parse Java declarations, package/imports, classes/interfaces/enums/records as supported by pinned JavaParser, fields, methods, constructors, annotations, inheritance/implementation, method invocations and method references.
- Use Symbol Solver for local source-root resolution where possible. Do not download external dependencies, resolve arbitrary remote artifacts, run Maven/Gradle in analyzed repositories, or claim complete Spring DI/reflection/runtime resolution.
- Preserve unresolved/ambiguous/external references with explicit diagnostics and confidence. Never fabricate local target symbols.
- Isolate a malformed file so valid files continue; reflect partial coverage.
- Extract JUnit test method metadata without executing tests.

Implement and pass all relevant Java parser cases from the LLD (`CT-JAVA-*`), including method invocation resolution, interface implementation, unresolved symbols, malformed files, annotation/DI limitations and test-method extraction.

### A2. TypeScript adapter (LLD FR-006)

Implement the TypeScript Compiler API adapter using `Program`, AST traversal and `TypeChecker` as specified in LLD Section 10 and ADR-003.

Required behavior:

- Use the target repository's `tsconfig.json` if present and safe to parse as data; do not execute project scripts or install dependencies.
- Support documented deterministic fallback compiler options when no tsconfig exists.
- Resolve relative imports, exports, re-exports/barrels, configured path aliases, local symbol references, class/interface relationships, function/method call sites, type references and literal dynamic imports.
- Preserve unresolved imports, computed dynamic imports, external package symbols and invalid tsconfig errors as diagnostics/unknowns.
- Handle circular imports without infinite traversal.
- Support TypeScript and the explicitly scoped TSX/JavaScript handling only to the extent documented by the LLD; do not silently claim full JS framework semantics.
- Do not execute application code, package manager hooks or bundlers.

Implement and pass the LLD `CT-TS-*` cases, including alias resolution, re-export chains, function invocation, invalid tsconfig, unresolved imports, dynamic imports and cycles.

### A3. Shared parser contract (LLD FR-007)

Keep one language-neutral normalized artifact contract for all adapters. It must include:

- stable symbol ID, kind, qualified name, language, file path and exact source range;
- module/package context;
- relation candidates with direction, relation kind and resolution state;
- provenance (`adapter`, adapter version, parse method, source range, supporting syntax/identifier);
- confidence/evidence class and unresolved reason;
- per-file diagnostics and supported/unsupported/partial status.

Add schema validation and adapter contract tests. Parser adapters must not import graph, risk, report, CLI, or UI implementation modules.

## Phase B — Base/head indexing, graph construction and change mapping

### B1. Parse both revisions correctly

- Analyze the base and head source snapshots independently using the same immutable revision pair and config.
- Build deterministic file/symbol indexes for each snapshot.
- Do not build only a head graph and infer deletions from it.
- Use content hashes and normalized paths consistently; handle renamed/moved files and deleted declarations.
- Apply the LLD file/resource exclusions and limits. If a file is skipped, record why and include it in coverage denominators where required.

### B2. Build the evidence graph (LLD FR-008)

Use the LLD's graph model and **consumer → dependency** edge direction. Reverse impact traversal must use reverse adjacency from a changed dependency to its consumers.

Required node/edge behavior:

- normalized package/module/service/file/class/interface/method/function/API/schema/test entities where supported;
- `CONTAINS`, `IMPORTS`, `CALLS`, `IMPLEMENTS`, `INHERITS`, and supported contract/test relationships;
- deduplicate nodes/edges deterministically;
- every edge endpoint must exist;
- every meaningful edge must carry provenance/source range, adapter/detection method, resolution state and confidence;
- unresolved relation candidates remain visible as unresolved evidence, not false resolved edges;
- explicit `changetrace.config.json` service/module mappings are treated as explicit configuration evidence; inferred package/directory groupings are labelled inferred, not verified services.

Implement graph invariants/property tests, deterministic sorting, cycle safety and bounded graph construction.

### B3. Map Git diff hunks to symbols (LLD FR-009)

Map base/head diff records and line ranges to stable changed symbols:

- added/removed/modified methods, functions, types and fields;
- signature changes, rename/move handling and ambiguous mappings;
- file-only fallback when symbol mapping cannot be established;
- deleted symbols must be seeded from the base graph; added/modified symbols from head/base comparison as appropriate;
- preserve changed file and hunk evidence.

Never label a file as fully analyzed if it was not parsed or mapping failed. Include precise mapping diagnostics.

### B4. Direct and transitive impact (LLD FR-010/FR-011)

- Implement bounded reverse BFS/closure using consumer→dependency edge storage and reverse adjacency.
- Return direct and transitive impacted components, shortest or deterministic selected paths, depth and edge evidence.
- Exclude disconnected/unrelated nodes.
- Terminate on cycles; deduplicate impacted components.
- Enforce configured depth/node caps. Mark result truncated/partial when a cap is hit.
- Path confidence must be no higher than its weakest edge. Never upgrade heuristic evidence to confirmed.
- Explain direct syntax-backed relations, resolved-symbol relations, inferred grouping, heuristic associations and unresolved references separately.

The central acceptance demonstration is a real source fixture where changing a Java/TypeScript symbol identifies a direct consumer and a second-hop transitive consumer with correct file/line evidence, while excluding an unrelated module.

## Phase C — OpenAPI contract completeness (LLD FR-012–FR-015)

Audit the existing comparator against the LLD's exact OpenAPI 3.0.x/3.1.x supported subset. Keep support bounded and explicit. Do not claim support for OAS versions/features not covered by tests.

Implement the LLD contract cases and rule IDs, including as applicable:

- contract discovery and deterministic base/head pairing;
- safe internal JSON Pointer `$ref` resolution, cycle detection, blocking external refs and malformed refs without network access;
- removed/renamed response properties;
- newly required request properties;
- endpoint/path and HTTP method removal/change;
- request/response schema and type changes;
- status-code/response changes;
- parameters, requiredness and enums;
- authentication/security requirement changes;
- potentially compatible optional additions;
- compatibility direction (provider request vs provider response must not be treated symmetrically).

Associate providers/consumers only when evidence supports it. Do not invent consumer relationships. Where no consumer mapping exists, report a contract-level finding with unknown consumer impact. Display exact JSON Pointer, operation, rule ID, compatibility, severity and rationale. Ensure benign optional response additions are not flagged as breaking.

Do not implement AsyncAPI/event schemas or database migration semantics for v1; disclose those as unsupported.

## Phase D — Test discovery, mapping, coverage, risk and confidence

### D1. Test discovery and association (FR-016/FR-017)

- Discover Java tests (JUnit layouts/annotations) and TypeScript test files (the frameworks/layouts in the LLD) without executing them.
- Apply association priority: explicit config mapping > graph/import/reference relationship > package/module proximity > naming heuristic.
- Store association strength, source evidence, mapping method and explanation.
- Distinguish `direct`, `probable`, `unmapped` and unknown. A filename match is not proof that a test verifies behavior.
- Separate tests identified/recommended from tests actually executed/passed/failed. The analyzer does not execute submitted repository tests.
- Identify missing verification evidence without asserting that no test exists if unsupported paths were skipped.

### D2. Coverage assessment (FR-018)

Report denominators and counts for eligible source files, parsed files, unsupported/excluded/generated/binary files, parse errors, resolved/unresolved relationships, unmapped changed symbols, traversal truncation and test associations. A partial analysis must not be shown as complete.

### D3. Risk and confidence (FR-019/FR-020)

- Implement the exact deterministic LLD scoring formula, severity thresholds and reason codes; do not invent new scoring weights without updating an ADR/config and tests.
- Keep risk index separate from evidence confidence/completeness.
- Include contract severity, impacted components/consumers, path depth/confidence, missing verification, parser coverage/unknowns and relevant database/event unknowns only where in-scope.
- Each finding must include ID, severity, affected component, changed source, evidence, explanation, confidence, recommended action, related tests/contracts and rule provenance.
- Release recommendation must be advisory: `Ready for verification`, `Caution`, `Blocked pending verification`, or `Insufficient evidence` according to LLD rules. It is not a guarantee.
- Risk and report output must be deterministic for identical commits/config/tool versions (excluding allowed run metadata).

## Phase E — Reports, fixtures and frontend (FR-021/FR-022/FR-025–FR-029)

### E1. Canonical report

- Preserve the existing versioned report contract unless an actual LLD requirement requires a schema correction. Avoid gratuitous schema changes.
- Validate generated reports with the authoritative schema and deterministic semantic hash.
- Ensure JSON is canonical source for Markdown and UI; Markdown/UI counts and finding IDs must match JSON.
- Include parser/adapter versions, commit SHAs, config hash, status (`complete`/`partial`/`failed`/`cancelled` as specified), coverage, evidence, risks and diagnostics.
- Add round-trip/schema/golden report tests. Bump schema version only for a genuinely breaking schema change and update every fixture/consumer in the same working tree.

### E2. Reproducible static demo

The public v1 web product is a static viewer of two precomputed, reproducible reports. Demo reports must be generated from committed synthetic base/head repositories by the same CLI engine, not hand-written to simulate successful analysis. Include the clearly visible label **“Precomputed sample analysis — not a live GitHub scan.”** Keep the sample independent of backend, tokens and paid APIs.

### E3. Actual UI requirements

Implement the LLD screens/interactions from real report JSON:

- overview with changed files/symbols, direct/transitive impact, contracts, tests, risk and coverage;
- graph view with changed/direct/transitive states, clear edge direction/legend, node selection, keyboard/pointer parity, filters, zoom/pan, path highlighting and details panel;
- source evidence panel with file, line range, symbol and bundled safe fixture excerpt;
- diff/source comparison view where required by the current UI design, with base/head excerpts clearly labelled;
- contracts panel with rule ID, operation, JSON Pointer, breaking/compatible/unknown state and consumer evidence;
- tests panel distinguishing candidate/recommended/unmapped/not executed;
- risk/confidence detail and unknown/partial banner;
- report downloads in JSON and Markdown;
- loading, empty, malformed fixture, unsupported, error and partial states;
- responsive behavior and keyboard-accessible list alternative to graph.

The graph must use actual graph relationships and paths from the engine-generated fixture report. Do not hard-code a decorative graph that can disagree with JSON. Keep all synthetic examples visibly labelled.

## Phase F — CLI and GitHub Action (FR-023/FR-024)

### F1. CLI

Complete the local Git repository workflow defined by the LLD. The deployment plan also expects local full analysis. At minimum support the specified commands/options for:

- `changetrace validate <repo>`;
- `changetrace analyze --repo <path> --base <ref-or-sha> --head <ref-or-sha>`;
- config path/default handling and validation;
- `changetrace capabilities`;
- JSON/Markdown output location/format;
- configured limits and `--no-cache` if cache exists;
- documented exit codes for success, usage/validation failure, partial analysis and internal failure;
- meaningful Java-runtime-missing and Git-history-incomplete errors;
- cancellation/cleanup.

Use safe Git invocation: argument arrays, safe environment, disable external diff/textconv behavior, avoid shell interpolation, do not mutate the source worktree, and distinguish missing objects/shallow clones. Do not implement unrelated public GitHub ingestion as a substitute for local repo analysis. Existing public PR CLI behavior may remain as an additional mode if safe and documented, but must not displace or falsely satisfy the required local Git workflow.

### F2. GitHub Action

- Support `pull_request` events and manual workflow dispatch as specified.
- Resolve immutable base/head SHAs from the event/explicit inputs; handle forks and missing base history.
- Use least privilege (`contents: read` by default); report artifact and job summary must work without write permissions.
- PR comments are optional and must be disabled by default or require explicit permission/configuration. Comment failure must not discard report artifacts.
- Reuse the same CLI/core and Java adapter; do not create a different analysis implementation.
- Upload JSON/Markdown artifacts with predictable names; report errors with stable codes.
- Never execute target repository scripts/tests/builds or install its dependencies.
- Confirm Node 24 Action runtime and Java 21 setup/build are consistent with the LLD; pin third-party actions to verified immutable SHAs in maintained workflows where required.

### F3. Parity

For identical repository base/head snapshots, config and analyzer versions, CLI and Action must produce semantically identical normalized reports and stable hashes. If any browser-parity test remains, document that the static web demo consumes reports; it is not an alternative full analysis runtime in the LLD v1 architecture.

## Phase G — Configuration, cache, cancellation, diagnostics and release preparation

### G1. Configuration (FR-030)

- Verify the current schema against the LLD. Keep config versioned and strict.
- Validate unknown keys, types, enum values, path patterns, limits, language settings, test patterns and explicit service/module mapping.
- Resolve config paths predictably relative to the config file/repository root as LLD specifies.
- Report key, value category and location without leaking sensitive source content.
- Add valid/invalid fixtures and `changetrace validate` coverage.

### G2. Resource bounds (FR-031)

Enforce and test the LLD defaults/limits (including 20,000 files, 1 MiB per text file, 200 MiB cumulative parsed text, 50,000 graph nodes, depth 8, 10,000 impacted nodes and five-minute wall-clock ceiling, subject to the exact LLD config). A cap must produce a diagnostic and `partial` status rather than silent truncation or OOM.

### G3. Logging/secrets (FR-032)

- Never log environment values, tokens, archive bytes or full source files.
- Redact GitHub/npm/token patterns and sensitive headers.
- Add canary-token tests and ensure reports omit secrets.

### G4. Cancellation (FR-033, P1)

Implement SIGINT/SIGTERM handling for CLI, analysis pipeline and Java child process. Clean up temp files/workers, terminate child processes, avoid hanging, and do not emit a successful/complete report after cancellation. Test with a long-running fixture.

### G5. Cache (optional only where LLD permits)

Do not implement IndexedDB just because the previous audit mentioned it. If cache implementation is useful and in-scope, use local/process or OS cache as specified by LLD. Key each cached parse artifact by content hash, language, adapter version, parser configuration hash, TS config/Java source-root inputs and normalization version. Cache is disposable, not source of truth; corrupt entries are deleted and recomputed; `--no-cache` bypasses it. No source cache is uploaded to a server. Write isolation/eviction/corruption tests. If not implemented, document it as an optional optimization, not a P0 blocker.

### G6. Release workflow preparation (FR-034)

Prepare local CI/release workflow files, version metadata, package scripts, checksums/provenance steps and docs as appropriate. Do not tag, publish npm, create GitHub Release, publish Action tags or run release workflows. Clearly leave publication as a manual future action.

---

# 6. Test and verification requirements

## 6.1 Use the authoritative LLD test IDs

The authoritative LLD supplied for this project contains **115 uniquely named test-case IDs** across the grouped families (the string `CT-LLD-001` is the document identifier, not a test case). Examples include `CT-GIT-*`, `CT-JAVA-*`, `CT-TS-*`, `CT-GR-*`, `CT-OAS-*`, `CT-TI-*`, `CT-RISK-*`, `CT-CLI-*`, `CT-ACT-*`, `CT-UI-*`, `CT-SEC-*`, `CT-PERF-*` and `CT-REG-*`.

The previous audit's statement “20 Pass / 15 Partial / 30 Unverified” totals 65. It may have been created against an older or simplified test list. First inspect the exact LLD file in this Codex task. If it is the same v1.0.0 document described above, rebuild the traceability audit against all **115 named test cases**. Do not silently renumber them into `CT-001` through `CT-065`, drop cases, or mark a test pass because a related unit test exists. If the actual local/supplied LLD is genuinely a different revision, report the revision and its canonical IDs before proceeding.

For every LLD test case, maintain:

- exact ID and exact LLD name;
- linked FR/NFR;
- test level/type;
- test file or manual verification procedure;
- current status: `PASS`, `FAIL`, `PARTIAL`, `UNVERIFIED`, or `N/A`;
- exact evidence: command, output, test title/report path, or manual evidence;
- blocker/next step for non-pass status.

A test is `PASS` only when its expected behavior is actually exercised and verified. An unimplemented test is not `N/A`. A skipped/flaky test is not `PASS`. Do not substitute total unit-test count for acceptance coverage.

## 6.2 Minimum coverage and release gate

Follow the exact release gate in LLD Section 27.15 and Section 28:

- all Critical acceptance tests pass;
- High tests pass or have an explicit, reasoned and documented waiver;
- parser fixture corpus covers the listed constructs and negative/unknown cases;
- graph/risk formula branches have golden tests;
- CLI and Action report parity is demonstrated;
- fixtures regenerate from the actual engine and stable reports validate against schema;
- no source code is executed;
- archive/path/symlink/ref/secret/process-timeout controls are verified;
- build/typecheck/lint/test/E2E/security/audit checks pass;
- performance is measured and results are reported honestly.

Do not claim the product is release-ready if any Critical case remains partial, failed or unverified. It is acceptable to report external/manual cases as unverified when they truly require a GitHub-hosted workflow or clean external machine, but explain the exact reason and provide a reproducible manual runbook.

## 6.3 Re-run validation on the specified runtime

Use the LLD baseline:

- Node.js 24.x (not Node 26 override);
- Java 21;
- Git 2.30+;
- pinned pnpm from `package.json`/Corepack and lockfile.

Run the relevant complete project checks, adapting names to the actual scripts:

- clean dependency install from existing lockfile (do not regenerate it gratuitously);
- format check;
- lint;
- typecheck;
- unit tests;
- parser fixture tests;
- graph/property tests;
- contract tests;
- integration tests;
- CLI tests;
- Action tests;
- Playwright E2E;
- golden fixture regeneration/verification;
- JSON schema validation;
- security tests/audit;
- production build for all local packages, web, CLI, Action and Java adapter.

If a runtime is unavailable, do not silently bypass engine constraints. State the blocker and continue with feasible checks. Do not use engine overrides to claim a Node 24 pass.

## 6.4 Required end-to-end golden scenarios

At minimum ensure automated end-to-end or full pipeline fixture coverage for:

1. Java service change directly affecting a consumer.
2. Multi-hop transitive graph: A depends on B, B depends on C; changing C impacts B then A.
3. Unrelated component excluded from impact closure.
4. Interface implementation and uniquely resolved method call.
5. Ambiguous/unresolved Java DI/reflection not fabricated as confirmed.
6. TypeScript relative import, re-export/barrel, path alias and function-call resolution.
7. Circular imports terminate correctly.
8. Malformed source in one file does not prevent unrelated file parsing.
9. OpenAPI removed response field with provider/consumer impact.
10. Compatible optional response addition not flagged as breaking.
11. Required request property addition and other critical rule fixtures.
12. External `$ref` blocked with no network request.
13. Explicit/direct and heuristic/probable test mappings remain distinct.
14. Changed component with no identifiable test is shown as a verification gap.
15. Unsupported language or parser limit creates a partial report with coverage counters.
16. CLI and Action semantic report parity for the same immutable revisions/config.
17. Static web fixture corresponds to report generated by the current CLI engine.
18. Cancellation stops a running parser child process.
19. Malicious repository content is handled as data, never executed.
20. Windows path normalization and local CLI smoke test.

---

# 7. Performance, security and quality hardening

1. Implement the LLD performance benchmark corpus and record machine/runtime/versions, run count, median/p95, RSS, file/symbol/node/edge counts and cache state. Proposed targets are targets to measure, not numbers to assert without evidence.
2. Benchmark graph rendering with the LLD's 1,000-node/5,000-edge test. Provide a keyboard-accessible list fallback.
3. Ensure one malformed source file, unresolved symbols, bad `tsconfig`, parser timeout, huge graph and cache corruption degrade to clear diagnostics rather than crash or produce a false complete report.
4. Review child process handling for shell injection, inherited environment leakage, stdout/stderr flooding, timeout and cancellation.
5. Ensure Git commands cannot invoke configured external diff/textconv helpers or modify the source repository.
6. Verify symlink behavior; never follow a symlink to read content outside the repository root.
7. Never fetch external OpenAPI `$ref` URLs. Test SSRF targets with a network spy proving no network request occurs.
8. Ensure source, token and private local paths are not copied into static demo assets or logs.
9. Validate package dependency direction and adapter boundaries. Analysis core must not depend on UI/CLI/Action packages.
10. Update README, `AGENTS.md` only if actually needed, limitations/support matrix, configuration docs, CLI docs and implementation status to reflect actual behavior.

---

# 8. Deployment plan usage — preparation only

The companion deployment plan is not an execution instruction. Follow the LLD's chosen deployment architecture:

- static React/Vite judge demo with deterministic precomputed fixtures;
- local Node 24 CLI using Git and Java 21 for full analysis;
- GitHub Action using the same engine in CI;
- no hosted analysis backend, database, login, LLM key or mandatory Worker;
- optional static hosting/CI/release configuration may be prepared locally.

You may add/fix `.nvmrc`, `package.json` engine/packageManager fields, lockfile, `wrangler.toml` only if needed for the chosen static host, GitHub Actions workflows, release workflow templates, `.env.example`, package metadata, Maven Wrapper/JAR build scripts, security policies and docs. Keep all credentials out of the repo. No `VITE_` variable may contain a secret.

Do not use the deployment plan as a reason to implement IndexedDB, an analysis backend, serverless job orchestration, arbitrary public browser scanning, remote OAuth or database persistence when the LLD does not require those features.

---

# 9. Work execution and final report

## 9.1 How to proceed

- Work in dependency order, beginning with parser architecture conformance and the vertical slice through graph/impact.
- Do not spend time polishing documentation or UI before the analysis chain works.
- Make incremental, focused modifications; preserve current interfaces unless changing them is necessary to meet the LLD.
- Add regression tests with every bug fix.
- After each phase, run targeted tests, then run full checks at logical integration points.
- Do not stop after a plan, audit, parser package, or graph-only milestone. Implement as much of the remaining P0/P1 scope as possible in this session.
- If a task is blocked by missing system software or network/account access, implement the code and automated local test seam, record the exact external blocker, and continue with other tasks.
- If the existing implementation contains a well-founded deviation from an LLD ADR, document the technical evidence in an ADR/addendum and explain exactly which acceptance behavior is preserved or not. Do not silently redefine the specification. Prefer the accepted LLD decision unless there is a concrete incompatibility.

## 9.2 Final completion report — mandatory

At the end, provide an evidence-based report with:

1. **Overall implementation completion percentage** and pending percentage, effort-weighted against the authoritative LLD P0/P1 scope. Explain the weighting and do not inflate based on files added.
2. **Verification percentage separately from implementation percentage.** List the canonical LLD test-case count and exact `PASS`/`FAIL`/`PARTIAL`/`UNVERIFIED`/`N/A` counts. Reconcile the previous 65-case audit with the canonical LLD IDs.
3. **FR-001 through FR-034 traceability** with correct meanings/priorities/statuses and evidence. In particular correct the FR-013/026/033/034 mapping described above.
4. **Parser conformance:** state whether the canonical implementation uses JavaParser + Symbol Solver and TypeScript Compiler API as required; explain any retained Tree-sitter use and limitations.
5. **End-to-end chain evidence:** show a real fixture example from changed source line to symbol, graph edge, direct/transitive impacted node, contract finding (where applicable), candidate test, risk/confidence and report output.
6. **Runtime versions:** exact Node, Java, pnpm, Git versions used. Clearly state whether Node 24 and Java 21 were truly used.
7. **Commands executed and results:** lint, typecheck, unit/parser/graph/contract/integration/CLI/Action/E2E/security/benchmark/build checks. Include failures and skipped/unavailable checks honestly.
8. **Security status:** no-execution review, Git safety, child-process constraints, symlink/path handling, external `$ref` SSRF prevention, secret redaction and resource limits.
9. **Known limitations and waivers:** unsupported syntax/relationships, Spring DI/reflection/dynamic dispatch, OpenAPI unsupported constructs, unmapped tests and any remaining partial analysis.
10. **Deployment preparation only:** list config/workflows/templates prepared. Explicitly state that nothing was deployed, published, tagged or released.
11. **Git state:** include final `git status --short`, `git diff --stat`, and explicitly confirm no files were staged, no commit was created, no push/PR/tag/release was made. List modified and untracked files for my review.
12. **Genuinely remaining work:** prioritize blockers by LLD requirement, not by convenience.

## 9.3 Definition of success for this continuation

This continuation is successful only if the existing repository is materially closer to the LLD's full P0/P1 release gate, especially the canonical Java/TypeScript parsing and end-to-end evidence graph. A green build alone, an added parser package, a static graph view, or more documentation does not constitute completion.

The goal is not to make the completion percentage look high. The goal is to make ChangeTrace's central analysis chain correct, deterministic, traceable and testable, while preserving the existing work and leaving all commits, pushes, releases and deployment to me.

## Archive notes

None.

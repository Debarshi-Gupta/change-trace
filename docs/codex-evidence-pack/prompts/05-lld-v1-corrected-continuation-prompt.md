# Prompt 05 — Codex Continuation Prompt — Complete the Remaining ChangeTrace v1.0 LLD Scope

## Record metadata

- **Date:** 2026-12-06
- **Commit:** #4
- **Implementation environment:** Existing local ChangeTrace workspace
- **Project:** ChangeTrace
- **Repository:** [https://github.com/Debarshi-Gupta/change-trace](https://github.com/Debarshi-Gupta/change-trace)

## User prompt text

# Codex Continuation Prompt — Complete the Remaining ChangeTrace v1.0 LLD Scope

**Repository:** `https://github.com/Debarshi-Gupta/change-trace`  
**Existing workspace:** Continue in the already initialized Codex session and cloned repository. Use the current local workspace path; do not clone again.  
**Authoritative specification:** The exact `CHANGETRACE_LLD.md` version 1.0 (design baseline), dated 5 December 2026, selected by the user. Its SHA-256 reported by the user is `2F575E4AD54B287B91135D0F74BD48648B1B51A426457018ACD47B678A60A6B4`.  
**Supplementary document:** `CHANGETRACE_FREE_DEPLOYMENT_PLAN.md` — informational only; use it to prepare compatible configuration and scripts, not to redefine the product.  
**Task:** Continue implementation from the current local working tree and close the remaining mandatory P0/P1 requirements and CT-001–CT-065 acceptance gaps.  
**Git and release restriction:** Do not stage, commit, push, tag, branch, open a PR, publish, release, or deploy. The user will review and perform all Git operations manually.

---

## 0. This is a continuation, not a fresh start

You are already initialized in the existing ChangeTrace repository and same Codex conversation. Continue from the current local workspace. Do not clone the repository, create a second project, run `pnpm init`, regenerate the monorepo, or recreate existing project instructions. Preserve all current files and all uncommitted changes.

The current local working tree is the implementation source of truth. The public GitHub `main` branch is reference-only and may lag local uncommitted work. Never pull, reset, checkout, rebase, clean, or overwrite local changes to make the workspace match GitHub. Do not run `git restore`, `git clean`, `git reset --hard`, or any destructive command. Do not stash user changes.

Before editing:

1. Read the root `AGENTS.md` and any nested agent instructions.
2. Read the exact local `CHANGETRACE_LLD.md` and verify its version and SHA-256. If its hash differs from the one above, inspect the content and report the discrepancy; do not replace it or silently substitute another LLD.
3. Read the current `CHANGETRACE_FREE_DEPLOYMENT_PLAN.md`, README, implementation status, implementation audit, package manifests, workflows and relevant source/tests.
4. Run `git status --short --branch` and record every pre-existing modified, staged and untracked file. Preserve them.
5. Inspect the current code and existing audit case by case. The prior Codex summary is evidence to check, not a substitute for code inspection.

Do not return only a plan. Audit, implement, test, debug and continue through the phases below in this same session, as far as the environment permits.

## 1. Source-of-truth and architecture decisions — corrected

The selected LLD is **Document version 1.0 (design baseline)**. It specifies:

- A static-first hybrid architecture: React/Vite web app, browser Web Worker analysis, a narrow Cloudflare archive-stream Worker, one shared deterministic TypeScript analysis engine, Node.js CLI and GitHub Action.
- **Tree-sitter WASM** (`web-tree-sitter`) with Java, TypeScript/TSX and JavaScript grammar support for bounded syntax extraction.
- No hosted analysis backend, database, job queue, paid LLM, user login or required external inference service in the contest release.
- Actual public GitHub PR metadata and exact base/head commit snapshots for the web live-analysis path, within the LLD's documented limits. The web app must never substitute a precomputed fixture for a live request.
- Deterministic offline fixtures for the judge's first-run experience, explicitly labelled as precomputed.
- The same analysis semantics across browser, CLI and GitHub Action.
- Functional requirements FR-001–FR-034 and exactly 65 named acceptance cases CT-001–CT-065.

**Do not migrate to JavaParser, Java Symbol Solver, the TypeScript Compiler API, or a Java subprocess.** Those technologies came from a conflicting older draft, not the selected LLD. Tree-sitter is the specified parser architecture. Java JDK installation is not a product prerequisite for this baseline. Do not introduce Java 21 merely because an earlier continuation prompt mentioned it.

Use the actual FR mapping in the selected LLD. In particular:

- FR-013 = service/module discovery.
- FR-026 = browser IndexedDB analysis cache.
- FR-031 = cancellation.
- FR-032 = diagnostics.
- FR-033 = optional private GitHub access (P2, deferred).
- FR-034 = optional runtime evidence (P3, deferred).

The acceptance suite is CT-001–CT-065. Do not substitute 115 tests or another test catalogue. Use the exact case names, priorities, expected results and FR links from the selected LLD.

**Precedence:**

1. `CHANGETRACE_LLD.md` v1.0: binding product, architecture, scope, safety, data, requirements and acceptance specification.
2. `CHANGETRACE_FREE_DEPLOYMENT_PLAN.md`: informational future-deployment guide. It may inform configuration files, build scripts and CI/release preparation only where consistent with the LLD.
3. Existing `AGENTS.md`: repository safety and operational instructions; preserve and follow it unless it directly conflicts with the user instructions below.
4. Previous Codex reports and current public GitHub files: implementation evidence, not requirements.

Where the deployment plan differs from the LLD, the LLD wins. The selected LLD includes a genuine browser live-public-PR path using GitHub metadata, a bounded archive Worker and local browser analysis. Do not reduce the product to sample-only web hosting merely because one deployment-plan passage describes a static demo. Conversely, do not add a hosted analysis backend: the LLD explicitly excludes it.

## 2. Latest known implementation state — verify locally before acting

The latest Codex report supplied by the user states:

- `packages/parser-adapters` uses bounded Tree-sitter WASM for Java, TypeScript, TSX and JavaScript, with declaration/import/reference extraction, source ranges and parser diagnostics.
- `packages/analysis-core/src/source-graph.ts` builds source-derived graph nodes/edges across base and head snapshots; unique imports, selected Java inheritance, selected local `CALLS`, Maven module evidence and heuristic directory groupings are present.
- The graph retains evidence from both snapshots, including dependencies removed in head; ambiguous call overloads are not assigned fabricated targets.
- OpenAPI local `$ref` traversal was hardened for external references, missing/malformed pointers, cycles and depth limits; referenced URLs are not fetched.
- Symbol comparison is withheld when required parse evidence is missing or has diagnostics.
- Browser and Node use the shared analysis core; one Chromium test checks canonical report parity.
- A live impact view, declarative config validation/schema, CLI capabilities/config-validation commands and Action input tests exist.
- Latest reported checks: Node 24.22.1, pnpm 10.34.9; typecheck passed; 55 unit tests passed; 3 Chromium E2E tests passed; lint passed with zero warnings; production build passed. Build updated tracked `action/dist/index.js`; Vite emitted two upstream `eval` warnings from `web-tree-sitter`.
- Java 20.0.1 was installed but is not required by the selected Tree-sitter LLD.
- The reported CT audit: 21 Pass, 16 Partial, 28 Unverified; 32.3% strict CT verification.
- The latest reported local tree had seven modified files, including README, action bundle, implementation docs and analysis-core files; no staging/commit/push/deployment.

Treat the above as a baseline, not proof. Re-open the local files and confirm exact state before making changes. The public GitHub `main` snapshot may not include these local changes. Public `README.md` and `docs/implementation-status.md` have previously lagged behind parser/graph implementation; reconcile project documentation with actual source before finishing.

### Current evidence-backed gaps to prioritize

The latest audit identifies these major incomplete areas:

1. Full resolution/evidence for ambiguous Java overload/call candidate sets and broader graph coverage.
2. More robust source import, symbol and type-reference resolution, with exact limits clearly disclosed.
3. Complete service/module discovery coverage and configuration precedence.
4. OpenAPI JSON + YAML parsing equivalence, remaining P1 compatibility rules, and API consumer source mapping.
5. JUnit/Vitest test association, scoped missing-test evidence, coverage SHA mismatch handling.
6. Risk model end-to-end combinations, including breaking API + confirmed consumer + missing tests and unsupported-source coverage.
7. Complete evidence-bearing Markdown report, diff viewer, live interactive graph keyboard/list alternative and evidence drawer.
8. Real external public PR workflow validation, private-repository anonymous error behavior, cancellation.
9. IndexedDB cache (FR-026 / CT-063) — reported absent.
10. Local Git repository/base/head CLI mode (CT-056) — reported absent.
11. GitHub Action read-only permission checks and end-to-end CLI/Action/web parity (CT-057, CT-058, CT-065).
12. Rate-limit/retry behavior, migration-file classification, AsyncAPI unsupported report, capabilities matrix.
13. Direct acceptance-level tests for archive symlinks, compression ratio, 20,001-entry cap, full pagination, LFS/gitlink, rename/binary handling, etc.
14. Performance benchmarks and bounded security/fuzz validation.

Do not blindly assume every bullet is still missing; the local source may have moved forward. Verify, then implement only the remaining work.

## 3. Non-negotiable restrictions

### Git/repository operations

- Never run `git add`, `git commit`, `git push`, `git tag`, `git branch` creation, `gh pr create`, `gh release create`, npm publish, Docker push or any equivalent publishing command.
- Do not stage files. Do not create branches, PRs, releases or tags.
- Do not fetch/merge/rebase/pull remote changes or reset the branch.
- The user will inspect, stage, commit and push manually.
- Generated build outputs may be updated locally only when their generator is part of the intended build, such as the Action `dist` bundle. Explain the source-to-generated relationship in the final report.

### Deployment/cloud

- No Cloudflare Pages deploy, Worker deploy, production URL setup, cloud account mutation, secret setup, DNS/domain change, npm publication, Marketplace publication, release upload or live infrastructure provisioning.
- Do not run a deployment workflow, even if a workflow file is created or validated.
- Permitted: local build/dry-run, config templates, Pages/Worker config files, `.env.example`, `_headers`, `_redirects`, CI workflows, packaging scripts, deployment documentation and future runbook preparation.
- Mark every actual deployment and publishing action as pending manual release work.

### Untrusted repository safety

- Never execute analyzed repository source, build scripts, package scripts, tests, install hooks, Maven/Gradle tasks, workflows, containers, migrations or binaries.
- Static parsing only. Do not use `child_process` to run a command from the analyzed repo. The ChangeTrace CLI may run trusted Git commands from the installed application using safe argument arrays and sanitized environment only.
- No `pull_request_target` for analyzing untrusted PR code.
- Keep GitHub permissions least-privilege/read-only. Do not add automatic PR comments requiring write permissions unless the LLD explicitly allows the optional controlled behavior and it is disabled by default.
- No credentials in source, logs, fixtures, `.env.example`, Vite `VITE_*` variables or reports. Public web analysis must not require a token.
- No database, Redis, queue, hosted analysis API, paid LLM or paid compute dependency.
- No LLM-based dependency, contract, confidence or risk decisions.
- Never label heuristic or unresolved relationships as Confirmed. Unsupported syntax or omitted files must produce explicit diagnostics/coverage gaps.

### Preserve working tree

- Start with `git status --short --branch`, save the current state in the audit, and do not modify existing user-owned changes without understanding them.
- Never run destructive Git commands: `git clean`, `git reset --hard`, `git checkout --`, `git restore`, or stash/pop over an unknown tree.
- Do not change lockfile/package versions gratuitously. Pin compatible dependencies and update the lockfile only when required.
- Do not weaken tests, type checks, lint rules, runtime engines or safety caps to make a check pass.

## 4. Implementation phases — complete the end-to-end product, not just isolated modules

### Phase A — Baseline and exact requirement audit

1. Inspect all packages, parser grammars/queries, source graph, snapshot analysis, diff mapping, contracts, test discovery, risk, report serializers, UI components, Web Worker, cache adapters, CLI, Action, archive Worker, CI and all tests.
2. Re-run the repository's documented checks with Node 24.x and the lockfile-pinned pnpm version. Do not override `engines`.
3. Verify all 65 CT audit rows against actual named automated tests and actual expected behavior. Audit does not pass merely because a helper unit test exists.
4. Verify the FR table against the exact LLD. P2/P3 FR-033 and FR-034 must be marked Deferred/Out of v1, not counted as incomplete P0/P1 work.
5. Update `docs/implementation-audit.md` only with evidence-backed statuses, and keep FR/CT meanings exactly as in LLD.
6. Record current baseline commands, tool versions, failures, warnings, generated outputs and Git status.

### Phase B — Complete the shared Tree-sitter source analysis and evidence graph (P0)

Build upon the current `@changetrace/parser-adapters` implementation. Do not replace Tree-sitter with compiler or JVM tooling.

**Parser extraction**

- Java: package/import/static import, class/interface/enum/record/annotation types, nested types, methods/constructors, fields, annotations, visibility/modifiers, type text, `extends`/`implements`, method invocation/reference candidates and exact source ranges.
- TypeScript/TSX/JavaScript/JSX: imports/exports/re-exports, type aliases/interfaces/classes/functions/methods, call expressions, decorators and supported JSX relationships, dynamic imports and unresolved forms.
- Stable declaration and node IDs; avoid line number as sole identity. Signatures should distinguish overloads where syntax allows.
- Parse failures isolated per file with structured diagnostics. Enforce file bytes and syntax node limits from LLD.
- Parser adapters emit language-neutral artifacts; no runtime/call-graph guarantee.

**Resolution and graph**

- Resolve unique local imports using relative paths, supported extensions/index files and configured TypeScript path aliases only where the LLD/config supports them. Do not invent target files.
- Resolve unique local declarations and supported inheritance/type-reference edges. For ambiguous overloads, emit an unresolved candidate-set diagnostic/evidence object where appropriate; do not add a fabricated Confirmed `CALLS` edge.
- Improve call relations only where a unique syntactically defensible target exists; mark lexical/local heuristics PROBABLE and explain the limits. Dynamic dispatch, DI containers, reflection, runtime-generated routes and external dependencies remain unresolved unless explicit static evidence exists.
- Preserve edge direction exactly: consumer/caller → provider/dependency. Reverse impact starts from a changed provider/dependency and traverses incoming edges to find its consumers.
- Graph edges must carry detector, rule version, confidence and one or more source evidence references with snapshot SHA/path/range. Deduplicate deterministically without collapsing distinct base/head provenance.
- Maintain both base and head graph context. Deleted or renamed dependencies must still allow the diff to explain old consumers; never silently discard base-side evidence.
- Build `CONTAINS` and supported dependency edges with stable identifiers; validate all endpoints, edge direction and provenance.
- Reverse traversal must be cycle-safe, depth/path/node bounded, deterministic, and must preserve the confidence of the weakest edge in a path.
- Changed-symbol mapping must handle add/remove/modify/rename/move, signature changes, line movement and ambiguous mapping. When parsing is incomplete, fall back to file-level impact and show why symbol-level comparison was withheld.

**Service/module discovery (FR-013)**

- Support the LLD's Maven multi-module declaration and directory heuristic cases; implement any other manifest/discovery method explicitly specified in the LLD (including relevant package/workspace or Compose metadata only if it appears there).
- Explicit config mappings take precedence over inferred directory grouping. Conflicting boundaries must be surfaced as ambiguous, not silently assigned.
- Every discovered module/service requires manifest/config/path evidence and confidence. Heuristic directory grouping is PROBABLE, not Confirmed.
- Complete CT-028 and CT-029 with the exact two-child Maven fixture and heuristic boundary fixture.

### Phase C — Complete OpenAPI contract analysis and consumer mapping (P1)

Implement only the LLD compatibility matrix and document unsupported cases. Do not expand into full API governance.

- Normalize OpenAPI 3.0 and 3.1 from YAML and JSON into the same semantic model.
- Safely resolve in-document JSON Pointer `$ref` references with cycle and depth limits. Never fetch external refs; report them unresolved and mark analysis partial where they affect a comparison.
- Cover the required LLD cases: removed operations/methods/endpoints, removed response properties, added required request fields, response/request type changes, status-code changes, requiredness and enum changes, authentication requirement tightening, and compatible optional response additions. Follow the exact LLD compatibility perspective and severity table; do not invent a new rule matrix.
- Attach base and head spec path, JSON Pointer, operation identifier, SHA and relevant source evidence to every finding.
- Map API consumers only when source or explicit metadata provides real evidence (for example a generated client/operation reference or explicit service/config association). Name-only matches must be PROBABLE/POSSIBLE with their heuristic identified. No name/path guess may be Confirmed.
- CT-030–CT-038 must have dedicated fixtures for YAML/JSON and 3.0/3.1 equivalence, breaking and compatible changes, auth/enum rules, external refs, exact consumer mapping and name-only heuristic.

### Phase D — Test discovery, verification gaps, and deterministic risk (P0/P1)

**Tests (FR-017/018)**

- Discover Java JUnit tests and TypeScript Jest/Vitest-style tests using paths, annotations/imports and syntax evidence.
- Associate tests with production symbols/components using the strongest available evidence first: explicit config mapping, direct import/reference, module/package relation, then naming/path proximity as lower-confidence heuristic.
- Each association includes reason/rule, evidence and confidence. Do not claim that a test verifies behavior solely from its name.
- Distinguish candidate/recommended tests from executed tests. ChangeTrace does not execute analyzed repository tests.
- Missing-test finding wording must be scoped: “No matching test found in the indexed scope,” not “this code has no tests.”
- Coverage data is optional; if coverage records are supplied/used, validate the recorded commit SHA against analyzed head. Stale/base coverage must not be presented as head verification evidence. Complete CT-039–CT-042.

**Risk (FR-019)**

- Audit the actual LLD risk points and release recommendation conditions. Do not replace the specified scoring with arbitrary percentages.
- Feed actual contract severities, consumer confidence/counts, impact paths/depth, test candidates/gaps, unsupported changed areas, parser diagnostics and config changes into the risk engine.
- Add worked-example golden tests, especially breaking API + confirmed consumer + no test, and high unsupported changed-source percentage leading to `INSUFFICIENT_EVIDENCE`.
- Keep risk index a deterministic prioritization heuristic, never a probability of failure or release safety.
- Every contribution should identify rule ID, points, source finding(s), and explanation.

### Phase E — Complete report, UI and web live analysis (P0)

**Report**

- Canonical JSON must validate against `changetrace.report.v1`; Markdown and UI counts must match the canonical report.
- Include repository/PR/base/head SHA, engine/parser versions, config fingerprint, completeness, coverage, diagnostics, changes, changed symbols, graph nodes/edges, impact paths, contract findings, candidate tests, verification gaps, risk factors, recommendation, limitations and provenance required by the LLD.
- Deterministic sorting and stable content hash must exclude volatile metadata. All evidence links must resolve to graph/report evidence entries.
- Escape Markdown/HTML/JSX safely; never render repository source as trusted HTML.

**Frontend (FR-021–023)**

- Connect the live results UI to the actual analysis report, not the synthetic demo graph.
- Provide graph nodes/edges based on the actual source graph and impact paths. Selection highlights the changed-to-consumer path and opens provenance details.
- Implement required filters/search, node type/service/confidence/depth filters, pan/zoom, reset/fit, and a synchronized keyboard-accessible list/table alternative.
- Implement a real changed-file/base-head diff view. If GitHub patch data is absent, use retrieved snapshot text and the local diff/classification data; if not available, show the specified file-level fallback without crashing.
- Implement evidence drawer/details with exact SHA/path/line/column/detector/confidence and limitations.
- Provide findings, contract, tests, verification gaps, risk and capability views. Loading/error/empty/partial/cancel states must not imply “safe” or “complete.”
- Keep fixture mode visibly labelled “Precomputed sample analysis — not a live GitHub scan.” It must remain available offline and must not contaminate the live analysis path.
- Responsive, keyboard-accessible graph/list and source/diff panels per LLD.

**Actual public PR browser flow (FR-025)**

- Validate GitHub URL and PR number; request real PR metadata and exact immutable base/head SHAs.
- Paginate PR changed-file metadata; respect GitHub's documented cap and the LLD's stricter browser max changed-file/repository limits.
- For fork PRs use the correct base repo for base SHA and head repo for head SHA. If fork/head no longer exists or exact commit is unavailable, return the correct actionable failure; do not substitute another commit.
- Download actual archives through the configured archive-stream Worker. The Worker only validates request components, uses fixed upstream GitHub archive URLs, applies exact CORS allowlist/redirect/streaming controls and does not parse/store files.
- Safely extract and parse in browser/worker memory under LLD bounds. Never execute source or package scripts.
- A previously unknown public repo/PR must traverse the actual live code path. Never use fixture output as fallback for live analysis. If limits are exceeded, show Partial/Unsupported and recommend CLI/Action.
- Exercise CT-052 against a controlled public test repository/PR when network allows; otherwise leave it Unverified and document the exact external blocker. Never fabricate a pass.
- CT-053 must show a useful anonymous private/inaccessible repo error, while preserving the public-only v1 boundary.
- CT-054 must cancel fetch/extract/parse/graph/report phases and ensure the worker, readers and buffers are cleaned up.

### Phase F — IndexedDB cache, diagnostics, and CLI (P1)

**IndexedDB (FR-026)**

- Implement the LLD's optional browser cache, keyed by repository identity, immutable base/head SHAs, normalized config hash, report schema, engine version and parser/grammar version.
- Cache only the report/index metadata permitted by the LLD. Do not persist repository source files by default.
- Add TTL/size/quota behavior, bounded eviction, schema versioning, cache corruption handling, private browsing/unavailable IndexedDB fallback and user-visible clear-cache action.
- Never reuse entries across repositories, SHAs, configuration or engine/parser versions. Cache failure must not fail the analysis; continue uncached with a non-blocking diagnostic.
- Complete CT-063 with tests for SHA/config/version isolation, clear, quota/unavailable DB and no-source-persistence.

**Diagnostics (FR-032)**

- Add structured phase timing and counts for resolve PR, list files, archive download/extract, parse/index base/head, diff, graph, impact, contracts, test mapping, risk and serialization.
- Use safe correlation IDs and stable error codes. Redact owner/repo where required by LLD policy, source text, tokens, request headers and secrets. Never log archive bytes.
- Implement bounded transient retry only for transient network/5xx errors. Do not retry invalid input or exhausted rate limits before reset. Show rate-limit reset information.
- Complete CT-059 and relevant log-redaction checks.

**CLI (FR-027)**

- Keep existing public PR mode.
- Implement local working-tree/repository mode using exact `--base` and `--head` revisions, with immutable resolution and read-only Git object access. Do not checkout or modify the repository worktree/index.
- Use safe Git invocation: argument arrays (no shell concatenation), controlled environment, disable external diff/textconv and user/system config where possible, no repo-defined filters/hooks. Resolve commits once, verify tree availability and give an actionable shallow-history error.
- Run the same analysis core and report schema as browser. Preserve LLD file/byte/graph/time limits; a local configuration may use allowed LLD limits, not bypass hard safety ceilings.
- Complete configuration validation/capabilities/report commands, format selection, exit codes, atomic report writes, cancellation/AbortSignal, output overwrite safeguards and safe diagnostics per LLD.
- CLI must not run `npm install`, build commands, tests or any repository-defined scripts in analyzed repo.
- Complete CT-055 and CT-056 and add Windows-friendly command/path tests.

### Phase G — GitHub Action and environment parity (P1)

- Keep `runs.using: node24` if this remains the Action runtime specified by the current project and compatible with the selected LLD/Node support.
- Support `pull_request` and explicitly configured `workflow_dispatch` with repository + PR number. Resolve immutable base/head SHAs from GitHub PR metadata; never accept user-supplied arbitrary branch names as a replacement for metadata.
- Correctly handle fork PRs and missing head repos.
- Use least privilege: `contents: read`, `pull-requests: read` only where required; no `pull_request_target`; no write token by default; no automatic PR comments unless explicitly defined as optional and disabled.
- Run the same analysis core and produce JSON/Markdown report files plus a GitHub Actions job summary/artifact. Do not execute analyzed repo code, install dependencies or run tests.
- Validate action input behavior, invalid/missing manual inputs, event cases, artifacts and stable semantic parity against CLI/browser fixture.
- Add local Action harness/unit tests where practical. Actual GitHub-hosted workflow execution may remain a manual external verification because this task must not push or alter repository settings; record that limitation honestly.
- Complete CT-057, CT-058 and CT-065 as far as local validation allows.

### Phase H — Security, performance, quality and docs

Complete every remaining acceptance gap with priority for Critical and High cases:

- CT-006–020: PR states/fork failure, full multi-page pagination, max cap, paired exact-SHA archive retrieval, truncated stream, symlink, expansion ratio, entry count, LFS/gitlink, add/remove/modify, rename/move, binary/unsupported file classification.
- CT-025 and CT-028: ambiguous overload candidate evidence and a two-child Maven module fixture.
- CT-030–038: full listed OAS cases and consumer mapping confidence.
- CT-039–044: Java/Vitest candidates, missing test scope, stale coverage, risk worked examples.
- CT-047–050: full Markdown evidence, live graph keyboard alternative, no-patch diff fallback and evidence drawer interaction.
- CT-052–054: live public PR, private/inaccessible behavior and cancellation.
- CT-057–065: Action permissions/dispatch, rate limit retry, malicious source, migration file detection, AsyncAPI unsupported disclosure, IndexedDB isolation/clear, capability matrix and three-runtime parity.

Security:
- Archive path traversal, absolute paths, duplicate paths, symlink/hardlink entry types, malformed central directories, compressed/uncompressed limits, ratio limits, excessive entries, LFS pointer and gitlink.
- Worker SSRF/redirect allowlist, owner/repo/SHA validation, exact CORS origins, non-GET rejection, upstream failure and byte streaming.
- Source-derived HTML/Markdown/JSX escaping, parser node/byte/time bounds, path normalization, safe Git invocation, log redaction, no source execution.
- No private auth scope in v1. FR-033 is deferred. FR-034 runtime evidence is deferred. Explicitly show these capabilities as out of v1 scope.

Performance:
- Implement the LLD's benchmark fixtures and capture median/p95 on a named device/runtime. Record parser/index/graph/impact/report timings, file/byte/node/edge counts and memory if available.
- Do not assert proposed NFR targets are met without measurements. Optimize only after recording a baseline; use bounded concurrency, cached parse hashes, indexed lookups, adjacency lists and UI aggregation where needed.

Quality:
- Node 24.x only (project engine `>=24 <25`) and lockfile-pinned pnpm. Verify with actual Node 24, no engine override.
- Run lint, typecheck, all unit/integration/parser/graph/OpenAPI/report/CLI/Action tests, Playwright E2E, production build and appropriate security/performance tests.
- Fix upstream Vite `eval` warnings only if safe and practical; otherwise document exact dependency/version and risk without suppressing them.
- Ensure generated Action bundle is reproducible from Action source and built locally if required; never publish it.
- Resolve README/status/audit contradictions. The README must reflect actual implementation, not obsolete claims that adapters are missing. Public main may lag local uncommitted changes; do not use its contents to overwrite the working tree.
- Update `docs/implementation-status.md`, `docs/implementation-audit.md`, README capability/support matrix, troubleshooting and security docs to match tested code.

## 5. Acceptance test requirements — CT-001 through CT-065

The exact 65 cases in section 22.3 of the selected LLD are authoritative. The existing audit currently reports 21 Pass, 16 Partial, 28 Unverified. Revalidate this against the local tree and update individual rows only when a specific automated test proves the exact acceptance condition.

Do not treat a generic unit test as an acceptance test. Every row must include:

- exact CT ID, name, linked FR, test type and priority from the LLD;
- actual test file and test title;
- status (`Pass`, `Partial`, `Unverified`, or `Fail`);
- exact validation command/last run;
- remaining gap and external/manual validation requirement.

All tests marked Automated in the LLD should have meaningful automated coverage. Do not duplicate trivial tests to increase counts. Use fixtures with precise assertions about nodes, edge direction, provenance, confidence, finding IDs, paths, scores, recommendation and report schema.

Required gates:

1. At least 40 meaningful acceptance cases automated and passing, as the LLD's stated minimum; however, strive to automate all 65 where marked automated.
2. All Critical tests pass before declaring P0/P1 implementation complete.
3. High tests pass or have a clearly identified, justified waiver; do not silently downgrade priority.
4. CT-052 and CT-065 may require controlled external GitHub testing; if they cannot be run without a push/deploy, leave them unverified and give manual instructions.
5. Browser, CLI and Action reports must be semantically equivalent for identical snapshots/config/engine versions; volatile metadata can differ only as allowed by the LLD.
6. Include direct and transitive dependency paths, confidence and evidence in golden reports.
7. Keep P2/P3 FR-033/034 `Deferred` and out of mandatory P0/P1 completion calculations.

## 6. Deployment-plan usage — preparation only

The deployment document is not authorization to deploy and does not override the LLD. Prepare only what is needed for later manual deployment:

- static Pages-compatible SPA build settings, Vite output configuration and SPA routing files;
- Worker configuration for the archive-only streaming proxy, safe CORS placeholders, redirect allowlist and compatibility date;
- `.env.example` with harmless non-secret values; no `VITE_*` secret;
- `.nvmrc`, pinned package manager, CI workflows, test/build/package scripts, release workflow templates and CLI/Action packaging;
- deployment runbook and smoke-test instructions clearly marked **NOT DEPLOYED**.

Do not create a database, backend API or persistent cloud store. No actual Cloudflare or npm credentials are needed. Do not trigger deploy/release workflows. A Wrangler local dry-run is allowed only if it uses workspace-local temp/cache paths and does not mutate remote infrastructure.

## 7. Completion and percentage methodology

At the end, calculate and report three separate measures:

1. **P0/P1 implementation completion:** effort-weighted percentage against mandatory LLD scope. Explain the component weights. Do not average FR percentages blindly or count scaffolding as feature completion.
2. **Acceptance verification:** `Pass / 65` as strict verified percentage, separately show Partial and Unverified counts. Unit-test count is not acceptance count.
3. **Deployment readiness:** distinguish local deployment preparation from actual deployment. Actual deployment must remain 0% performed and is intentionally not part of this task.

An implementation capability is not 100% complete just because an interface/helper exists. A P0/P1 end-to-end feature is complete only when its source path, output, error/partial state, provenance and relevant acceptance tests work together.

## 8. Final response required

Provide an evidence-based report with:

1. Summary of actual implementation completed in this run.
2. FR-001–FR-034 status using exact selected LLD meanings; indicate priority and distinguish P0/P1 from deferred P2/P3.
3. CT-001–CT-065 table or concise linked audit, with exact Pass/Partial/Unverified/Fail counts and test file mappings.
4. Commands executed and actual results: Node/pnpm versions, install, lint, typecheck, tests, Playwright, build, security/fuzz and performance tests.
5. Remaining limitations and external/manual checks (live public PR, GitHub-hosted Action, real Pages/Worker URL, cross-platform clean install, accessibility review).
6. Effort-weighted P0/P1 implementation percentage and pending percentage, with method. Keep it separate from test verification and deployment.
7. Deployment preparation files created/changed, with explicit statement that nothing was deployed or published.
8. Any architectural deviation from LLD and its ADR/test justification.
9. Initial and final Git status. List modified/untracked files. Confirm no staging, commit, push, branch, PR, tag or release was performed.
10. Prioritized remaining actions, if any.

Do not claim release readiness solely because build/lint/typecheck/unit tests pass. The central acceptance chain remains:

**actual base/head PR change → parsed source evidence → supported dependency graph → direct/transitive impacted components → contract findings/consumers → test candidates and verification gaps → explainable risk/release recommendation → validated JSON/Markdown and usable UI.**

Complete that chain before optional polish. Continue now in this same workspace.

## Archive notes

None.

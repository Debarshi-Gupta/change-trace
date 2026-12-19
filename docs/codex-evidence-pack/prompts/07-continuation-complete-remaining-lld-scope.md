# Prompt 07 — continuation complete remaining lld scope

## Record metadata

- **Date:** 2026-12-06
- **Commit:** #6
- **Implementation environment:** Existing local ChangeTrace workspace
- **Project:** ChangeTrace
- **Repository:** [https://github.com/Debarshi-Gupta/change-trace](https://github.com/Debarshi-Gupta/change-trace)

## User prompt text

Codex Continuation Prompt — Complete the Remaining ChangeTrace LLD v1.0 Scope
Repository: https://github.com/Debarshi-Gupta/change-trace
Workspace: Continue in the already-open local D:\change-trace workspace (or the actual current workspace path).
Authoritative product specification: CHANGETRACE_LLD.md, Version 1.0 (design baseline), dated 5 December 2026.
LLD SHA-256 expected by prior validation: 2F575E4AD54B287B91135D0F74BD48648B1B51A426457018ACD47B678A60A6B4.
Supplementary reference: CHANGETRACE_FREE_DEPLOYMENT_PLAN.md.
Historical context only: docs/codex-evidence-pack/.
Task: Implement the remaining substantial P0/P1 product scope, close the acceptance gaps, prepare (but do not execute) deployment configuration, and update the Evidence Pack throughout the work.
Git/deployment restrictions: Do not stage, commit, push, create branches/PRs/tags/releases, publish packages, deploy, or mutate cloud infrastructure. The user will review and perform Git/release/deployment actions manually.
Mission
Continue implementation of ChangeTrace in the existing repository and existing Codex conversation. The previous work already added a Tree-sitter WASM parser, evidence-bearing source graph foundations, bounded reverse-impact traversal, additional OpenAPI compatibility rules, local Git CLI support, an opt-in browser report cache, configuration validation, and initial evidence/validation records. Do not recreate these capabilities. Inspect the current workspace, identify which parts are genuinely complete, then spend the majority of this run implementing the remaining substantial LLD requirements and wiring them into coherent end-to-end paths.

Do not spend this run repeatedly re-running the same full test suite. Make meaningful implementation progress first. Use focused tests for a coherent feature slice, record what they prove, and run the complete validation matrix once near the end (plus a targeted regression run when a defect is fixed). If a test already passed against unchanged code and dependencies during this same run, do not rerun it without a reason. Do not replace engineering work with another audit-only response or repeated documentation refresh.

The product is not complete until a real code change can be traced through source evidence, dependency and consumer impacts, contract findings, candidate tests, verification gaps, risk contributions, and a usable report through the supported execution surfaces.
1. Authority, version and precedence — do not repeat earlier specification mistakes
1.1 The selected LLD is the sole implementation contract
Read the actual CHANGETRACE_LLD.md in the current workspace before changing code. Confirm its version and SHA-256. The intended selected file is Version 1.0 (design baseline) with the SHA above. It specifies:
- Tree-sitter WASM grammar adapters for Java, TypeScript/TSX and JavaScript/JSX.
- One deterministic TypeScript analysis engine shared by browser Web Worker, Node CLI and GitHub Action.
- A static-first web app, optional narrow Cloudflare archive-streaming Worker, local CLI and GitHub Action.
- Functional requirements FR-001–FR-034.
- Acceptance tests CT-001–CT-065.
Do not use an alternative/draft LLD, do not reinterpret the current LLD as v1.0.0, do not switch to JavaParser or the TypeScript Compiler API, and do not invent additional acceptance IDs. If the current local LLD SHA differs from the expected SHA, stop only long enough to inspect and compare it. Do not silently overwrite it. Report the mismatch and use the user-selected local LLD as authority unless the user explicitly says otherwise.
1.2 Deployment plan is informational and subordinate
Use CHANGETRACE_FREE_DEPLOYMENT_PLAN.md only to prepare a compatible build/distribution configuration, scripts, static hosting files, Worker configuration and CI workflows. It does not authorize actual deployment or publication. Where it conflicts with the LLD, the LLD wins.

The v1 architecture is static-first:
1. React/Vite static web application, with clearly labelled offline sample fixtures.
2. Browser Web Worker performs bounded live public-PR analysis using actual immutable base/head snapshots.
3. Cloudflare Worker, if configured, is only a constrained archive streaming proxy. It must not parse, index, persist or run source code.
4. Shared deterministic TypeScript engine is reused by browser, Node CLI and GitHub Action.
5. No hosted analysis API, database, job queue, Redis, paid LLM or server-side repository execution.
6. CLI supports public PR and local immutable base/head analysis.
7. GitHub Action runs against PR metadata/immutable SHAs using read-only permissions and emits report files/job summary.
Do not convert the product into a hosted backend or LLM wrapper.
1.3 Correct functional requirement meanings
Use the FR definitions in the actual local LLD. In particular:
- FR-013 = service/module discovery.
- FR-026 = browser IndexedDB analysis cache.
- FR-031 = cancellation.
- FR-032 = diagnostics.
- FR-033 = optional private GitHub access (P2; deferred for v1).
- FR-034 = optional runtime evidence (P3; deferred for v1).
FR-024 is the offline precomputed sample and FR-029 is report downloads. Do not repeat earlier incorrect mappings.
1.4 Evidence Pack is historical context, not proof

Verify every capability directly in the current source, configuration, tests and runtime output. Treat the latest working tree and reproduced checks as implementation evidence. Use the Evidence Pack to preserve the history of this engineering effort, not to establish source correctness.
2. Current known state — a starting hypothesis, not truth
The previous Codex run reported the following. Verify the local workspace before relying on it:
2.1 Recent claimed implementation
- OpenAPI same-document compatibility findings added for optional response properties, response-field requiredness, enum additions/removals and operation-level tightened security.
- Security tightening detection preserves an anonymous alternative and avoids copying enum values into reports.
- Audit/status/implementation-plan documents refreshed.
- Node 24.22.1 and pnpm 10.34.9 used.
- pnpm lint, pnpm typecheck, pnpm test (66 workspace tests, 22 analysis-core tests), focused analysis-core tests, pnpm build, and three Chromium E2E tests passed. The E2E pass required an elevated rerun after sandboxed runs stalled. Wrangler ran in local dry-run mode. Two upstream web-tree-sitter eval warnings remain.
- No live public PR, Action end-to-end/parity run, security fuzzing or performance benchmark was performed.
- No deployment or publication took place.
- The latest change reportedly modified 13 files, including analysis-core, audit/status/plan, and Evidence Pack files. Do not assume that exact file list remains current.
2.2 Latest published audit snapshot
The publicly visible docs/implementation-audit.md at the time of the prior review reported:
- 24 Pass, 18 Partial, 23 Unverified across CT-001–CT-065.
- Strict acceptance pass rate 24/65 = 36.9%; Partial is not Pass.
- CT-037/038 contract consumer mapping unverified.
- CT-039/040 Java JUnit and Vitest direct-import test mapping unverified.
- CT-041 missing-test scope wording unverified.
- CT-042 coverage SHA mismatch unverified.
- CT-043/044 risk integration scenarios partial.
- CT-047 complete Markdown evidence snapshot partial.
- CT-048 live graph keyboard/path selection partial.
- CT-049 missing-patch diff UI fallback unverified.
- CT-050 evidence drawer interaction partial.
- CT-052 real unknown public repository + PR unverified.
- CT-053 anonymous private/inaccessible repository behavior unverified.
- CT-054 cancellation unverified.
- CT-056 local CLI acceptance partial, despite the new runtime slice.
- CT-057 Action permissions unverified; CT-058 manual dispatch validation partial.
- CT-059 rate-limit/retry unverified.
- CT-060 malicious source end-to-end partial.
- CT-061 migration classification unverified.
- CT-062 AsyncAPI unsupported fixture partial.
- CT-063 IndexedDB lifecycle partial.
- CT-064 capability matrix partial.
- CT-065 three-runtime Action/CLI/web parity unverified.
The public GitHub main branch may lag the user's current local uncommitted work. It is reference-only. Never pull, reset, checkout, restore, clean, rebase or overwrite local changes to match GitHub. Re-audit the current workspace and update the status based on verified local code.
2.3 Initial progress estimate
A previous external review estimated the mandatory P0/P1 implementation at approximately 46–50% complete, while the strict CT pass rate was 36.9%. Treat this as a rough planning baseline, not an authoritative score. Recalculate once from a compact weighted capability matrix after inspecting local source. Keep three numbers separate:
1. Implementation completeness (effort-weighted P0/P1 capability estimate).
2. Acceptance verification (Pass / 65; Partial and Unverified do not count as Pass).
3. Release/deployment readiness (deployment has not occurred; production readiness cannot be claimed).
Do not inflate implementation completion because a component exists or the build passes. Do not reduce implementation completion to the test-pass fraction either.
3. Non-negotiable execution and safety constraints
1. Continue in this same repository and existing Codex session. Do not clone, reinitialize, recreate the monorepo, repeat setup, or generate a second implementation.
2. Start by inspecting git status --short --branch, current HEAD, the exact LLD hash, workspace files and relevant source. Preserve all user changes.
3. Never stage, commit or push. Do not run git add, git commit, git push, gh pr create, release/tag/publish commands, or equivalents. Do not create branches, tags, PRs or GitHub releases. User handles all Git operations.
4. Never deploy. No wrangler deploy, Pages deployment, Worker deployment, cloud account/resource mutation, npm publish, registry push, release workflow or live production setup. Local build and Wrangler dry-run are permitted only when useful and safe.
5. Do not execute analyzed repository code, scripts, package managers, build/test tasks, Maven/Gradle, workflows, hooks, containers or migrations. Only parse source and static metadata. This prohibition applies to browser, CLI, Action and any test harness that handles untrusted fixture repositories.
6. Do not use pull_request_target. Keep Action permissions read-only (contents: read, pull-requests: read only where needed). Do not post comments or write checks in v1.
7. No tokens in source, logs, browser variables, URLs, local storage, IndexedDB, report files or test fixtures. Public PR mode must not require a PAT.
8. No new database, hosted analysis API, queue, Redis, paid service or LLM requirement.
9. Keep findings deterministic and evidence-backed. Never infer Confirmed from name similarity, file proximity or a mere heuristic. Heuristics must be PROBABLE/POSSIBLE and explain their detector.
10. Never claim runtime call-graph certainty. Static call relationships have documented language/context boundaries.
11. Do not modify the supplied LLD to make implementation look complete. Do not weaken or delete acceptance requirements.
12. Do not suppress lint/type/test errors, widen Node engine constraints, skip tests globally or use no-tests pass flags.
13. If an environment restriction blocks a live external test or command, report it precisely and continue implementing everything else.
4. Work strategy — implement substantial scope, avoid test thrashing
This is critical. Do not spend the session running pnpm test, pnpm build and Playwright after every small change.
4.1 One-time baseline
At the start:
- Read existing AGENTS.md, README, status, audit, implementation plan and relevant packages.
- Inspect current Git status and diff summary without altering it.
- Read the exact LLD and deployment plan.
- Inspect the 13-file prior change summary only as a clue; source is decisive.
- Run only the minimum initial checks needed to establish whether the current working tree is usable. If the previous conversation already contains exact passing outputs from the same current source state, record them and do not rerun them just to reproduce identical output. If source/lockfile/runtime changed since those checks, rerun the narrow relevant command.
4.2 Prioritize implementation batches
Work through the implementation phases in Section 5. Complete one coherent vertical slice before switching to another. For a phase:
1. Inspect relevant implementation and requirements.
2. Design the smallest compatible change.
3. Implement multiple related files/modules as needed.
4. Add focused tests for the new behavior (not duplicate tests for already-proven behavior).
5. Run the affected package test/typecheck only once after the slice is internally connected.
6. Fix discovered defects, then move on. Do not rerun unrelated workspace-wide checks.
7. Record implementation decisions/evidence in the Evidence Pack once the coherent task is complete.
4.3 Full validation only at the end
Run the complete workspace validation matrix once after all substantial implementation phases:
- frozen install if dependencies/lockfile require it;
- lint;
- typecheck;
- full unit/integration tests;
- Playwright E2E;
- build;
- CLI smoke tests;
- Action metadata/workflow checks;
- security tests/fuzz smoke;
- benchmark run and report.
If one full validation step fails, fix it and rerun only that failed step plus directly affected tests. Do not rerun every successful command after a documentation-only change.
4.4 Do not stop at another plan
docs/implementation-plan.md already lists the current remaining work. Update it only if the source audit reveals changes. Do not return only a new audit or plan. The bulk of the task is implementation. Continue as far as the environment and available usage permit.
5. Prioritized implementation phases
Implement P0 before P1. Use the exact FR/CT meanings in the LLD and the current acceptance audit. Do not attempt P2/P3 optional features (FR-033/034); keep them explicitly deferred.
Phase A — P0 ingestion, file inventory and security boundaries
Close concrete ingestion/inventory holes before further analysis-layer expansion. Existing implementations should be extended, not rewritten.

Work items:
- Complete GitHub PR state cases (open, closed, merged), deleted/unavailable fork heads, exact immutable base/head resolution, and actionable errors.
- Verify changed-file pagination with multi-page fixtures, truncation at documented caps and missing patch handling.
- Add paired base/head immutable archive tests through the Node runtime.
- Complete archive validation for truncated streams/missing central directory, traversal, absolute paths, Windows drive paths, encoded traversal, duplicate/case-colliding paths, symlinks, compression ratio, expanded byte ceiling, per-entry limits, entry count, oversized text files, malformed UTF-8, LFS pointer files and submodule gitlinks.
- Ensure abort/cancellation releases readers, buffers and worker resources.
- Complete all file change classifications: added, deleted, modified, renamed, copied/type-changed where supported, binary, unsupported, generated/vendor/minified, migration/config/spec files. A rename confidence rule must preserve uncertainty.
- Migration v1 behavior is classification + review recommendation only. Do not implement SQL semantic schema compatibility (P2).
- Harden archive Worker allowlist/redirect/CORS/method/owner/repository/SHA validation and ensure it streams only. No persistence, decompression or source parsing in the Worker.
- Add deterministic tests for the exact cases missing from CT-005–020, CT-053, CT-061 as appropriate.
Exit target: ingestion + inventory errors are explicit, all fetched source is immutable-SHA-based, all boundaries are bounded, and no source execution occurs. Do not call a live GitHub test “passed” without a real controlled public repository/PR result.
Phase B — P0 Tree-sitter source extraction, symbol matching and graph quality
Preserve web-tree-sitter and the grammar adapters already in packages/parser-adapters. Do not migrate parser architecture.

Improve extraction/resolution only within the LLD's declared limits:
- Java: package/import/static imports; class/interface/enum/record/annotation; nested types; methods/constructors; modifiers/visibility; fields; parameter/return type text; annotations; extends/implements; object creation; method invocation and references where syntax supports it; test annotations.
- TypeScript/TSX/JavaScript/JSX: imports, exports/re-exports, type-only imports, aliases, interfaces, classes, functions/methods, calls, decorators, dynamic imports, JSX relationships only where supported.
- Stable symbol identity should survive line movement and use module/package, qualified name, kind and signature for overloads. Do not use only the line number as identity.
- Improve import resolution for TS extensions/index files, TSConfig path aliases only when configuration parsing is safely supported, package boundaries, Java packages/static imports and unique local declarations.
- Preserve ambiguous candidate sets and emit explicit unresolved-reference evidence. A unique simple name does not prove a method call target if overload/receiver dispatch is ambiguous.
- Add bounded CALLS, EXTENDS, IMPLEMENTS, REFERENCES_TYPE, IMPORTS, CONTAINS and service/module relations only where the LLD permits. Every edge must have source provenance, detector/rule version, confidence and endpoint validity.
- Ensure base and head parse/index are used to identify deleted imports and changed/removed symbols, but impact traversal follows the correct graph revision per LLD semantics. Keep historical/base evidence distinguishable from head relationships.
- Add repository boundary discovery for Maven multi-module, package/workspace manifests and documented directory conventions. Explicit .changetrace.yml mappings take precedence over heuristics. If Docker Compose/service descriptors are in scope per LLD, parse declarative YAML only—never execute them. Ambiguity stays PROBABLE/POSSIBLE.
- Ensure graph caps, cycle handling, deterministic ordering, max-depth and max-path truncation are reflected in report completeness/diagnostics.
- Ensure unsupported/parse-error files make analysis PARTIAL and never silently disappear from denominator/coverage.
Tests should close CT-021–029 evidence gaps, including Java overload ambiguity candidate evidence and two-child Maven module discovery. Add property tests for traversal and edge/path correctness. Do not implement dynamic runtime dispatch, reflection, Spring container simulation or full whole-program call graphs.

Exit target: changes in a supported fixture create actual changed symbols, evidence-bearing graph edges and direct/transitive reverse-impact paths; no curated graph is inserted into live report data.
Phase C — P0 risk model, evidence completeness and report quality
The latest OpenAPI patch improves specific contract inputs, but risk still needs full LLD integration.
- Audit the LLD risk scoring table and current calculateRisk inputs/factors line by line. Implement all required factors and rule IDs that are in P0/P1; do not invent new scoring weights unless the LLD labels them proposed and the choice is documented/validated.
- Include confirmed/probable consumers, breaking-contract severity, impact depth, verification gap, candidate tests vs executed tests, config/migration changes (classification-only), parser errors, unsupported intersecting areas, graph truncation and insufficient evidence as required by LLD.
- READY_FOR_VERIFICATION is not “safe to release”; retain exact advisory caveat language. INSUFFICIENT_EVIDENCE must override misleading low score when required surface is unknown.
- Findings should include source change, affected component/consumer, evidence IDs, path IDs, confidence, severity, explanation and action. Never claim a test passed because it was merely discovered.
- Ensure every impacted component has at least one evidence path; if no path exists, do not present it as impacted.
- Ensure JSON schema and Markdown report contain the same findings/paths/tests/limitations and accurate counts. Add golden snapshots and schema round-trip tests. Markdown must safely escape malicious source-derived text.
Close CT-043, CT-044, CT-046 and CT-047 with scenario-level tests, not only unit-level score examples.

Exit target: risk is derived from real analysis outputs, explainable by factors, deterministic and honest about missing evidence; reports are consistent across JSON/Markdown/UI.
Phase D — P0 frontend review experience
The live UI must be powered by actual AnalysisReport content, never by the synthetic sample graph.

Implement/finish:
- A full live impact graph using actual report nodes/edges/impact paths; select changed node, impacted consumer and path; highlight selected path; show node/edge type, confidence, source evidence and revision.
- Search/filter by service/module/node type/edge/confidence/depth/severity; pan/zoom/fit; aggregate/lazy expand within LLD graph bounds.
- An accessible synchronized list/table alternative with keyboard navigation and focus handling. Do not make pointer-only graph interactions the only way to inspect impact.
- Real base/head diff viewer using actual patch/hunks where available; if GitHub omits patch, show the explicit file-level fallback required by CT-049. Link changed hunks to parsed changed symbols when resolvable.
- Evidence drawer/detail panel for source path, line range, commit SHA (base/head), detector, confidence, and graph edge/path. Selecting a finding should navigate to related evidence.
- Findings/contract/test/risk sections with explicit state distinction: candidate/recommended/actually executed/passed/failed/not executed.
- Partial, unsupported, empty, loading, failure and cancellation states. A partial/unknown report must never look green or complete.
- Capabilities disclosure with versioned support for Java/TS/JS, unsupported language examples, OpenAPI scope, AsyncAPI unsupported, repository limits, cache privacy and static-analysis limitations.
- Responsive behavior and WCAG 2.2 AA target. Color cannot be the only signal. Add keyboard/E2E and responsive tests where the LLD specifies.
- Keep sample fixtures clearly labelled as synthetic precomputed output, distinct from live analysis. Offline sample must work without API/Worker/network after app load.
Close CT-048–050 and CT-064. Do not add visual polish that delays required review interactions.

Exit target: reviewer can start with a changed symbol and follow the actual evidence path to consumers, contract/test findings and risk; sample and live modes cannot be confused.
Phase E — P1 OpenAPI comparison and source-backed contract consumer mapping
The latest task added optional response fields, response requiredness, enum addition/removal and operation-level auth tightening. Preserve those tests and extend the rule set only to the exact LLD matrix.
- Complete OpenAPI 3.0 and 3.1 parsing for YAML and JSON into a canonical model.
- Resolve local same-document $ref safely with cycle/depth limits. Do not fetch external references. If multi-file local refs are explicitly in LLD, resolve only within the safe repository snapshot with canonical path validation; no network fetch.
- Implement remaining required compatibility rules: endpoint removal/addition, HTTP method changes, response type/schema changes, response status-code changes, request requiredness, nullable/type changes, enum changes, authentication requirement semantics (including anonymous alternatives), and other rules explicitly present in the LLD. For each rule add exact evidence and severity/confidence.
- Avoid incorrect compatibility classification: distinguish request vs response perspective and optional response additions vs required request additions. Do not copy enum values or source payloads into reports unless LLD requires safe excerpts.
- Implement source-backed consumer mapping. Use OpenAPI operation/path/method/schema names and parser-extracted imports/client references/config mappings only when there is evidence. Exact source reference = Confirmed/Probable as rules define; name-only/path-only matches remain Possible or heuristic, never Confirmed.
- Associate impacted consumers and their paths with contract findings. If no source evidence identifies a consumer, say no consumer was confirmed in indexed scope.
- Add tests for JSON/YAML, 3.0/3.1, operation removal/method changes/type/status/auth, requiredness/nullability/enums, local refs/cycles/missing refs/external refs, consumer exact match and name-only heuristic.
Close CT-030–038. Do not broaden into AsyncAPI P2; CT-062 only discloses unsupported event contracts.

Exit target: at least the LLD's breaking API scenario identifies an affected consumer with source evidence and appropriate candidate test(s), and a compatible change is not falsely flagged as breaking.
Phase F — P1 test-impact and coverage association
Implement genuine evidence-backed associations rather than filename-only guesses:
- Discover Java JUnit tests and common test layouts/annotations without running them.
- Discover TypeScript Jest/Vitest/Jasmine-style tests and common spec/test layouts.
- Map test imports/references to production symbols/modules/services. Explicit .changetrace.yml mappings outrank convention/naming heuristics.
- Model association kinds (explicit map, direct import/reference, same-module/layout, naming heuristic) and confidence. A naming heuristic alone must remain probable/possible according to LLD.
- Map candidate tests to changed/impacted components and contract findings where source/spec evidence supports it.
- Detect missing candidate evidence with wording: “No matching test found in the indexed scope”; never claim no tests exist globally.
- Coverage ingestion is only included where the LLD requires it. Validate JaCoCo/LCOV commit SHA/revision and source path mapping. A coverage report for base revision cannot be treated as head verification. Do not claim coverage if no matching artifact exists.
- Reports/UI clearly distinguish identified, recommended, executed, passed, failed and unknown. ChangeTrace must not execute tests.
Close CT-039–042 with JUnit direct-import, Vitest direct-import, gap wording and stale coverage SHA fixtures.

Exit target: every recommended test shows exactly why it was associated; gaps are scoped and honest; no test execution is claimed.
Phase G — P1 runtime surfaces, cache, diagnostics and Action parity
Complete the existing packages rather than duplicate analysis logic.

IndexedDB (FR-026):
- Inspect current cache implementation; preserve report-only storage and opt-in behavior.
- Cache key must isolate repository, PR, base/head SHAs, normalized config fingerprint, report schema, engine version and grammar/parser versions.
- Enforce TTL, entry count and byte quota/eviction from LLD; writes are best-effort and must not fail analysis.
- Do not store source code/blob contents. Support clear/disable and unavailable/private-mode/quota/corrupt entry behavior.
- Add test seams for clocks/storage adapters; test TTL, engine/schema/config version rotation, repository/commit isolation, corrupted entry, quota, unavailable IndexedDB, eviction, opt-in default off, clear/disable and proof no source blobs stored.
CLI (FR-027):
- Preserve public PR and local immutable Git base/head modes.
- Audit against LLD command names/options/defaults/output paths/exit codes. Implement missing options including config/ignore/language filters only where specified, resource caps, output format, cancellation and safe atomic output.
- Local mode reads Git trees/blobs without checkout, filters, external diff drivers, hooks or executing repository scripts; test shallow history/missing revisions, invalid refs, symlinks/submodules, file/byte caps, output overwrite refusal, cancellation and exit codes.
- CLI should reuse the same shared engine and generate reports semantically identical to browser/Action for identical inputs/config/version.
GitHub Action (FR-028):
- Keep runs.using: node24 and bundled dist/index.js synchronized from source using the repository build script.
- PR event uses exact PR base/head SHAs and fork head repository from event/metadata; manual dispatch explicitly requires repository + pull number and resolves SHAs via GitHub metadata. No arbitrary branch/SHA override unless LLD explicitly allows it.
- pull_request only, no pull_request_target; read-only permissions; no comments or writes. Support workflow summary and downloadable report artifact via documented usage. Ensure fork PR doesn't access private head content or substitute merge SHA/branch.
- Validate action inputs, invalid/missing event payload, API rate errors, artifact path output, fail-on policy and nonzero error behavior.
- Build action bundle; do not use it to publish or tag.
- Add safe local workflow/action metadata tests and a controlled manual GitHub verification procedure. Actual GitHub-hosted run may be unverified if no remote action run can be performed; do not fabricate it.
Diagnostics (FR-032):
- Complete phase timing/counters, stable safe error codes, correlation IDs, rate-limit reset/retry messaging, bounded transient retry and log redaction.
- Never log source text, auth headers/tokens, archive bytes, or full sensitive request details.
Close CT-055–059, CT-063 and CT-065 as applicable.

Exit target: CLI, browser and Action all use same engine and equivalent canonical report; only environment metadata differs. Cache never stores source content; errors and diagnostics are actionable and safe.
Phase H — Deployment preparation only (no deployment)
Only after P0/P1 functionality is substantially complete:
- Review Cloudflare Pages build/output, SPA fallback, _headers, Worker wrangler.jsonc/configuration, CORS allowlist placeholders, resource boundaries and health endpoint where required.
- Ensure no secret or credential is hardcoded or prefixed VITE_.
- Ensure .env.example has harmless placeholders only.
- Validate CI includes lint/typecheck/tests/parser fixtures/Playwright/build and security/static checks.
- Verify package and Action bundles are reproducible from current source.
- Add/update a local runbook and state NOT DEPLOYED explicitly.
- Use Wrangler local dry-run/bundle validation only if useful. Never deploy or authenticate to a real Cloudflare account.
- Do not publish npm packages, GitHub Action releases, Docker images or GitHub Releases.
6. Exact acceptance test strategy
6.1 Canonical test IDs
The only canonical acceptance IDs are CT-001–CT-065 in CHANGETRACE_LLD.md. Preserve each test's exact name, linked FR, test type, priority, setup/input, steps, expected result, validation and automation classification.

The current public audit snapshot is a starting map, not proof. Re-check the current local source and test file before retaining any status. The latest reported baseline is 24 Pass, 18 Partial and 23 Unverified. Do not reset this count, blindly copy it, or mark tests Pass because a related unit test exists.
6.2 Status definitions
- Pass: exact acceptance behavior is covered by a named reproducible automated test/check, and that test was run successfully against the current code.
- Partial: some behavior is implemented/tested but at least one explicit acceptance condition remains unmet/unverified.
- Unverified: no direct acceptance evidence, or external/manual validation has not been performed.
- Fail: direct test exists and currently fails.
- N/A/Deferred: only if the LLD explicitly says non-v1/P2/P3; do not use N/A for P0/P1 scope.
Never count Partial as Pass. Do not count an unrelated unit-test total as CT coverage. The LLD's stated minimum of 40 meaningful automated acceptance cases and all Critical/High acceptance checks must be satisfied before calling the P0/P1 contest release implementation complete; the final audit must still show all 65 case statuses.
6.3 Avoid redundant testing
- Use targeted package tests after each coherent implementation batch.
- Do not run the full unit suite after every small edit.
- Do not re-run Playwright repeatedly when the UI did not change.
- Do not repeat a successful build purely to reproduce it.
- At final gate, run the complete suite once, record exact command/version/exit code/count, and update statuses.
- When a failure is due to sandbox permission/environment rather than assertion, distinguish it and avoid repeatedly triggering the same failure. Use an approved/elevated run only when available and safe.
6.4 Required final validation
- Node >=24 <25, expected 24.x; pnpm pinned by repository (prior validation used 10.34.9). No engine override.
- pnpm lint (zero warnings where possible; explain upstream warnings accurately).
- pnpm typecheck.
- pnpm test (all packages).
- Parser golden fixtures, graph/property tests, contract golden tests, test mapping, cache tests, CLI tests, Action tests.
- pnpm test:e2e including offline demo, UI flows, graph/evidence interactions, report downloads, error/partial/cancel states and responsive checks.
- pnpm build.
- CLI local immutable commit analysis with a controlled fixture and public PR mode with injected/fake API tests; run a real public PR if network access allows.
- Action YAML/metadata lint and local integration tests; run controlled GitHub-hosted workflow only if authorized and possible. Do not write to PR or repository.
- Archive fuzz/security fixtures: path traversal, symlink, zip bomb/ratio, count/size cap, truncation, CORS/redirect allowlist, adversarial source, Markdown escaping, no-execution invariant and secret/log redaction.
- Performance baseline on documented fixtures and named machine/runtime: parse, graph, risk, report phase timings, p50/p95 where multiple runs are meaningful, peak RSS/memory, nodes/edges/files. Do not invent measured numbers.
- Report any live network/Action/production checks not performed as Unverified, never Pass.
7. Evidence Pack maintenance — after each coherent implementation task
The user requires docs/codex-evidence-pack/ to be updated after each completed implementation task. Follow this process at the end of every coherent task/phase (not after each keystroke):
1. Save the exact user prompt for that task under docs/codex-evidence-pack/prompts/ using a stable sequential name (e.g. 06-phase-a-ingestion.md). Do not paraphrase the prompt. If the task was initiated by this master prompt, preserve the relevant phase instructions and record that it was a phase of the master prompt. Never invent user text.
2. Add a task note with date/time, task scope, LLD FR/CT references, files changed, implementation summary, observable engineering rationale, alternatives considered where they were genuinely considered, tests run and exact results, and known limitations.
3. Update 02-session-timeline.md, 03-decision-log.md, 04-validation-ledger.md, 05-requirement-and-progress-status.md, and README.md where applicable. Append history; do not erase earlier records.
4. Update the pack's MANIFEST.sha256 for all changed pack files using the existing manifest format. Ensure relative paths and hashes are correct.
5. Record only observable engineering reasoning: constraints, evidence, trade-offs, code-level decisions and why a chosen implementation follows the LLD. Do not claim to record hidden model chain-of-thought or private internal reasoning.
6. Label evidence provenance: user-provided prompt, Codex response/claim, source inspection, automated test output, manual review, live external validation. Do not treat previous Evidence Pack contents as source truth. If a prior record is inaccurate, append a correction/erratum with date and reason; do not silently rewrite history.
7. Do not place credentials, tokens, private repository data, user personal data, unredacted logs, or hidden reasoning into the pack.
At final completion, the Evidence Pack must include this task's master prompt, each implementation-phase instruction actually acted on (with exact text or exact referenced phase excerpt), task notes, decision log, validation ledger and refreshed manifest. Evidence Pack updates are part of the task, but must not displace implementation effort.
8. Required implementation audit and prioritization
At the beginning, create a short internal work queue (or update docs/implementation-plan.md) from current actual gaps. Prioritize by product criticality and dependencies, not by how easy a test is to make pass.

Suggested priority order:
1. Source graph correctness and consumer evidence (the core differentiator).
2. OpenAPI contract consumer mapping and remaining compatibility rules.
3. JUnit/Vitest test associations and verification gaps.
4. Risk contributions and complete report evidence.
5. Live graph + diff + evidence UI.
6. Archive/ingestion critical security boundary tests.
7. Browser cache/cancellation behavior.
8. Local CLI and Action parity / controlled validation.
9. Deployment preparation and full validation.
If the current source shows any of these has already been completed, do not redo it—verify the implementation, update the queue and move to the next unmet requirement. Do not add a feature that is outside P0/P1 simply to fill time.
9. Final response required from Codex
At the end, provide a concise but evidence-based report containing:
1. Implementation completed: substantial user-visible and engine capabilities now working, with source paths/modules.
2. Requirement audit: FR-001–FR-034 status by P0/P1/P2/P3, using the exact LLD mappings. Explicitly defer P2/P3 FR-033/034.
3. CT audit: all CT-001–CT-065 with Pass/Partial/Unverified/Fail status, exact test file/name, and last successful validation command. Summary counts must add to 65.
4. Progress percentages: effort-weighted P0/P1 implementation completed/pending; strict acceptance Pass/65; release/deployment readiness separately. Explain method and uncertainty. Do not present a guessed effort estimate as a measured metric.
5. Validation results: exact Node/pnpm versions, commands, exit codes, test counts, warnings, E2E results, build, CLI, Action, security and benchmark status. Clearly distinguish local/fake tests from real external verification.
6. Known limitations: language/parser limitations, unresolved symbol cases, OpenAPI coverage, consumer mapping, test evidence, archive limits, unsupported AsyncAPI/migrations, and any missing environment validation.
7. Evidence Pack: list prompt/session files added, decision/validation/status updates and whether manifest hashes verify.
8. Deployment preparation: configuration/scripts prepared only; state NOT DEPLOYED and NOT PUBLISHED.
9. Git state: exact branch/HEAD and modified/untracked summary; explicitly confirm nothing staged, committed, pushed, tagged or released.
10. Remaining work: only genuine release blockers, ordered by priority.
Do not claim completion because a build passes, unit test count rises, a report schema exists, or a graph contains edges. The product gate is the end-to-end chain from an actual changed snapshot to evidence-backed impacted dependencies/consumers, contract compatibility, recommended tests, verification gaps, explainable risk and usable report across the required runtimes.

Start with the workspace audit, then implement the largest remaining P0/P1 slices. Do not stop after the audit. Do not spend the session rerunning the same checks. Preserve the user's Git state and keep deployment strictly out of scope.

## Archive notes

None.

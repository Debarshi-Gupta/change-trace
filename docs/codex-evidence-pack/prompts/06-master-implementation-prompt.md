# Prompt 06 — master implementation prompt

## Record metadata

- **Date:** 2026-12-06
- **Commit:** #5
- **Implementation environment:** Existing local ChangeTrace workspace
- **Project:** ChangeTrace
- **Repository:** [https://github.com/Debarshi-Gupta/change-trace](https://github.com/Debarshi-Gupta/change-trace)

## User prompt text

Codex Master Implementation Prompt — Complete ChangeTrace Against LLD v1.0
Repository: https://github.com/Debarshi-Gupta/change-trace
Working directory: use the already-open cloned repository in the current Codex workspace
Authoritative product specification: CHANGETRACE_LLD.md, version 1.0 (design baseline)
Supplementary deployment reference: CHANGETRACE_FREE_DEPLOYMENT_PLAN.md, version 1.0
Historical evidence: docs/codex-evidence-pack/ if present; historical context only, never authoritative proof
Mission: audit the current repository from source, implement and verify the remaining P0/P1 scope in the supplied LLD, prepare deployment-compatible configuration only, and append a truthful evidence record at the end of every completed task/phase.
Git policy: do not stage, commit, push, tag, create a branch, open a PR, publish a package, or create a release.
Deployment policy: do not deploy or modify live infrastructure. Local builds, dry-runs and deployment preparation are allowed.
Mandatory first instruction
This is a brand-new Codex conversation, so do not assume you have access to any previous chat history, previous prompts, or previous Codex reasoning. The repository already exists and is the starting point. Read the supplied LLD and deployment plan, inspect the actual working tree and source code, and establish the current state yourself before making changes. The user will supply CHANGETRACE_LLD.md, CHANGETRACE_FREE_DEPLOYMENT_PLAN.md, and may also supply the existing Codex evidence pack. Do not recreate the project from scratch.

The LLD v1.0 supplied with this task is the sole product implementation authority. It specifies Tree-sitter WASM and CT-001–CT-065. Do not substitute an alternate LLD, JavaParser, the TypeScript Compiler API, or a different acceptance catalogue. If the supplied LLD hash/version differs from the baseline below, stop and report the exact difference before silently changing scope.

1. Mission and document authority
Complete the existing ChangeTrace implementation so it meets the mandatory P0/P1 requirements and release acceptance criteria in the supplied CHANGETRACE_LLD.md v1.0 design baseline.

ChangeTrace is a PR-centred change-impact and release-confidence workbench. Its core chain is:

Actual base/head change → supported source parsing → evidence-bearing dependency graph → direct/transitive impact → contract compatibility → candidate tests and verification gaps → explainable risk/release recommendation → JSON/Markdown report and UI.

The first release is a static-first hybrid application:
- React + TypeScript + Vite frontend hosted later as static assets on Cloudflare Pages.
- One constrained Cloudflare Worker used only as a public GitHub archive-streaming proxy. It must never parse, index, or execute repository content.
- GitHub REST API for public repository/PR metadata and changed-file information.
- Browser Web Worker runs bounded Tree-sitter WASM parsing and the shared TypeScript analysis core.
- Node 24 CLI uses the same core and supports public PR and local immutable Git base/head analysis.
- Node 24 GitHub Action uses the same core, read-only permissions, and report outputs/job summary.
- Optional browser-local IndexedDB cache stores report metadata only, only with user opt-in.
- Deterministic offline fixtures remain clearly labelled as precomputed examples and are separate from live analysis.
- No hosted analysis backend, DB, queue, Redis, object store, login, private-repo integration, paid LLM, or source retention service is required for v1.
1.1 Source-of-truth order
1. Supplied CHANGETRACE_LLD.md v1.0: normative product scope, priorities, interfaces, limits, semantics, security, tests and acceptance criteria.
2. Supplied CHANGETRACE_FREE_DEPLOYMENT_PLAN.md: informational deployment guide. Use it to prepare compatible config/scripts/workflows/docs. Do not execute deployment or publication.
3. Actual repository source, tests, package manifests, workflows and Git state: ground truth for what is currently implemented.
4. docs/codex-evidence-pack/ if supplied: historical record of prompts and earlier session claims. It is not a source of truth for code existence, current behavior, validation, or completion. Every claim must be re-established by inspecting current files and running the relevant tests.
5. Earlier status documents/README claims: helpful pointers only; verify against source and tests.
If the LLD and deployment plan conflict, the LLD wins. If a status file claims something is complete but source/test evidence does not support it, mark it Partial or Unverified. If code exists but is not validated at acceptance level, do not call the corresponding acceptance case Pass.
1.2 Required LLD identity check
The selected baseline previously supplied by the user has:
- Document version: 1.0 (design baseline).
- Date: 5 December 2026.
- SHA-256: 2F575E4AD54B287B91135D0F74BD48648B1B51A426457018ACD47B678A60A6B4.
- Parser: Tree-sitter WASM.
- Acceptance catalogue: exactly CT-001 through CT-065.
- Functional requirements: FR-001 through FR-034.
At the beginning, compute the SHA-256 of the supplied LLD file. If it matches, record it. If it differs, compare the document version, architecture, FR definitions and CT catalogue and ask for clarification only if the difference materially changes the implementation contract. Do not revive a different JavaParser/TypeScript Compiler API draft. The prior evidence pack and old prompts may contain erroneous descriptions of other drafts; do not copy those errors forward.
2. Current public-repository baseline — verify, do not assume
The publicly accessible main branch was inspected on 6 December 2026. The observations below are a starting checklist only; your local working tree may be newer. Inspect and validate all of it independently. Relevant public paths include:
- README.md
- AGENTS.md
- docs/implementation-status.md
- docs/implementation-audit.md
- packages/parser-adapters/src/index.ts
- packages/analysis-core/src/source-graph.ts
- packages/analysis-core/src/index.ts
- packages/runtime-node/src/index.ts
- packages/runtime-node/src/local-git.ts
- packages/cli/src/index.ts
- apps/web/src/analysis.worker.ts
- apps/web/src/analysis-cache.ts
- apps/web/src/ui/App.tsx
- apps/archive-worker/src/index.ts
- action/action.yml and action/src/index.ts
- .github/workflows/ci.yml
The public source currently appears to contain:
- GitHub URL/PR normalization, metadata, immutable base/head SHA resolution, changed-file pagination, fork-head repository selection, archive retrieval/extraction and limits.
- Tree-sitter WASM Java, TypeScript, TSX and JavaScript parser adapters with declarations/imports/references/source ranges/diagnostics.
- Evidence-bearing file/declaration graph with unique local imports, selected inheritance/implementation and unique local call candidates; bounded reverse BFS and confidence filtering.
- Maven module declarations and heuristic directory groupings.
- A bounded OpenAPI same-document comparison and defensive handling for external/missing/cyclic/deep references.
- Shared browser/Node analysis, browser Web Worker, report contract and JSON/Markdown serialization.
- A labelled offline sample and separate live public-PR browser path.
- A report-only, opt-in IndexedDB cache with SHA/repository/PR/schema/engine/grammar/config dimensions, TTL, count/byte eviction and clear control.
- Public-PR CLI and local immutable Git base/head mode; config validation and capabilities command.
- Node 24 Action input contract and report/job-summary output path.
- Cloudflare archive Worker source, local build configuration and CI workflow.
The public docs/implementation-status.md describes most P0/P1 FR groups as Partial. The published docs/implementation-audit.md reports 21 Pass, 18 Partial, 26 Unverified out of 65, with strict acceptance verification of 21/65 (32.3%). It reports 58 unit tests, 3 Chromium E2E tests, typecheck/lint/build pass, and a manual local CLI smoke pass; live external PR, Action end-to-end, security fuzzing and performance benchmarks were not run. This status may be stale by the time you run. Recompute it from the current workspace.

Known documented gaps in the public branch include:
- FR-001–FR-005: ingestion exists but real GitHub integration, rename/move confidence and some archive/diff boundary tests remain.
- FR-006–FR-013: indexing, language inventory, full supported syntax extraction, symbol resolution and module/service discovery are Partial.
- FR-014–FR-016: OpenAPI subset exists, but important compatibility rules and source-backed consumer-to-contract mapping are incomplete.
- FR-017–FR-018: conservative test conventions exist, but import-linked JUnit/Vitest associations and coverage SHA association are incomplete.
- FR-019–FR-020: deterministic scoring/reporting exists, but complete LLD risk-factor coverage and report golden tests are incomplete.
- FR-021–FR-023: live report data is present, but a full interactive graph, source diff viewer, complete selectable evidence drawer and accessibility/mobile validation are incomplete.
- FR-024 and FR-029 are reported implemented (offline sample and report downloads).
- FR-025 live browser analysis path exists but has not been verified against a real, previously unknown public PR.
- FR-026 basic opt-in report-only IndexedDB exists but TTL/quota/corruption/engine-schema-config isolation/no-source-storage coverage is incomplete.
- FR-027 public and local CLI paths exist, but automated changed-commit acceptance, config/ignore/language parity, output/error/limit/exit-code coverage remain incomplete.
- FR-028 Action wrapper exists, but real Action run and CLI/browser/Action parity are unverified.
- FR-030–FR-032 capability disclosure, cancellation and diagnostics remain Partial.
- FR-033 (P2 private access) and FR-034 (P3 runtime evidence) are deferred by the LLD and must not block v1.
Never copy these baseline labels into the final audit without re-running checks. The local workspace is the implementation source of truth for this run. Public main is a comparison point only; do not overwrite local changes with it.
3. Non-negotiable constraints
1. Continue inside the already cloned/open repository. Do not clone a second copy, reinitialize the monorepo, recreate working packages, or replace the project structure.
2. Inspect and preserve existing AGENTS.md. Do not overwrite it with a generic file. Follow its actual instructions unless they conflict with the supplied LLD or safety constraints.
3. Before editing, run git status --short --branch, git rev-parse HEAD, inspect git diff, git diff --cached, and list untracked files. Record initial state. Never delete, reset, checkout, clean, stash, overwrite or discard user work.
4. Do not run git add, git commit, git push, git reset, git clean, git checkout, git restore, gh pr create, release/tag commands, or equivalent. User will stage, commit and push manually.
5. Do not deploy to Cloudflare Pages/Workers, GitHub Pages, Netlify, Vercel or any provider. Do not create cloud resources, alter account settings, set secrets, publish npm packages, publish a marketplace Action, push Docker images, create releases or use production deployment workflows.
6. Local builds, tests, preview servers, wrangler dev, wrangler deploy --dry-run, lint/typecheck, action metadata validation and package dry-run are allowed when they do not mutate remote systems.
7. Do not execute source, build files, tests, package scripts, workflows, dependency install commands or migrations belonging to analyzed target repositories. ChangeTrace is a static analyzer. It may execute its own trusted local tool code only.
8. Never use pull_request_target to analyze untrusted PR source. Keep Action permissions read-only by default. Do not post comments or request write permission unless specifically required by LLD (not default v1).
9. Do not add secrets/PATs/OAuth tokens/Cloudflare tokens or sensitive repo contents to source, logs, fixtures, frontend config or Evidence Pack. Never use VITE_* for secrets.
10. Do not make LLM calls a part of ChangeTrace's core analysis. All graph, impact, contract, test association and risk logic must remain deterministic and evidence-based.
11. Do not claim Confirmed for ambiguous, dynamic, framework-only or heuristic relationships. Use Possible/Unknown and explicit limitations.
12. Do not add databases, queues, Redis, hosted parser services, private repo OAuth, runtime telemetry, AsyncAPI semantic support or DB migration semantic analysis unless explicitly P0/P1 in the supplied LLD. P2/P3 stays deferred.
13. Do not weaken tests, remove assertions, suppress lint/type errors, widen Node engines, bypass lockfile consistency, or label untested behavior as passing.
14. If a check fails due to usage limits, OS permissions, missing browser/runtime or unavailable GitHub access, document the exact command, actual error and unverified result. Continue work that can be completed safely.
4. Required workflow — audit first, then implement
Phase 0 — Establish ground truth
1. Read the supplied LLD and deployment plan in full. Read root AGENTS.md, README, package manifests, lockfile, TS configs, scripts, all packages, tests, fixtures, workflows, schemas, Wrangler config and docs.
2. Verify LLD version and SHA-256 as described in §1.2.
3. Inspect the complete local tree and Git status. Compare local HEAD with origin/main only if the remote-tracking ref is already available locally; do not fetch, pull, reset or overwrite. List ahead/behind/divergence only if known.
4. Inspect every P0/P1 FR and every CT-001–CT-065 case directly in the LLD. Create an audit matrix with columns: requirement/case, exact specification, source path/symbol, direct test path/name, current command result, status (Pass, Partial, Fail, Unverified, Deferred), remaining work and evidence.
5. Re-run the existing baseline using the pinned toolchain: Node >=24 <25 (public snapshot used 24.22.1), pnpm locked to the workspace's pinned 10.x (public snapshot used 10.34.9), and required browser. Java is not required by this Tree-sitter LLD. Do not install Maven/Java unless the current LLD/source proves a real dependency.
6. Execute the repo's canonical commands (inspect scripts first): frozen install if needed, lint, typecheck, all unit/integration tests, Playwright E2E, production build, CLI smoke, Worker dry-run, action metadata/workflow lint. Preserve output and exit codes.
7. Compare README.md, docs/implementation-status.md and docs/implementation-audit.md with actual behavior. Treat them as stale until verified. Identify generated tracked assets and whether they should change as a consequence of trusted project build scripts.
8. Identify blockers and write a short, prioritized docs/implementation-plan.md or update an existing equivalent. Do not stop after planning; proceed to implementation.
Phase 1 — Complete P0 parsing, indexing and source relationships
Keep Tree-sitter WASM as specified. Verify parser package/grammar versions and licenses; pin compatible versions and record them. Preserve browser and Node compatibility through the existing adapter boundary.

Complete the LLD's actual supported syntax and indexing scope:
- Java: package declarations, regular/static imports, class/interface/enum/record declarations, nested types, annotations, fields, methods/constructors, modifiers/visibility, signatures, parameters/return-type text, extends, implements, method invocation and method references where the grammar and available static context allow.
- TypeScript/TSX and JavaScript/JSX: imports, exports/re-exports, type-only imports, dynamic imports (unresolved if necessary), interfaces, type aliases, classes, functions, methods, call references, decorators and relevant JSX relationships where explicitly supported.
- Stable symbol identities, qualified names, signatures, source ranges, snapshot SHA, parser/grammar version and per-file diagnostics.
- Error recovery: a malformed source file must not crash analysis of the remaining files; changed files with parser errors reduce completeness and must not be compared as if parsed successfully.
- Generated/vendor/minified/ignored files: classify and explain; do not silently omit.
Do not pretend Tree-sitter is a compiler/type checker. Use bounded local name/import/index resolution where supported. For ambiguous imports, overloaded methods, dynamic dispatch, reflection, DI, generated symbols and unresolved aliases, retain candidate/unknown diagnostics rather than fabricating one target. Implement exact evidence/provenance and confidence labels per LLD.
Phase 2 — Complete graph, service/module discovery and impact
- Build deterministic node/edge IDs, stable sorting and de-duplication across base/head snapshots.
- Keep direction correct: dependent/consumer to dependency/provider; reverse impact walks incoming edges from changed seeds to dependents.
- Preserve import, contains, extends/implements, calls (only uniquely supported), service/module, API/contract and test relationships with source evidence and detector/rule version.
- Make base/head comparison correct for removed dependencies, added/removed/modified/renamed/moved symbols and file-level fallback when a changed symbol cannot be resolved.
- Complete TS relative imports, index files/extensions/aliases only to the exact extent defined by LLD and explicit config. Resolve Java package/import relationships conservatively.
- Emit candidate sets/uncertainty evidence for ambiguous symbols where schema supports it; do not simply suppress all information.
- Add deterministic reverse BFS with cycle prevention, depth/node/path caps, confidence propagation and truncation warnings. Property-test every returned path against the underlying directed edges.
- Complete Maven module and service discovery from supported manifests/conventions in LLD; implement explicit config precedence and Docker Compose discovery only where LLD requires it. Clearly label path heuristics PROBABLE; a directory group is not a guaranteed deployable service.
- Test direct and transitive paths, cycle behavior, no duplicate paths, caps and graph determinism.
Phase 3 — Complete OpenAPI contract analysis and consumer mapping (P1)
Use only the OpenAPI behavior/rules defined in the supplied LLD; do not invent a broader compatibility product. Finish:
- OpenAPI 3.0 and 3.1 parsing for supported YAML/JSON inputs.
- Same-document/local $ref resolution with pointer validation, cycles/depth limits; external refs are not fetched and are explicitly unresolved. Multi-file local ref support only if LLD defines it; otherwise disclose limitation.
- Compare relevant paths/methods/operations, request/response bodies, properties, requiredness, types, enums, status codes and authentication/security changes exactly as the LLD compatibility table states.
- Distinguish breaking, compatible, possible and unsupported changes with deterministic rule IDs/severity.
- Build provider/consumer links from actual static source evidence, generated client references, explicit configuration or declared metadata in the LLD. Name-only matches are at most Possible/Probable; never Confirmed.
- Attach spec path, JSON pointer, base/head evidence, provider/consumer source ranges and related tests.
- Invalid or unsupported specs produce diagnostics and partial completeness without suppressing unrelated analysis.
Create golden fixtures for every implemented rule, including compatible additions that must not be falsely labelled breaking.
Phase 4 — Complete test-impact, verification gap and risk model (P0/P1)
- Discover Java tests (JUnit/common LLD layouts) and TypeScript tests (Jest/Vitest/common LLD layouts) from file paths, AST imports/references, annotations and allowed conventions.
- Prioritize evidence in the exact order specified by LLD: explicit config mapping/direct source reference/declared contract mapping before naming or proximity heuristics.
- Report each test as a candidate/recommended test; never claim it was executed. This product does not execute repo tests.
- Distinguish identified relevant tests, recommended tests, executed tests (none in the analyzer), pass/fail metadata only if externally supplied and SHA-matched, and areas with no evidence.
- Add the exact “no matching test found in indexed scope” verification gap wording; do not claim no test exists globally.
- Reject/ignore stale coverage whose revision does not match the analyzed head SHA. Only consume coverage formats explicitly supported by the LLD.
- Wire all risk factors from the LLD into the report; test each rule branch and worked examples. Risk index is prioritization, not probability. Missing/unsupported data must increase uncertainty and cannot become a falsely Low/Ready result.
- Release recommendation must be derived consistently from severity, impact, evidence and completeness. Add explanation/factor IDs to every material finding.
Phase 5 — Complete frontend, live workflow and browser persistence
- Keep sample mode and live PR mode separate. Sample must explicitly say precomputed fixture; it must not be used as fallback for live-analysis errors.
- Complete the results information architecture required by LLD: overview, changed files/diff, graph/impact, components/consumers, contracts, tests, risk, evidence, report downloads and capability disclosures.
- Implement an actual source diff viewer using base/head or safe patch data, including missing-patch fallback; connect diff hunks/symbols to graph nodes.
- Complete graph interactions: select node, highlight paths, expand/collapse, filter by type/service/edge/confidence/severity/depth, search, pan/zoom, fit/reset, detail/evidence drawer, and synchronized keyboard-accessible list/tree alternative.
- Display for every edge/finding: source SHA, path/range, relationship/detector, confidence and why it is included. Ensure visible impacted services have evidence paths.
- Implement all loading/progress/empty/no-findings/partial/error/unsupported/cancelled states. In particular, partial must never look like a fully analyzed safe/green report.
- Meet LLD responsive/accessibility targets. Verify keyboard navigation, reduced motion, contrast, focus, semantics and 1440/768/390px layouts.
- Complete the actual live browser flow: GitHub PR metadata → exact base/head SHAs → changed-file metadata → base/head archive proxy → safe ZIP validation/extraction → Web Worker parse/index/analyze → report. Show actual SHAs and actual inputs in results. No fixture substitution.
- Browser cache: preserve user opt-in and report-only/no-source persistence. Complete key isolation by repo/PR/base/head/schema/engine/grammar/config; TTL; max entry/count/bytes; LRU or documented eviction; clear/disable; unavailable/private browsing/quota/corrupt DB/version migration handling. Test that no source archive/text is stored.
- Cancellation must abort API/archive fetches, terminate Web Worker, prevent post-cancel cache/report writes, clean buffers and display cancelled state.
Phase 6 — Complete CLI, GitHub Action and shared-engine parity (P1)
CLI
Verify and finish both public PR and local immutable Git comparison modes:
- Public mode resolves actual PR metadata and base/head SHAs using the Node runtime.
- Local mode resolves user-supplied refs to immutable commit SHAs and reads Git trees/blobs without checkout, changing worktree/index, using external diff/textconv/filters, executing repo-defined commands, or following symlinks/submodules.
- Validate --repo/--pr vs --local/--base/--head mutually exclusive forms; validate flags, config, ignore rules, language options, output paths and max limits according to LLD.
- Preserve safe output semantics (no overwriting existing report unless LLD allows explicit overwrite); atomic report writes; correct JSON/Markdown names.
- Implement meaningful exit codes for invalid input, complete, partial, risk threshold and internal errors according to LLD.
- SIGINT/SIGTERM/AbortSignal cancellation must propagate safely; test every long-running phase where feasible.
- Keep capabilities, config validate, version, and help accurate.
GitHub Action
- Keep runs.using: node24; use shared analysis engine and bundled trusted dependencies/parser assets.
- PR event obtains repository/PR number from trusted event metadata and resolves exact base/head SHAs through GitHub. workflow_dispatch must validate explicit repository and PR number; never default to a branch or accept arbitrary SHA as a replacement for PR identity unless LLD explicitly says so.
- Use pull_request, not pull_request_target, for untrusted source; least-privilege contents: read (plus only required read scopes). No write permission/automatic comment by default.
- Handle forks/deleted forks, missing inputs, API limits, cancellation/timeouts, artifact creation failures and partial reports.
- Produce report files and the required step summary/artifact output as defined by LLD/deployment plan. If consumer workflow needs an upload-artifact step, provide a safe documented example and test it; do not claim the Action itself uploaded an artifact if it merely wrote a file.
- Pin third-party actions by verified immutable SHA in example production workflows; do not invent commit hashes.
Parity
For identical immutable snapshots, config, engine and parser versions, compare canonical normalized findings, graph edges, impact paths, risk and stable content hash across browser, CLI and Action. Exclude only documented environment fields such as generated timestamp/temp paths. Add deterministic automated parity tests, especially CT-055 and CT-065.
Phase 7 — Diagnostics, security, performance and release quality
- Structured phase events/timing/counters; safe error codes; correlation/run identifiers where specified; redact repository contents, tokens, headers and secrets.
- GitHub retry policy: no retry on invalid input/permission/rate-limit before reset; bounded retries only for transient 5xx/network failures; honour Retry-After/reset metadata.
- Verify archive safety: path traversal, absolute/drive path, symlink, duplicate/path normalization, compression ratio, total expanded bytes, file/entry count, individual file size, UTF-8/malformed source and deeply nested syntax. Add fuzz/property tests with bounded time and memory.
- Verify Worker CORS allowlist, fixed upstream route, HTTPS-only allowlisted redirects, unsupported methods, query parameters and request limits. Worker must stream only; do not buffer/parse archives there.
- Verify SSRF/redirect abuse, XSS/Markdown escaping, prompt-injection-as-ordinary-source, secret redaction, cross-origin cache isolation, no source persistence, no arbitrary source execution and no external OpenAPI ref fetch.
- Add performance benchmark fixtures for small/medium/boundary/adversarial repositories; record actual machine/runtime and p50/p95, memory/file/node/edge counts. Compare against LLD proposed targets honestly; do not fabricate benchmarks.
- Fix owned lint/type/test warnings. If upstream web-tree-sitter emits eval bundler warnings, explain and document the source; do not silence or patch dependency blindly.
- Ensure CI runs frozen install, lint, typecheck, all tests, parser golden tests, E2E, production build and safe dependency/security checks on Node 24. Do not run deploy workflows.
Phase 8 — Documentation, status and Evidence Pack
Synchronize README, capability matrix, security/privacy notes, architecture diagrams, local setup, CLI/Action examples, limits, errors, supported languages and limitations with actual behavior. Remove claims that are no longer true, but do not market unsupported features.

Update docs/implementation-status.md and docs/implementation-audit.md from actual source/tests. Keep FR-001–FR-034 mapping accurate and CT-001–CT-065 IDs exactly as in LLD. P2/P3 FR-033/034 should be marked Deferred by LLD, not treated as failed v1 gates. Every CT case must have exact test path/name and last command/result. Pass requires direct acceptance evidence; Partial requires a real but incomplete test/evidence; Unverified means no direct acceptance-level proof. Use Fail for a reproduced failed acceptance. Never infer a pass from a build or generic unit-test count.
5. Mandatory test and traceability requirements
The supplied LLD's CT-001–CT-065 catalogue is canonical. Do not invent new IDs, renumber, omit, or merge cases. Add supplementary tests with separate IDs if useful, but map the original 65 exactly.

Audit and complete these groups:
- CT-001–004: repository URL normalization, PR URL parsing, reject unsupported hosts/SSH, reject embedded credentials/query.
- CT-005–008: immutable PR SHAs, closed/merged PR handling, fork PR and missing/deleted fork head.
- CT-009–010: paginated changed-file listing and configured/GitHub cap behavior.
- CT-011–017: paired immutable base/head archives, truncated stream, traversal, symlink, compression-ratio bomb, 20,001-entry cap, LFS pointer/submodule behavior.
- CT-018–020: added/removed/modified classification, rename/move confidence, binary/unsupported file inventory.
- CT-021–023: Java AST, TypeScript/TSX AST, JavaScript dynamic imports/malformed source.
- CT-024–029: unique local import evidence, ambiguous Java overloads, cycle-safe BFS, transitive A→B→C impact, Maven multi-module and heuristic service boundaries.
- CT-030–038: OAS 3.0/3.1 YAML+JSON canonical parsing; response property removal; added required request property; optional response addition; enum removal/addition; tightened auth; external ref unsupported; actual consumer source mapping; name-only heuristic confidence.
- CT-039–042: JUnit candidate; Vitest candidate; missing-test evidence; coverage SHA mismatch.
- CT-043–045: worked breaking API risk; insufficient-evidence recommendation; deterministic score.
- CT-046–050: JSON schema; complete Markdown evidence; graph keyboard alternative; diff missing-patch fallback; evidence drawer with exact source location.
- CT-051–054: offline precomputed fixture; real previously unknown public repo/PR using actual SHAs/archives; private repo anonymous error; cancellation and worker termination.
- CT-055–058: browser/CLI canonical parity; local Git CLI base/head; Action permissions; workflow_dispatch input validation.
- CT-059–064: rate limit/transient retry; malicious source; migration detection only (no semantic DB claims); AsyncAPI unsupported disclosure; IndexedDB key and clear behavior; capability disclosure.
- CT-065: same controlled PR through browser, CLI and Action with canonical report parity and expected Action outputs.
The LLD traceability table links FR-001–FR-034 to these tests. Follow it exactly. At least 40 meaningful acceptance cases should be automated as the LLD/previous implementation handoff expects; all Critical cases must pass and High cases must pass or have a clearly justified, owner-visible waiver before declaring the contest release complete. Do not inflate the pass count with trivial tests.

Coverage targets in LLD are proposed engineering targets, not substitutes for behavioral tests: graph/risk ≥85% line+branch; URL/archive/diff security logic ≥90% branch; parser extraction ≥75% plus grammar fixture coverage; report serializer/schema ≥90%. Measure actual results with the project's tools and report if targets are not met.
6. Deployment plan usage — preparation only
The deployment plan is informational for implementation. The selected topology is Cloudflare Pages static SPA + optional streaming archive Worker + browser Web Worker + shared Node CLI + GitHub Action; no hosted analyzer/backend/database/queue/LLM. Prepare the project so future manual deployment is straightforward:
- Verify .env.example contains harmless placeholders only; no real credentials.
- Verify Worker config (for example wrangler.jsonc/`wrangler.toml`) has safe placeholder variables, explicit allowed-origin setup, bounded archive behavior and a compatible compatibility date.
- Verify Pages build command/output/root directory, SPA fallback _redirects, safe _headers/CSP where compatible with WASM and worker assets.
- Verify npm CLI packaging scripts and Action bundling scripts can be run locally; do not npm publish.
- Verify GitHub CI workflows run tests/build only. Deployment/release workflows may be present but must not be invoked; disable/defer their automatic trigger if that is required to guarantee no deployment from this task.
- Provide a manual future deployment runbook with NOT DEPLOYED status.
- Do not create or configure Cloudflare accounts, secrets, custom domains, GitHub OIDC, npm Trusted Publishing or production resources.
- Do not add a backend, DB, auth, persistent source store, or paid service contrary to the LLD.
7. Codex Evidence Pack — append-only, updated after every task
This requirement is mandatory because the user will later use the Evidence Pack as a record of the Codex development lifecycle. The directory is expected at docs/codex-evidence-pack/ (if the supplied pack uses a different path, inspect it and preserve its structure rather than creating a duplicate).

Critical trust rule: the Evidence Pack is historical documentation, not codebase evidence. It may contain incomplete, stale, mistaken or AI-generated statements. Never infer that code exists or works merely because the pack says it was implemented or tested. Verify against current source, tests, Git diff and actual command output. If old pack entries conflict with reality, append a correction/erratum; do not silently rewrite the historical entry.

At the end of each implementation task/phase, update the Evidence Pack before moving to the next task. Each update must be append-only where practical and include:
1. The exact user prompt/task instruction supplied for that phase (verbatim, or link to a verbatim prompt file stored in prompts/).
2. Task/session date and time with timezone; current Git HEAD SHA; whether the working tree was dirty at task start/end.
3. Model and reasoning effort only if actually known from user-provided session metadata. The user previously identified a prior session as GPT 6 Luna, High mode; treat that as user-reported historical metadata, not automatically as this session's model. For this run, record actual visible metadata if available; otherwise write Not independently available. Never fabricate model/version/effort telemetry.
4. Objective and acceptance criteria for the task.
5. Work performed: files/packages/modules changed and user-visible behavior added/fixed.
6. Decision rationale: concise, observable engineering rationale, alternatives actually considered, why the selected approach complies with the LLD, and any deviation/ADR. Do not claim to provide hidden chain-of-thought. Record decisions and reasoning summaries, not private internal model reasoning.
7. Validation evidence: exact commands, tool/runtime versions, exit codes, meaningful output summaries, test IDs covered, and links/paths to logs/artifacts. A test not run must be Not run/`Unverified`.
8. Failures, limitations, trade-offs, deferred items and next task.
9. Before/after requirement and acceptance status; no unsupported completion claims.
10. Hashes/checksums for any prompt files or evidence artifacts where practical; update MANIFEST.sha256 if the existing pack uses one.
Recommended append-only files (adapt to an existing pack instead of duplicating):
- README.md: index, scope, how to interpret evidence and explicit statement that pack contents are historical/not authoritative.
- prompts/: exact prompts, including this master prompt and each subsequent user prompt.
- Task notes: concise records per task/phase, in chronological order.
- decision-log.md: append dated decisions/ADRs with linked requirements and tests.
- validation-ledger.md: append command/test evidence, runtime versions and outcomes.
- requirement-status.md: current FR/CT matrix derived from source/test audit, with last verified commit.
- MANIFEST.sha256: checksums for prompt/evidence files if used.
Do not store credentials, PATs, private repository source, tokens, sensitive logs, local user paths containing personal names, or hidden chain-of-thought. Keep the pack commit-friendly and reasonably sized. Do not include raw huge test logs; include summarized excerpts and paths to reproducible local outputs if those outputs contain no sensitive content.

At the end of each task, make sure the Evidence Pack update itself is included in the task's final file list. Do not wait until the entire project is finished to update it.
8. Execution order and stop conditions
Execute Phases 0–8 in order, but prioritize dependencies and implement continuously. A task is not complete merely because its plan exists. For each task:
1. State the task's concrete goal and acceptance IDs.
2. Inspect current implementation and relevant tests.
3. Implement the smallest coherent change.
4. Add or update focused tests.
5. Run the focused tests and relevant workspace checks.
6. Update implementation status/audit and the Evidence Pack for the completed task.
7. Continue to the next task without asking the user to start a new Codex session.
If the Codex token/usage limit approaches, finish the current small task and update the Evidence Pack before stopping. Do not leave an undocumented, half-finished phase if it can be cleanly bounded.

Do not stop after the initial audit, architecture plan, parser work or UI work. Continue through the P0/P1 gates as far as the session allows. If time/usage is exhausted, provide a truthful handoff listing exact remaining tasks and the next best task; do not claim the LLD is complete.
9. Final response required
At the end of this session, provide an evidence-based engineering report:
1. Current LLD version and SHA-256.
2. Initial and final Git HEAD, initial/final working tree state, and confirmation no staging/commit/push/branch/PR/release/deployment occurred.
3. Work completed with files/packages and user-facing capabilities.
4. FR-001–FR-034 status with P0/P1 vs deferred P2/P3 clearly distinguished.
5. CT-001–CT-065 matrix: exact name, mapped test path/name, status and last command. Totals must add to 65. Count only direct evidence as Pass.
6. Exact validation commands, Node/pnpm versions, lint/typecheck/unit/integration/E2E/build/CLI/Action/security/performance results. Clearly label live GitHub and Action tests not run.
7. Implementation completion percentage and pending percentage, effort-weighted with explanation. Separately report strictly Pass CT cases /65. Separately report deployment preparation and actual deployment status; actual deployment must remain Not deployed.
8. Remaining blockers by P0/P1 priority and any LLD deviation/ADR.
9. Evidence Pack files updated, exact prompt(s) captured, latest task note and manifest status.
10. Confirm all changes are unstaged and ready for the user to inspect and commit manually.
Do not say “complete”, “release-ready” or provide a high percentage because the project builds. The central acceptance is the evidence-backed chain from actual PR changes to impacted dependencies/consumers, contract findings, candidate tests, verification gaps and a defensible recommendation—with equivalent core report semantics across browser, CLI and Action.
Start now
Begin with the Phase 0 audit. Read the supplied LLD and deployment plan, inspect the current Git working tree and all relevant source/tests, verify the LLD fingerprint, and update the Evidence Pack with this master prompt and the audit task record. Then implement the remaining P0/P1 work continuously. Do not deploy, publish, stage, commit or push anything.

## Archive notes

None.

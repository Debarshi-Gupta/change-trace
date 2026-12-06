# 07 — Limitations, Risks and Next Evidence to Collect

## 1. Current release blockers

1. Complete symbol resolution and graph relationship coverage for the constructs explicitly in the LLD. Retain source ranges and confidence/provenance on every relation.
2. Complete service/module discovery according to the supported manifests and path conventions; distinguish declared, inferred and heuristic boundaries.
3. Complete the remaining OpenAPI compatibility matrix and explicit `.changetrace.yml` consumer mapping precedence. Current exact imported `operationId` calls are source-backed; name/path association stays Possible, not Confirmed.
4. Complete JUnit/Vitest discovery and mapping edge cases, including configuration precedence and broader fixtures. Keep candidate-test associations separate from test execution and scope missing-test claims to the indexed snapshot.
5. Complete frontend diff viewer, evidence drawer, graph interaction, accessible list alternative, error/partial/loading/cancel states and downloads.
6. Finish cancellation from archive fetch through parsing, graph, serialization and UI; cancellation must not yield a complete-looking report.
7. Finish browser IndexedDB report-cache tests: schema validation, cache-key isolation, opt-in, clear, quota/corruption/private-browsing fallback, TTL and eviction. Do not cache source blobs by default.
8. Complete local Git CLI across normal, shallow, rename, symlink, submodule, output collision and Windows path cases; ensure no checkout/worktree mutation or repository-defined filters/hooks.
9. Complete Action integration tests for PR, fork, manual dispatch, least privilege, report artifacts, step summary, and CLI/Action/browser parity. Do not use `pull_request_target` for untrusted PR analysis. A missing or invalid GitHub head SHA is now rejected explicitly; end-to-end Action parity remains unverified.
10. Execute and map the CT-001–CT-065 suite; ≥40 meaningful acceptance tests should pass and all Critical/High cases must pass before calling the contest release complete.
11. Complete adversarial archive tests (including broader traversal, link, and malformed archive cases), source parser fuzzing and SSRF/redirect/CORS checks. Current fixtures cover normalized case collisions, symlink rejection, expansion ratio, entry count, truncated central directory and LFS pointer disclosure.
12. Benchmark the small/medium/boundary/adversarial fixtures and record machine/runtime, median and p95. Do not claim targets met without measurements.
13. Re-run full validation after any further implementation changes. Session Record 07 records the current successful lint, typecheck, unit, E2E, and build validation.

## 2. Explicitly deferred scope

- FR-033 optional private GitHub access (P2).
- FR-034 runtime evidence (P3).
- AsyncAPI/event contract semantic support is P2; v1 must accurately disclose it as unsupported (CT-062).
- Database migration semantic compatibility is not P0/P1. v1 detects/classifies migration files and recommends review without claiming column-level compatibility (CT-061).
- Additional languages, runtime traces, multi-repository organization graphs, AI-generated explanation and execution/build farm remain out of v1 scope.

## 3. Required evidence before a release claim

- Full final CT audit with actual test path/name and current run status for every CT ID.
- Latest `pnpm typecheck`, `pnpm test`, `pnpm test:e2e`, `pnpm lint`, `pnpm build` outputs under Node 24/pinned pnpm.
- Controlled public GitHub test repository + PR with actual base/head SHAs, both archives, report and screenshots.
- CLI local and public-PR smoke outputs on a clean machine; Windows compatibility evidence.
- GitHub Action workflow run URL, permissions evidence and downloadable artifact; action must not execute target repository code.
- Report parity result with normalized content hash across Browser, CLI and Action.
- Security validation reports and measured performance benchmark.
- Final user-visible capability/limitations matrix and README synchronized to code.
- Final clean/dirty Git status, exact diff summary and explicit statement that nothing was staged/committed/pushed/deployed.

## 4. Deployment readiness

**No deployment has been performed.** The deployment plan describes Cloudflare Pages for the static demo, a constrained archive Worker, npm distribution for CLI and GitHub Action distribution. During current implementation, configuration and CI packaging may be prepared and local dry-run builds may be run. Do not deploy Pages/Worker, publish npm, create GitHub releases/tags, or mutate remote infrastructure until the participant authorizes a separate release task and the LLD release gates pass.

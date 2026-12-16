# 07 — Limitations, Risks and Next Evidence to Collect

> **Roadmap mapping (6 December 2026, Session 09):** every blocker below is now a numbered task with CT/FR targets and a definition of done in [`docs/implementation-plan.md`](../../implementation-plan.md). Blockers 1–4 → Stage 3/4; 5–6 → Stage 6; 7 → Stage 8; 8 → Stage 7; 9 → Stage 7; 10 → Stages 1 and 9; 11 → Stage 9; 12 → Stage 9; 13 → Stage 1; new blockers 14–15 → Stage 0. Deployment/publication blockers → Stage 10 (authorization-gated).

## 1. Current release blockers

1. ~~Complete symbol resolution and graph relationship coverage for the constructs explicitly in the LLD.~~ **CLOSED (Session 12, Stage 3):** re-export chains, tsconfig `paths` aliases, nested `index.*`, Java static/qualified imports and ambiguity candidate-set evidence are implemented and tested; every relation retains source ranges and confidence/provenance. Remaining bounded-semantics limit is LLD-declared, not an open acceptance gap.
2. ~~Complete service/module discovery according to the supported manifests and path conventions; distinguish declared, inferred and heuristic boundaries.~~ **CLOSED (Session 12, Stage 3):** config → Maven → Compose → directory-heuristic precedence is implemented with `detectionMethod` labels, build-context containment and unmatched-root warnings; the two-child Maven fixture (CT-028) passes.
3. ~~Complete the remaining OpenAPI compatibility matrix and explicit `.changetrace.yml` consumer mapping precedence.~~ **CLOSED (Session 13, Stage 4):** CT-030–038 are re-verified by 11 named tests covering parameters, serialization/media types, range/pattern/format/status rules, discovery from standard paths/build configs/`apiSpecs`, declared consumer precedence (config → generated client → endpoint literal → dependency → name/path `POSSIBLE` only), and invalid/version/duplicate/cyclic fixtures. External/multi-document `$ref` and AsyncAPI remain LLD-deferred/unsupported and are disclosed, not claimed.
4. ~~Complete JUnit/Vitest discovery and mapping edge cases...~~ **CLOSED for the indexed-scope contract (Sessions 14-17):** candidate/recommended/executed are distinct fields (`recommendedTests` ranked by direct symbol -> service mapping -> path convention -> lexical; `testsExecuted` schema-constrained to `[]`); coverage credit is limited to head-SHA or explicit `coverage.currentReports`; missing-evidence wording stays indexed-scope; and the real PR produced a bounded candidate test with no execution claim. Explicit `.changetrace.yml` *test* mapping remains unimplemented and is disclosed, not invented.
5. ~~Complete frontend diff viewer, evidence drawer, graph interaction, accessible list alternative, error/partial/loading/cancel states and downloads.~~ **CLOSED (Session 17):** routed workspaces, findings filters, graph with synchronized keyboard list, bounded unified/side-by-side diff with hunk navigation, evidence drawer, sample index, JSON/Markdown downloads, completeness/error states and responsive layout are implemented and Chromium-tested (14 E2E cases).
6. ~~Finish cancellation from archive fetch through parsing, graph, serialization and UI; cancellation must not yield a complete-looking report.~~ **CLOSED (Session 17):** the Chromium slow-download cancellation E2E asserts worker termination, no partial report and an explicit cancelled state; Node CLI maps cancellation to exit 130.
7. ~~Finish browser IndexedDB report-cache tests: schema validation, cache-key isolation, opt-in, clear, quota/corruption/private-browsing fallback, TTL and eviction.~~ **CLOSED (Session 17, CT-063):** real `fake-indexeddb` tests cover key isolation, clear-all, source-free storage, seven-day expiry, opt-in behavior and unavailable/quota fallback; source blobs are never cached.
8. Complete local Git CLI across normal, shallow, rename, symlink, submodule, output collision and Windows path cases; ensure no checkout/worktree mutation or repository-defined filters/hooks. **Progress (Session 15, Stage 7):** the complete LLD §17.2 flag surface, atomic no-overwrite output, the 0/1/2/3/4/5/130 exit matrix and an exact base/head two-commit subprocess fixture now run on Windows; selection (`--ignore`, `--languages`) and the opt-in parsed-facts cache are covered. **Still open:** shallow, symlink, submodule and non-Windows portability cases, plus rename-specific CLI assertions.
9. Complete Action integration tests for PR, fork, manual dispatch, least privilege, report artifacts, step summary, and CLI/Action/browser parity. Do not use `pull_request_target` for untrusted PR analysis. A missing or invalid GitHub head SHA is now rejected explicitly. **Progress (Session 15, Stage 7):** input bounds and missing-input rejection are unit-tested, JSON/Markdown artifacts and the step-summary Markdown are exercised, actionlint v1.7.7 is green on all 4 workflows, workflow permissions are audited by `pnpm lint`, and browser/CLI/Action canonical parity passes with a recorded hash. **Still open:** a hosted Action run on a participant-controlled public repository (task 7.6) for the real artifact/step-summary URL, plus fork-specific evidence.
10. Execute and map the CT-001-CT-065 suite. **Progress (Session 17):** **62 Pass / 3 Partial / 0 Unverified (95.4% strict)**; the >=40 Pass threshold is met. CT-052 is now backed by the real public PR `sindresorhus/slugify#78`; CT-054/060/062/063/064 moved to `Pass` with named automated evidence. Remaining: CT-048 needs a human screen-reader record; CT-058 and CT-065 need an authorized hosted Actions run with artifact/step-summary URLs. Critical/High cases are otherwise closed.
11. Complete adversarial archive tests (including broader traversal, link, and malformed archive cases), source parser fuzzing and SSRF/redirect/CORS checks. Current fixtures cover normalized case collisions, symlink rejection, expansion ratio, entry count, truncated central directory and LFS pointer disclosure.
12. Benchmark the small/medium/boundary/adversarial fixtures and record machine/runtime, median and p95. Do not claim targets met without measurements. **Progress (Session 11, task 2.10):** single-run parse-only measurements for all six NFR-002 caps plus the NFR-004 100-file browser cap are recorded in `docs/performance-benchmark.md` (named machine, Node v24.23.0; caps unchanged, no performance claims). **Still open:** median/p95 (multiple runs), the small/medium/adversarial fixture set of LLD §21.2, and end-to-end timing vs NFR-001.
13. ~~Re-run full validation after any further implementation changes.~~ **CLOSED and re-run in Session 17:** pinned Node v24.23.0, `pnpm verify` (lint, workflow invariants, typecheck, **256 tests / 32 files**, Action dist fresh-build check 6/6), `pnpm test:e2e` (**14/14 Chromium in 39.4 s**) and `pnpm build` all exit 0. Any further implementation change still triggers a new re-run per roadmap section 1.
14. ~~**Toolchain blocker:** the current execution machine defaults to Node `v26.14.0`…~~ **CLOSED (Session 10):** fnm-installed Node **v24.23.0** as default alias (satisfies `>=24 <25` with `engine-strict=true`) + pnpm 10.34.9; `ERR_PNPM_UNSUPPORTED_ENGINE` no longer occurs. Stage 1 baseline validation executed.
15. ~~**Undecided section 6.1 stack deviation.**~~ **CLOSED (Session 17, ADR-0002):** the participant chose the recommended stack; React Router v7.18.7 and `@xyflow/react` 13.1.0 are adopted with a lazy-loaded graph, while existing CSS is retained and the patch viewer is a bounded unified/side-by-side diff rather than Monaco because reports exclude source excerpts. ADR-0002 plus Addendum 1 records the decision, bundle policy and fallback.

## 2. Explicitly deferred scope

- FR-033 optional private GitHub access (P2).
- FR-034 runtime evidence (P3).
- AsyncAPI/event contract semantic support is P2; v1 must accurately disclose it as unsupported (CT-062).
- Database migration semantic compatibility is not P0/P1. v1 detects/classifies migration files and recommends review without claiming column-level compatibility (CT-061).
- Additional languages, runtime traces, multi-repository organization graphs, AI-generated explanation and execution/build farm remain out of v1 scope.

## 3. Required evidence before a release claim

**Session 17 status:** most local evidence is now recorded (full CT audit, pinned-Node validation, real public PR, CLI/Action canonical parity, security/adversarial tests, capability matrix and synchronized README). Still missing: a hosted Actions run URL/artifact, a human screen-reader record, a p50/p95 benchmark set with coverage thresholds, and explicit deployment/release authorization. This is not a release-readiness claim.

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

**No deployment, publication, release, tag, commit or push has been performed (Session 17 re-check).** The deployment plan describes Cloudflare Pages for the static demo, a constrained archive Worker, npm distribution for CLI and GitHub Action distribution. During current implementation, configuration and CI packaging may be prepared and local dry-run builds may be run. Do not deploy Pages/Worker, publish npm, create GitHub releases/tags, or mutate remote infrastructure until the participant authorizes a separate release task and the LLD release gates pass.

## 5. Session 18 CI status — 14 December 2026

The supplied hosted run [49272482164 / job 151594040740](https://github.com/Debarshi-Gupta/change-trace/actions/runs/49272482164/job/151594040740) failed before install because `actions/setup-node@v4` could not locate pnpm for cache initialization. The local workflow now installs pinned pnpm 10.34.9 first and checks toolchain versions. No hosted post-fix run is available. The next evidence needed is a GitHub run URL showing the full verify job, including E2E, build and tracked Action-bundle verification.

The same run warns that checkout/setup-node action code targets Node 20 and is being forced to Node 24. This warning was not the reported failure; review compatible action revisions separately.

## Session 19 follow-up items

1. Obtain or inspect a successful GitHub Actions run after the latest CI changes before marking hosted CI verified. Existing workflow patches and prior failures are not a success result.
2. Review whether commit #18's `.wrangler/tmp/bundle-H696EP/middleware-loader.entry.ts` should remain tracked; make any cleanup only as a separate, intentional source change.
3. Treat commit #19's mobile overflow checks as targeted coverage. Broader route/content combinations and browser-specific layout behavior have not been exhaustively verified by this documentation-only session.
4. The `autocomplete="off"` attributes and DOM assertions do not guarantee every browser will suppress saved form suggestions; confirm behavior in supported browsers if this remains a product acceptance requirement.
5. Product status values in this pack remain at their previous evidence snapshot; do not interpret the history refresh or commit count as a 100% completion claim.

## Session 20 deployment/doc follow-ups

1. Exercise a controlled live public PR end to end on the deployed site, comparing the displayed base/head SHAs to GitHub and verifying the actual archive stream and report.
2. Test that an unlisted Origin receives no permissive CORS header; current evidence only records a successful preflight from the production Pages origin.
3. Check the Cloudflare account dashboard directly for current Free plan, payment-method state and usage; provider product pages cannot prove account-specific billing configuration.
4. Inspect a successful GitHub Actions run after the latest CI fixes; this README/deployment session did not run or trigger hosted CI.
5. Recheck the linked provider pricing/limits before future deployment because free plan quotas and onboarding terms can change.
6. Keep the demo's sample clearly identified as precomputed. No screenshot was retained because the available capture exposed personal browser chrome/bookmarks; capture a clean app-only image/video separately if a visual artifact is still needed.

## Session 21 closeout gates

1. CT-048: obtain and retain a human screen-reader review against the LLD's keyboard/list expectations.
2. CT-065: after separate deployment authorization, update the deployed browser and re-run slugify, tsup and Petclinic against the recorded immutable SHAs; require two tsup PR files (with divergence warning) and no `Visit.java` test candidate. Run the controlled hosted Action and retain artifact/step-summary URLs and canonical parity evidence.
3. Recover and record the exact Petclinic base SHA from the original metadata/report or rerun metadata capture before treating its result as fully immutable input provenance.
4. Diagnose Playwright shutdown and obtain a clean `pnpm test:e2e` exit. The observed 14/14 bodies are not a clean suite pass.
5. Obtain a post-fix hosted CI run. The previous supplied run predates the fix and does not prove current hosted success.
6. Only after the above and a separate release authorization, complete deployment smoke/security checks, publication/release gates and re-score Workstream I. Current status is not release-ready.

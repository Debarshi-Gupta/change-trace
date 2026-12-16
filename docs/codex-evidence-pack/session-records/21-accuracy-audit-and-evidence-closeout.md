# Session 21 — accuracy audit and evidence closeout (16 December 2026)

## Scope and provenance

Re-audited the current working tree at baseline HEAD `960b8f1639a6de99d416763213460215cc74233c9` against `docs/changetrace-lld.md`, the implementation audit/status, acceptance evidence, prior hosted-CI record and evidence-pack manifest. The user selected engineering/evidence completion as this task's goal; release/deployment remains separate. No source code, scripts, tests, workflows, hooks or commands from analyzed repositories were run. Public repositories were read-only inputs. No deploy, publish, cloud change, release, commit, push or tag was performed.

## Code findings and corrections

1. **Archive body limit bypass:** the Worker used `Content-Length` before forwarding the body. It now counts actual streamed bytes, enforces the same limit if the header is absent or false, cancels the upstream reader when exceeded, and returns a clear 413 size-limit response. Regression tests cover missing header, false small/large length, exact boundary and overflow/cancellation.
2. **PR change-list ambiguity:** comparing complete base/head snapshots had allowed unrelated divergence to appear as PR changes. For GitHub/local PR inputs, the PR file list/local diff is now authoritative. Snapshot-only differences are counted and disclosed, never attributed to the PR. The `egoist/tsup#1429` run exposed the case: GitHub lists two paths; snapshots differ in 18; final CLI report counts two and reports 16 snapshot-only differences. ADR-0009 records this decision.
3. **Java test false positive:** a case-insensitive `IT.java` suffix marked `Visit.java` as a test. Suffix detection is corrected; the production source is excluded and changed test-named files remain probable candidates. Candidate language continues to say “candidate”; ChangeTrace does not claim test execution.
4. **Workflow invariant false positive:** the workflow scanner previously treated Markdown snippets as workflow YAML. It now inspects actual `uses:` workflow entries only. Additional edge coverage addresses unknown statuses, additions/deletions, rename-without-source, skipped removals and missing contract snapshots. GitHub URL normalization has a redundant branch removed.
5. **LLD clarifications:** change-list authority, snapshot divergence disclosure, changed test-named-file candidate wording and actual Worker byte counting are documented narrowly; deferred semantics remain disclosed.
6. **Config and language boundaries:** config fields outside the implemented subset retain named warnings per ADR-0005. Java/TypeScript analysis remains bounded and syntax-aware; AsyncAPI and database migration semantics remain deferred. No added feature claim exceeds the implemented subset.

## Acceptance and independent repository cases

Current strict CT result: **63 Pass / 2 Partial / 0 Unverified (96.9%)**. CT-058 passes its LLD-defined automated dispatch-input safety case; hosted distribution evidence is tracked under CT-065. CT-048 remains partial pending a human screen-reader record. CT-065 remains partial pending hosted Action artifact/step-summary evidence and live-browser parity after the code is deployed under separate authorization. Weighted A–I estimate remains **87.8%**, unchanged and distinct from CT rate; workstream I is release-gated.

| Public PR | Immutable base / head | Corrected local CLI outcome | Evidence |
|---|---|---|---|
| `sindresorhus/slugify#78` | `7c318bd1aa4b4affab29761f15a9604323fe2a3b` / `9f31d620a761e3a6c5dcea2766c98d9044d1b9c1` | COMPLETE; 4 changed, 4 parsed, 6 symbols, 1 path, 1 candidate, 0 findings/errors | JSON `6D5EF869119AF85EF04D2D0F3D773D11021FB573702484A0ECA7E97884E57AA6`; Markdown `2DB4FBE99E4FCF64C7B140B6731465B29341FDA680C659163F5FD60638FB91DD` |
| `egoist/tsup#1429` | `6705d39dd6d2233077150376abccac32fba89f20` / `4b8188575cceb2d1d08ef046366d28403d0ac904` | PARTIAL; 2 authoritative changed paths, 16 snapshot-only diffs disclosed, 4 symbols, 48 parsed, 0 parser errors, path/depth limits disclosed | JSON `637000526ADF030DB157513CF5D1A4FAD17CF2F237A9EB0E9F269FCFBC5CE63B`; Markdown `0566D2E0CA454D685636ED86699D17AB641D035B875BBD1B9088C1CA6953921F` |
| `spring-projects/spring-petclinic#2759` | recorded in validation ledger / GitHub metadata snapshot | INSUFFICIENT; 3 changes, 2 changed symbols, 50 parsed, 0 parser errors, 1 finding, 2 candidate tests; corrected CLI excludes `Visit.java` | JSON `74782DC24DADCF7541255B4E38CFA9C62A8C95D9F60783848C0275C00B0B7519`; Markdown `602888C8702193818070334235C5D88A69F1F9929AC5FDDBFA7390E7371DD0A3` |

The deployed browser was read-only tested against all three PR candidates. It returned the expected slugify result but stale behavior on tsup (18 snapshot diffs presented as PR changes) and Petclinic (false `Visit.java` test candidate). Those observations are evidence of a deployment/source mismatch, not passes for the corrected local code. Correct browser behavior requires a separately authorized deployment and re-run. The hosted Action was not triggered; local Action bundle parity on slugify is recorded in the validation ledger.

## Validation and remaining boundaries

- Node `v24.24.0`, pnpm `10.34.9`; `pnpm verify` passed: lint/workflow invariants, typecheck (11 projects), 291 tests across 11 packages, Action distribution freshness.
- `pnpm build` passed (Worker dry-run, web, CLI, Action); upstream web-tree-sitter `eval` warning remains.
- E2E: all 14 Chromium test bodies were observed passing with the existing browser cache, including keyboard access, but Playwright hung during shutdown and did not return a clean suite exit. Do not claim a complete E2E command pass.
- Coverage: analysis-core 95.78% lines / 88.23% branches; parser adapters 82.69% / 76.88%; GitHub client 100% / 90.07%; archive Worker 98.8% / 92.4%. Named targets are met where specified; parser browser adapter individual coverage remains lower than package-level coverage.
- Five-run slugify CLI benchmark: 3,496 / 2,183 / 1,939 / 2,007 / 1,851 ms; nearest-rank p50 2,007 ms, p95 3,496 ms, n=5. 10,000-file parse: 3.057 s. Worker limits and timings are in the validation ledger.
- Local Action/CLI slugify results match after normalizing generated timestamp, correlation ID and durations: canonical SHA-256 `3dd5610dd576799ab46333573ef61b0dca40a1f9d3f809fb6c6c9be2eb2c0602` (final source build); Markdown SHA-256 matches exactly. Action summary equals Markdown plus newline. This is local bundle evidence, not a hosted run.
- Post-fix hosted CI, hosted Action artifact/step-summary URL, manual screen-reader sign-off, clean E2E shutdown and current deployed-browser parity remain open. Release readiness is **No**. Deployment/publication/release require separate authorization.

## Evidence hygiene

The evidence pack stores immutable SHAs, counts, report hashes, test outcomes and provenance—not public repository source or archives. Local generated reports were kept under a temporary directory, outside the repository and pack. Existing untracked `.pnpm-store/` was preserved and excluded from the manifest. This session's Playwright `apps/web/debug.log` was generated locally and removed. No external repository code was executed.

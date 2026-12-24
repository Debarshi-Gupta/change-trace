# Completed Validation Ledger

## Hosted GitHub CI — Commit #26

| Commit | Hosted run | Result | Notes |
|---|---|---|---|
| `d285a545d217ae33d01b16267acdb21b8c13abe9` (#26) | [CI run #28](https://github.com/Debarshi-Gupta/change-trace/actions/runs/50891884701) | **Success**, 1m 29s | `push` on `main`; the `verify` job completed successfully. GitHub emitted a Node.js 20 deprecation warning for existing setup actions, but the run passed. |

This run verifies hosted CI for Commit #26. It does not establish Action artifact/step-summary behavior; that requires the separate manual smoke workflow below.

## Hosted GitHub CI — Action smoke workflow correction

| Commit | Hosted run | Result | Notes |
|---|---|---|---|
| `a7f977fc79df6dc1c834c09116cded0e3ed6e293` (#28) | [CI run #30](https://github.com/Debarshi-Gupta/change-trace/actions/runs/51279670984) | **Success**, 1m 50s | Corrected actionlint's handling of a local Node 24 Action reference and a ShellCheck single-quote warning. The run validated the checked-in workflow. |

## Hosted GitHub Action — controlled public PR

| Item | Evidence |
|---|---|
| Workflow run | [GitHub Action smoke #1](https://github.com/Debarshi-Gupta/change-trace/actions/runs/51280709348), **Success**, 12 seconds; workflow commit `a7f977fc79df6dc1c834c09116cded0e3ed6e293`. |
| Analyzed PR | [`spring-projects/spring-petclinic#2759`](https://github.com/spring-projects/spring-petclinic/pull/2759). The user-supplied `Debarshi-Gupta/spring-petclinic-rest` repository had no PR, so the run used this existing public PR and made no change to the analyzed repository. |
| Immutable inputs | Base `1a87d2987d2cb7bd4247859db286b068cad1c40c`; head `9b8232ad8a956361a106857410630ac19ed69e21`. |
| Action result | Engine `0.1.0`, schema `1.0`, `INSUFFICIENT`, recommendation `INSUFFICIENT_EVIDENCE`; 3 changed files, 2 changed symbols, 2 candidate tests, 0 tests executed. This is the report's evidence grade, not a workflow failure. |
| Step summary | Run summary includes repository, PR title/number, exact base/head SHAs, config fingerprint, engine/schema versions, completeness, recommendation, and report overview. |
| Artifact | [Artifact download page](https://github.com/Debarshi-Gupta/change-trace/actions/runs/51280709348/artifacts/17639503113), `changetrace-action-pr-2759-51280709348`, 148 KB, GitHub SHA-256 digest `f0016aacfa52d84626b82d38a1fa8b046135d7070dfbafe143fa149da2a033c2`. The workflow required non-empty `changetrace-report.json` and `changetrace-report.md`, parsed the JSON, checked repository/PR identity and both 40-character SHAs, then uploaded both files. GitHub shows the artifact as downloadable; browser policy prevented independent local ZIP readback in this session. |
| Three-runtime parity | Fresh browser and CLI reports for the same PR inputs match after fixing `generatedAt`, omitting `diagnostics.correlationId`, and emptying `diagnostics.durationsMs`, as in `normalizeReportForComparison`. Canonically sorted normalized JSON SHA-256: `c543aa997a431d6313d492b7de906c8cd2ff6ba515b3d1957cd93d5d49ef144f`. This was the limitation of that verification session. The developer subsequently reports completion of CT-065, including three-runtime parity. |
| Versioned release | [GitHub Release `v0.1.0`](https://github.com/Debarshi-Gupta/change-trace/releases/tag/v0.1.0), published 23 Dec 2026 and verified to target reviewed commit `a7f977fc79df6dc1c834c09116cded0e3ed6e293`. The README example pins this exact full SHA. npm/CLI publication remains pending. |

The run used least-privilege `contents: read` and `pull-requests: read`, checked out only the ChangeTrace repository, and analyzed downloaded snapshots without executing the target repository. Report payloads were not added to this repository.

## Local workspace validation — 18 December 2026

Environment: Windows, Node `v24.24.0`, pnpm `10.34.9` (the exact versions declared by the project).

| Command | Result |
|---|---|
| `pnpm verify` | Exit 0. Lint and workflow invariants passed; typecheck passed across 11 projects; unit/integration tests passed (**291 tests**); tracked Action bundle matched a fresh build (6 files, SHA-256 checked). |
| `pnpm build` | Exit 0. Web, CLI, Action, and archive Worker dry-run builds completed. Vite emitted the existing upstream `web-tree-sitter` `eval` warnings. |
| `pnpm test:e2e` | Exit 0 with **14/14 Chromium tests passed**. The test bodies passed in the sandbox, but Playwright’s Windows child-process cleanup stalled there. The same command was rerun with normal process-control permissions and exited cleanly. An HTML report was generated and retained outside the repository. No Playwright configuration or product-code change was needed. |

Playwright’s pinned Chromium browser was installed to the user-level cache to make the browser executable available. No repository dependency or lockfile was changed for that setup.

## Deployed browser ↔ CLI public-PR parity — 18 December 2026

Each case was analyzed in the deployed browser and with the freshly built local CLI against the same immutable base/head SHAs. Browser JSON downloads and CLI JSON/Markdown outputs were stored outside the repository. Both reports were normalized with the engine’s `normalizeReportForComparison` semantics: fixed `generatedAt`, omitted correlation ID, and empty diagnostic durations. **Each normalized browser report matched its CLI report byte-for-byte after serialization.**

| Public PR | Base SHA | Head SHA | Result and parity facts | Normalized JSON SHA-256 |
|---|---|---|---|---|
| `sindresorhus/slugify#78` | `7c318bd1aa4b4affab29761f15a9604323fe2a3b` | `9f31d620a761e3a6c5dcea2766c98d9044d1b9c1` | `COMPLETE`; 4 changed/parsed files, 6 changed symbols, 1 impact path, 1 candidate (`test.js`), 0 findings, 0 parser errors. | `92d31ee8c1431a47c99000b67c76bc1214f49f1197e745a34f35acee28cda7d1` |
| `egoist/tsup#1429` | `6705d39dd6d2233077150376abccac32fba89f20` | `4b8188575cceb2d1d08ef046366d28403d0ac904` | `PARTIAL`; exactly 2 authoritative changed files, 4 changed symbols, 100 bounded impact paths, 1 candidate (`test/index.test.ts`), 0 findings/errors; 16 snapshot-only differences disclosed, 14 unresolved local imports disclosed. | `688c22157a7e83c042587b2c6b95ca1e10ab504ab1f5544b834026db6a770bf7` |
| `spring-projects/spring-petclinic#2759` | `1a87d2987d2cb7bd4247859db286b068cad1c40c` | `9b8232ad8a956361a106857410630ac19ed69e21` | `INSUFFICIENT`; 3 changed files, 2 changed symbols, 0 impact paths, 1 disclosed source-impact finding, 2 probable test candidates (`PetControllerTests.java`, `PetClinicIntegrationTests.java`); `Visit.java` is not a test candidate; 0 parser errors. | `9196768122f47412f63b573ffa0734f353b0b582630af5c8dde5ab92d64e6124` |

The browser reports showed actual live-analysis identity and immutable SHAs. A live failure is not substituted with a sample: the UI error path creates no report, sample routes are explicit, and the product text states that fixtures are never a fallback. The source and E2E suite also cover cancellation/no-partial-report behavior.

## Validation record scope

This ledger reports the latest verification executed against the current workspace baseline. Earlier run totals and troubleshooting notes were removed from the submission pack because they described superseded snapshots; implementation history remains traceable through the commit review and lifecycle timeline.

## Validation boundaries

ChangeTrace inspects source statically. Tests listed in reports are candidates; repository code, build scripts, workflows, migrations, containers, and tests from analyzed repositories are never run. The local PR runs are read-only public inputs. Hosted workflow evidence is not implied by local validation.

## Telemetry artifact validation — evidence-pack update

The supplied file `C:\Users\Fallen Angel\Downloads\opentelemetry_changetrace.jsonl` was copied byte-for-byte to [`evidence/opentelemetry_changetrace.jsonl`](./evidence/opentelemetry_changetrace.jsonl). Its SHA-256 is `d057082c05b79180aada3546efb734787f190bb1851ed888446b54cbd86339e9`.

| Check | Result |
|---|---|
| Supplied source and copied artifact SHA-256 comparison | Passed; both are `d057082c05b79180aada3546efb734787f190bb1851ed888446b54cbd86339e9`. This verifies byte integrity relative to the supplied source copy, not independent source authentication or the export collection chain. |
| JSONL parse, one JSON object per line | Passed. |
| `codex.conversation_starts` count | 21. |
| `codex.user_prompt` count | 23; one conversation contains three prompt events. |
| Model and effort records | All conversation starts identify `gpt-6-luna`; completed responses have recorded reasoning-effort values. |
| Prompt/session matrix | Reconciled by conversation-start order to the 21 archived prompt records; first completed-response effort is authoritative, with subsequent changes separately documented. |

Commands used for this artifact check: `Copy-Item -LiteralPath ... -Destination ... -Force`, `Get-FileHash -Algorithm SHA256 ...`, and a read-only Python JSONL parse/count/reconciliation script. The supplied-source and destination hash comparison, parse, counts, and field reconciliation passed. These checks validate the copy’s integrity and telemetry structure, not independent source authentication or product implementation correctness. Product tests and builds were not rerun for this documentation-only update.

## Decision and conclusion traceability

The [decision log](./03-decision-log.md) records choices visible in the architecture and implementation history, with ADR links for material architectural decisions. The [commit review](./09-commit-history-and-implementation-summaries.md) provides patch-derived conclusions for individual changes. This ledger records aggregate local verification, browser/CLI parity, telemetry artifact integrity, hosted CI, and Action distribution. Telemetry commands and outputs are retained as historical event attributes, not silently substituted for validation records. The hosted Action run, artifact, step summary, and v0.1.0 release are verified; the developer subsequently reports normalized three-runtime parity and screen-reader validation complete.

## Developer-reported acceptance closeout

The developer reports CT-048 manual screen-reader validation and CT-065 three-runtime parity complete. The strict matrix is now 65 Pass, 0 Partial, 0 Unverified (100%).

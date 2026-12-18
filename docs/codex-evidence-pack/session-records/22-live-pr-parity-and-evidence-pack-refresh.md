# Session Record 22 — Live PR parity and evidence-pack refresh

**Date:** 18 December 2026  
**Workspace baseline:** `963a9dda5769d884ed26c2d8b1ee21f835803042` (#22), branch `main`  
**Implementation attribution:** OpenAI GPT-6 Luna; Medium and High reasoning-effort modes exclusively, per developer confirmation.

## Scope and method

The current task was to verify the supplied research observations, execute locally actionable verification, check deployed live-analysis parity against the CLI, and replace the evidence pack’s stale snapshots with a cohesive record. GitHub access, deployment, push, and hosted workflow triggers were not used.

Inspection of `.github/workflows/ci.yml` confirmed that the workflow installs pinned pnpm before configuring Node’s pnpm cache and includes workflow linting, install, lint, typecheck, unit tests, E2E, build, and Action bundle verification. No workflow source change was indicated by this inspection.

## Completed local verification

- `pnpm verify` — passed: lint and workflow invariants, typecheck across 11 projects, 291 tests, and Action bundle freshness.
- `pnpm build` — passed for the web app, CLI, Action, and archive Worker dry run.
- `pnpm test:e2e` — Chromium, 14/14 passed, clean exit. The first sandbox run could not terminate Playwright’s Vite child process; running with normal Windows process-control permissions exited 0. An HTML report was generated and retained outside the repository. No product code change was indicated by this environment-only difference.

## Deployed browser and CLI comparison

The deployed app at `https://changetrace-3ws.pages.dev/` was used for live analysis. Matching CLI reports were generated from the public repositories. The browser and CLI reports were normalized using `normalizeReportForComparison` (fixed `generatedAt`; omit correlation ID and diagnostic durations). Each normalized JSON value matched exactly.

| PR | Base SHA | Head SHA | Browser/CLI outcome | Normalized SHA-256 |
|---|---|---|---|---|
| `sindresorhus/slugify#78` | `7c318bd1aa4b4affab29761f15a9604323fe2a3b` | `9f31d620a761e3a6c5dcea2766c98d9044d1b9c1` | `COMPLETE`; 4 changed/parsed files, 6 symbols, 1 path, 1 candidate, no findings or parser errors | `92d31ee8c1431a47c99000b67c76bc1214f49f1197e745a34f35acee28cda7d1` |
| `egoist/tsup#1429` | `6705d39dd6d2233077150376abccac32fba89f20` | `4b8188575cceb2d1d08ef046366d28403d0ac904` | `PARTIAL`; 2 authoritative changed files, 4 symbols, 100 bounded paths, 1 candidate; snapshot differences and unresolved imports disclosed | `688c22157a7e83c042587b2c6b95ca1e10ab504ab1f5544b834026db6a770bf7` |
| `spring-projects/spring-petclinic#2759` | `1a87d2987d2cb7bd4247859db286b068cad1c40c` | `9b8232ad8a956361a106857410630ac19ed69e21` | `INSUFFICIENT`; 3 changed files, 2 symbols, no paths, 1 finding, 2 probable candidates, no parser errors | `9196768122f47412f63b573ffa0734f353b0b582630af5c8dde5ab92d64e6124` |

The Petclinic base SHA was recovered from the immutable identity in the live report. This corrects the missing provenance detail in the preceding record. UI inspection and code review confirmed sample reports are separately labelled and live errors do not substitute fixture output. The three outcomes agree with the current CLI results; no remaining defect was reproduced, so no product code change was needed.

## Evidence-pack work

Reconciled the current pack to the #22 baseline and latest verification; replaced duplicated status prose with a capability map; updated prompt provenance and milestone catalogue; and recorded current parity hashes. Reconstructed briefs are labelled and linked to code/history evidence. Historical verbatim prompts remain unmodified.

## Evidence limits

This record covers local validation and public read-only live analysis. It does not assert a hosted CI run, hosted Action run, new deployment, or human screen-reader review. The capability claims and evidence for the work completed here are summarized in the current README and validation ledger.

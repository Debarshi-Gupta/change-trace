# Session Record 17 — Remediation closeout, real-PR evidence and shipped-bundle parser fix

**Date:** 13 December 2026  
**Agent/model:** OpenCode, DeepSeek V4.1 Flash (participant-directed)  
**Runtime:** Node v24.23.0 (fnm), pnpm 10.34.9, Windows, `D:\change-trace`  
**Authorization:** participant-directed execution of `docs/remediation-plan.md`; no commit, push, deploy, publish, tag or release.

## Completed work

1. Routed UI surfaces: `/`, `/analyze`, `/sample`, `/sample/:scenarioId`, `/analysis/:reportId`, `/capabilities`, `/about` and unknown-route state.
2. Findings filters, graph plus synchronized keyboard list (5,000-node aggregation), unified/side-by-side diff with hunk navigation, evidence drawer, sample index and JSON/Markdown downloads.
3. Responsive layout, cancellation E2E, malicious-source E2E and Chromium axe checks.
4. Shared `CAPABILITY_MATRIX`; AsyncAPI disclosure (`ASYNCAPI_NOT_ANALYZED`); real `fake-indexeddb` cache tests.
5. Config fingerprint, report-comparison normalizer, ZIP truncation fuzz and 120k-nesting parser regression.
6. P0 D-12 found and fixed: CJS bundle `import.meta.url` define; regression guards in the CLI subprocess test and Action dist smoke test.
7. Real unseen public PR `sindresorhus/slugify#78` through the shipped CLI and Action.
8. Documentation and evidence-pack reconciliation, including ADR-0008 and a new working-tree provenance snapshot.

## Real-PR evidence

| Field | Value |
|---|---|
| Repository / PR | `sindresorhus/slugify` #78 |
| Base SHA | `7c318bd1aa4b4affab29761f15a9604323fe2a3b` |
| Head SHA | `9f31d620a761e3a6c5dcea2766c98d9044d1b9c1` |
| Completeness | `COMPLETE` |
| Changed / parsed files | 4 / 4 |
| Changed symbols | 6 |
| Graph nodes / edges | 438 / 434 |
| Impact paths / candidate tests | 1 / 1 |
| Parser errors / findings | 0 / 0 |
| CLI JSON SHA-256 | `D63D767DEC62AC18A4EA430240614B7579F6DC35CEBF24B654B65D063C36AE07` |
| Action JSON SHA-256 | `DAA6A5AA19F8C486D7B56550846F592BF6BF58371EF6A62AD4E31F6B9A3F2B0C` |
| CLI/Action Markdown SHA-256 | `9DA13FECE9772CF752C161D6F43AC65114EC1906D63E1981655EE8BE100AD32D` (byte-identical) |
| Canonical parity SHA-256 | `5be392a49d19d531adb402de9ce81386f7308b08d31c2e36b3025f1fb17f069b` |

## Validation

- `pnpm verify`: exit 0; 256 tests / 32 files, lint, 4-workflow invariants, typecheck (11 projects), Action dist fresh-build check (6 files).
- `pnpm test:e2e`: 14/14 Chromium, 39.4 s first run and 30.7 s final re-run.
- `pnpm build`: exit 0.
- Action `dist/index.js` SHA-256 `162A506596D6F0EDC0533F2CBB7A4E22495615C8299414D93A1A3477BF9394B6`.
- CLI `dist/changetrace.cjs` SHA-256 `4CF9F80673E83FD36811C014F6999F4642A97167601F8842483105BFAA11810A`.

## Status and limitations

- Strict CT: **62 Pass / 3 Partial / 0 Unverified (95.4%)**.
- Requirement-weighted estimate: **~87.8%** (weighted 87.75%), reported separately.
- Remaining CT: CT-048 manual screen-reader record; CT-058/065 hosted Actions run and artifact URL.
- Plan rows not credited: config fields disclosed rather than applied (6.2-6.4), actionlint local script (7.9), p50/p95 benchmark (9.5), coverage thresholds (9.6), large scale fixture (9.7).
- No deployment, publication, release, tag, commit or push was performed; all work remains uncommitted.

## Rework recorded

The first real-PR run produced a false `INSUFFICIENT` report because of D-12; that report and its hashes were discarded, not reported as evidence. The Action harness initially needed existing `GITHUB_OUTPUT`/`GITHUB_STEP_SUMMARY` files (harness setup only). The dist-smoke guard's esbuild shim-name assertion is secondary to the `import_meta.url` absence check. No acceptance gate, limit, confidence rule or schema constraint was loosened.

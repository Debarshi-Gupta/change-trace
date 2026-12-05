# LLD acceptance audit

Audit date: 2026-12-06. Primary specification: `CHANGETRACE_LLD.md`. A status of **Pass** means the local automated test covers the listed acceptance intent; **Partial** means only part of the acceptance condition is covered; **Unverified** means no direct acceptance-level evidence is available. This audit does not treat package builds or unrelated unit tests as acceptance coverage.

## CT-001–CT-065

| ID | Status | Evidence / remaining gap |
|---|---|---|
| CT-001 | Pass | `github-client` canonical GitHub URL test. |
| CT-002 | Pass | `github-client` PR URL extraction test. |
| CT-003 | Pass | Parameterized rejection of HTTP, GitLab, and SSH inputs. |
| CT-004 | Pass | Parameterized credential/query rejection; no log-redaction test. |
| CT-005 | Pass | `github-client` exact base/head SHA metadata test. |
| CT-006 | Unverified | Closed/merged PR fixture not tested. |
| CT-007 | Pass | Fork repository/SHA metadata fixture. |
| CT-008 | Unverified | Missing fork head and archive 404 scenario not tested. |
| CT-009 | Unverified | Pagination test covers a page boundary/cap, not a 205-file three-page response. |
| CT-010 | Partial | Client cap/truncation behavior tested at a smaller cap; full 3,000-file boundary not tested. |
| CT-011 | Unverified | No end-to-end paired immutable archive fixture through Node runtime. |
| CT-012 | Partial | Malformed/truncated archive rejection is tested, not a missing central-directory stream case specifically. |
| CT-013 | Pass | ZIP traversal entry rejected by archive parser. |
| CT-014 | Unverified | Symlink archive entry case not directly tested. |
| CT-015 | Partial | Compressed-size cap tested; expansion-ratio bomb not tested. |
| CT-016 | Unverified | 20,001-entry cap not tested. |
| CT-017 | Unverified | LFS pointer and gitlink handling not tested. |
| CT-018 | Partial | Modified-file classification tested; added/removed together not covered. |
| CT-019 | Unverified | Rename/move confidence cases not tested. |
| CT-020 | Unverified | Binary and unsupported-language inventory case not tested. |
| CT-021 | Pass | Java package/import/declaration/annotation/range parser fixture. |
| CT-022 | Pass | TypeScript and TSX imports/declarations/ranges parser fixtures. |
| CT-023 | Pass | Dynamic JS import recorded unresolved; malformed source diagnostic tested. |
| CT-024 | Pass | Unique local import edge includes evidence and source location. |
| CT-025 | Unverified | Java overload ambiguity acceptance case not covered. |
| CT-026 | Pass | Reverse traversal terminates on a cycle and applies default confidence filtering. |
| CT-027 | Pass | Two-hop TypeScript consumer chain with direct/transitive path evidence. |
| CT-028 | Unverified | Maven multi-module discovery not implemented/tested. |
| CT-029 | Unverified | Heuristic service-boundary discovery not implemented/tested. |
| CT-030 | Partial | YAML OpenAPI parsing tested; equivalent JSON/3.0/3.1 canonical model not covered. |
| CT-031 | Pass | Removed response property produces a confirmed High finding with base/head evidence. |
| CT-032 | Pass | Added required request property finding tested. |
| CT-033 | Unverified | Compatible optional response addition not tested. |
| CT-034 | Unverified | Enum removal/addition severity cases not tested. |
| CT-035 | Unverified | Security/auth tightening not implemented/tested. |
| CT-036 | Pass | External OpenAPI reference is reported unresolved without network resolution. |
| CT-037 | Unverified | Contract consumer mapping from generated client source not implemented/tested. |
| CT-038 | Unverified | Name-only consumer confidence case not tested. |
| CT-039 | Unverified | Java JUnit candidate association is not tested at this acceptance level. |
| CT-040 | Unverified | Vitest direct-import association is not tested at this acceptance level. |
| CT-041 | Unverified | Missing test evidence scope wording not tested in a fixture. |
| CT-042 | Unverified | Coverage SHA mismatch handling not implemented/tested. |
| CT-043 | Partial | Risk boundedness/determinism tested, not the combined breaking-API + consumer + no-test factor table. |
| CT-044 | Partial | Insufficient-evidence recommendation tested, not the specific unsupported 40%-changed-source scenario. |
| CT-045 | Pass | Same risk input produces deterministic score/order. |
| CT-046 | Pass | Versioned JSON serialization/report validation tested. |
| CT-047 | Partial | Markdown escaping tested; complete evidence/path/test/limitation snapshot not tested. |
| CT-048 | Partial | Sample graph has keyboard/list controls; live graph keyboard/path selection is not E2E tested. |
| CT-049 | Unverified | Missing-patch fallback is not covered by a UI test. |
| CT-050 | Partial | Live report lists edge evidence path/line/SHA; selectable evidence drawer behavior not tested. |
| CT-051 | Pass | Chromium test opens the labelled precomputed sample after setting browser offline. |
| CT-052 | Unverified | No real unknown public GitHub PR was analyzed. |
| CT-053 | Unverified | Private repository anonymous error scenario not tested. |
| CT-054 | Unverified | Browser cancellation/worker termination not tested. |
| CT-055 | Pass | Browser WASM and Node runtimes produce equal canonical reports for the parity fixture. |
| CT-056 | Unverified | Local Git CLI mode is not implemented. |
| CT-057 | Unverified | Action workflow permission/lint integration check not run. |
| CT-058 | Partial | Action input validation unit test covers missing manual PR number; no workflow dispatch test. |
| CT-059 | Unverified | Rate-limit and bounded transient retry simulation not tested. |
| CT-060 | Partial | Parser bounds and Markdown escaping are tested separately; malicious-source end-to-end rendering not tested. |
| CT-061 | Unverified | Migration path classification is not acceptance-tested. |
| CT-062 | Partial | CLI/UI disclose AsyncAPI unsupported; an `asyncapi.yaml` report fixture is not tested. |
| CT-063 | Unverified | IndexedDB cache is not implemented. |
| CT-064 | Partial | CLI and live UI disclose Python/AsyncAPI unsupported; dedicated capability matrix/version test absent. |
| CT-065 | Unverified | Action and CLI end-to-end parity/artifacts/step-summary fixture not run. |

**Acceptance status:** 20 Pass, 15 Partial, 30 Unverified. These are CT requirement statuses, not unit-test counts. The workspace currently has 50 passing unit tests and 3 passing browser E2E tests; the suite does not meet the LLD gate requiring at least 40 passing acceptance cases mapped to CT criteria.

## Requirement coverage summary

FR-001–005 are substantially implemented but have boundary and live integration gaps. FR-006–013 remain partial, especially deterministic manifest/service discovery. FR-008/009 have parser fixtures and browser/Node parity but do not establish full language semantics. FR-010–012 have bounded evidence-backed static graph behavior, not framework or runtime resolution. FR-014–016 are a deliberately narrow OpenAPI subset without source consumer mapping. FR-017–020 are partial. FR-021–023 are partial: the live report is data-driven but lacks a complete interactive graph, source diff viewer, and evidence drawer. FR-024 and FR-029 are implemented. FR-025 is implemented as a flow but unverified against an external PR. FR-026 is absent. FR-027 lacks local Git mode. FR-028 lacks end-to-end Action parity. FR-030–032 are partial. FR-033 and FR-034 are deferred by the LLD.

## Executed validation

| Command / check | Result |
|---|---|
| Node / pnpm | Node `v24.22.1`; pnpm `10.34.9`; no engine override. |
| `pnpm typecheck` | Pass. |
| `pnpm test` | Pass, 50 tests across packages. |
| `pnpm test:e2e` | Pass, 3 Chromium tests: offline sample, invalid host, browser/Node parser report parity. |
| `pnpm lint` | Pass, zero warnings. |
| `pnpm build` | Pass; Worker build used Wrangler `--dry-run`; Vite emits upstream `eval` warnings from `web-tree-sitter`. |
| CLI config validation smoke | Pass on a temporary version 1 YAML config. |
| CLI capabilities smoke | Pass. |
| Security fuzzing / benchmarks / real PR / Action execution | Not run. |

Nothing was deployed, published, staged, committed, pushed, or opened as a PR/release.

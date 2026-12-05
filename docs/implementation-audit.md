# LLD acceptance audit

Audit date: 2026-12-06. Primary specification: `CHANGETRACE_LLD.md`. A status of **Pass** means the local automated test covers the listed acceptance intent; **Partial** means only part of the acceptance condition is covered; **Unverified** means no direct acceptance-level evidence is available. This audit does not treat package builds or unrelated unit tests as acceptance coverage.

## CT-001–CT-065

| ID | LLD case (name / type / priority) | Linked FR | Status | Evidence / remaining gap |
|---|---|---|---|---|
| CT-001 | Canonical repo URL / unit / Critical | FR-001 | Pass | `github-client` canonical GitHub URL test. |
| CT-002 | PR URL extraction / unit / High | FR-001 | Pass | `github-client` PR URL extraction test. |
| CT-003 | Reject non-GitHub / security / Critical | FR-001 | Pass | Parameterized rejection of HTTP, GitLab, and SSH inputs. |
| CT-004 | Reject embedded credentials/query / security / High | FR-001 | Pass | Parameterized credential/query rejection; no log-redaction test. |
| CT-005 | Resolve immutable SHAs / integration / Critical | FR-002 | Pass | `github-client` exact base/head SHA metadata test. |
| CT-006 | Closed and merged PR status / integration / Medium | FR-002 | Unverified | Closed/merged PR fixture not tested. |
| CT-007 | Fork PR with available SHA / integration / High | FR-002 | Pass | Fork repository/SHA metadata fixture. |
| CT-008 | Missing fork head / failure / High | FR-002 | Unverified | Missing fork head and archive 404 scenario not tested. |
| CT-009 | Paginate PR file list / integration / Critical | FR-003 | Unverified | Pagination test covers a page boundary/cap, not a 205-file three-page response. |
| CT-010 | Max PR files reached / boundary / High | FR-003 | Partial | Client cap/truncation behavior tested at a smaller cap; full 3,000-file boundary not tested. |
| CT-011 | Fetch base and head archives / integration / Critical | FR-004 | Unverified | No end-to-end paired immutable archive fixture through Node runtime. |
| CT-012 | Archive truncated during stream / failure / High | FR-004 | Partial | Malformed/truncated archive rejection is tested, not a missing central-directory stream case specifically. |
| CT-013 | Archive traversal path / security / Critical | FR-004 | Pass | ZIP traversal entry rejected by archive parser. |
| CT-014 | Archive symlink rejection / security / Critical | FR-004 | Unverified | Symlink archive entry case not directly tested. |
| CT-015 | ZIP bomb ratio / security / Critical | FR-004 | Partial | Compressed-size cap tested; expansion-ratio bomb not tested. |
| CT-016 | Entry/file count cap / boundary / High | FR-004 | Unverified | 20,001-entry cap not tested. |
| CT-017 | LFS pointer and submodule / parser / Medium | FR-004 | Unverified | LFS pointer and gitlink handling not tested. |
| CT-018 | Added/removed/modified classify / unit / Critical | FR-005 | Partial | Modified-file classification tested; added/removed together not covered. |
| CT-019 | Rename and move confidence / unit / High | FR-005 | Unverified | Rename/move confidence cases not tested. |
| CT-020 | Binary and unsupported file / unit / Medium | FR-005 | Unverified | Binary and unsupported-language inventory case not tested. |
| CT-021 | Java AST declarations / parser / Critical | FR-006/008 | Pass | Java package/import/declaration/annotation/range parser fixture. |
| CT-022 | TypeScript/TSX AST / parser / Critical | FR-006/009 | Pass | TypeScript and TSX imports/declarations/ranges parser fixtures. |
| CT-023 | JavaScript dynamic import / parser / High | FR-009 | Pass | Dynamic JS import recorded unresolved; malformed source diagnostic tested. |
| CT-024 | Local import resolution / graph / Critical | FR-011 | Pass | Unique local import edge includes evidence and source location. |
| CT-025 | Ambiguous Java method overload / graph / High | FR-011 | Partial | New Java overload fixture confirms no fabricated `CALLS` edge; unresolved candidate-set evidence is not yet emitted. |
| CT-026 | Cycle-safe reverse BFS / graph / High | FR-010/012 | Pass | Reverse traversal terminates on a cycle and applies default confidence filtering. |
| CT-027 | Transitive service A→B→C / graph / Critical | FR-012 | Pass | Two-hop TypeScript consumer chain with direct/transitive path evidence. |
| CT-028 | Maven multi-module discovery / parser / High | FR-013 | Partial | Maven module declaration/line provenance is tested for one child; the two-module acceptance fixture is still missing. |
| CT-029 | Heuristic service boundary / parser / Medium | FR-013 | Pass | Directory boundary fixture emits a labelled `PROBABLE` service grouping and explains the heuristic limitation. |
| CT-030 | OpenAPI 3.0/3.1 parse / contract / Critical | FR-014 | Partial | YAML OpenAPI parsing tested; equivalent JSON/3.0/3.1 canonical model not covered. |
| CT-031 | Removed response property / contract / Critical | FR-015 | Pass | Removed response property produces a confirmed High finding with base/head evidence. |
| CT-032 | Added required request property / contract / Critical | FR-015 | Pass | Added required request property finding tested. |
| CT-033 | Optional response property addition / contract / Medium | FR-015 | Pass | `packages/analysis-core/src/index.test.ts` — “classifies optional response additions as compatible and enum additions as possible”; covered by `pnpm test`, Node 24.22.1 / pnpm 10.34.9, exit 0. |
| CT-034 | Enum removal and addition / contract / High | FR-015 | Pass | `packages/analysis-core/src/index.test.ts` — “classifies a removed response enum value as a confirmed breaking change” asserts High/CONFIRMED; “classifies optional response additions as compatible and enum additions as possible” asserts Medium/POSSIBLE. |
| CT-035 | Auth requirement tightened / contract / High | FR-015 | Pass | `packages/analysis-core/src/index.test.ts` — “detects an operation-level authentication requirement added to an open operation”; covered by `pnpm test`, Node 24.22.1 / pnpm 10.34.9, exit 0. |
| CT-036 | External `$ref` unsupported / failure / Medium | FR-014 | Pass | External OpenAPI reference is reported unresolved without network resolution. |
| CT-037 | Consumer source mapping / integration / Critical | FR-016 | Unverified | Contract consumer mapping from generated client source not implemented/tested. |
| CT-038 | Name-only consumer heuristic / graph / High | FR-016 | Unverified | Name-only consumer confidence case not tested. |
| CT-039 | Java JUnit candidate test / test-discovery / High | FR-017 | Pass | `packages/analysis-core/src/index.test.ts` — “maps a JUnit-style test to changed Java source through its exact import”; `pnpm test`, Node 24.22.1 / pnpm 10.34.9, exit 0. |
| CT-040 | Vitest candidate test / test-discovery / High | FR-017 | Pass | `packages/analysis-core/src/index.test.ts` — “maps a Vitest-style test import to changed TypeScript source”; `pnpm test`, Node 24.22.1 / pnpm 10.34.9, exit 0. |
| CT-041 | Missing test evidence / integration / Critical | FR-017/018 | Pass | `packages/analysis-core/src/index.test.ts` — “limits missing-test evidence to the indexed snapshot”; asserts exact scoped wording and no false candidate; `pnpm test`, Node 24.22.1 / pnpm 10.34.9, exit 0. |
| CT-042 | Coverage SHA mismatch / test-discovery / High | FR-017 | Unverified | Coverage SHA mismatch handling not implemented/tested. |
| CT-043 | Breaking API risk score / risk / Critical | FR-019 | Partial | Risk boundedness/determinism tested, not the combined breaking-API + consumer + no-test factor table. |
| CT-044 | Unknown coverage recommendation / risk / Critical | FR-019 | Partial | Insufficient-evidence recommendation tested, not the specific unsupported 40%-changed-source scenario. |
| CT-045 | Same input deterministic score / property / High | FR-019 | Pass | Same risk input produces deterministic score/order. |
| CT-046 | JSON report schema / report / Critical | FR-020/029 | Pass | Versioned JSON serialization/report validation tested. |
| CT-047 | Markdown report includes evidence / report / High | FR-020/029 | Partial | Markdown escaping tested; complete evidence/path/test/limitation snapshot not tested. |
| CT-048 | Graph keyboard alternative / UI / High | FR-021 | Partial | Sample graph has keyboard/list controls; live graph keyboard/path selection is not E2E tested. |
| CT-049 | Diff when patch absent / UI / Medium | FR-022 | Unverified | Missing-patch fallback is not covered by a UI test. |
| CT-050 | Evidence drawer exact source / UI / High | FR-023 | Partial | Live report lists edge evidence path/line/SHA; selectable evidence drawer behavior not tested. |
| CT-051 | Offline fixture demo / E2E / Critical | FR-024 | Pass | Chromium test opens the labelled precomputed sample after setting browser offline. |
| CT-052 | Real unknown public repo + PR / E2E / Critical | FR-025 | Unverified | No real unknown public GitHub PR was analyzed. |
| CT-053 | Private repo anonymous / integration / High | FR-025 | Unverified | Private repository anonymous error scenario not tested. |
| CT-054 | Cancel analysis / E2E / High | FR-025/031 | Unverified | Browser cancellation/worker termination not tested. |
| CT-055 | CLI/web semantic consistency / integration / Critical | FR-027 | Pass | Browser WASM and Node runtimes produce equal canonical reports for the parity fixture. |
| CT-056 | CLI local base/head / CLI / High | FR-027 | Partial | `packages/runtime-node/src/local-git.test.ts` covers same-SHA immutable report generation; manual Node 24 CLI smoke on `HEAD^` → `HEAD` wrote JSON/Markdown with exact SHAs, 7 changed files, exit 0. Add an automated changed-commit fixture and overwrite/limit/error assertions. |
| CT-057 | GitHub Action read-only permissions / security / Critical | FR-028 | Unverified | Action workflow permission/lint integration check not run. |
| CT-058 | Action/manual dispatch missing inputs / failure / High | FR-028 | Partial | Action input validation unit test covers missing manual PR number; no workflow dispatch test. |
| CT-059 | Rate limit and transient retry / integration / High | FR-032 | Unverified | Rate-limit and bounded transient retry simulation not tested. |
| CT-060 | Malicious source / security / Critical | FR-004/019/032 | Partial | Parser bounds and Markdown escaping are tested separately; malicious-source end-to-end rendering not tested. |
| CT-061 | Migration file detection / integration / High | FR-005 | Unverified | Migration path classification is not acceptance-tested. |
| CT-062 | AsyncAPI unsupported disclosure / capability / High | FR-030 | Partial | CLI/UI disclose AsyncAPI unsupported; an `asyncapi.yaml` report fixture is not tested. |
| CT-063 | IndexedDB cache key and clear / integration / High | FR-026 | Partial | `apps/web/src/analysis-cache.test.ts` checks repository/revision/PR key isolation and unavailable-storage fallback; `apps/web/e2e/home.spec.ts` exercises clear-cache in Chromium. Add IndexedDB tests for engine/schema/config isolation, TTL, quota, corrupt entries and confirming no source blobs are stored. |
| CT-064 | Capability disclosure / UI / High | FR-030 | Partial | CLI and live UI disclose Python/AsyncAPI unsupported; dedicated capability matrix/version test absent. |
| CT-065 | Action/CLI/web report parity / integration / Critical | FR-027/028 | Unverified | Action and CLI end-to-end parity/artifacts/step-summary fixture not run. |

**Acceptance status:** 27 Pass, 18 Partial, 20 Unverified (65 cases total). Strict acceptance verification is 27/65 (41.5%); partial cases are not counted as verified. These are CT requirement statuses, not unit-test counts. This update carries forward prior statuses and directly re-verifies CT-039–041; it does not establish broad P0/P1 completion.

## Coarse effort-weighted progress estimate

This is a judgment-based estimate from source and test inspection, not a measured metric. Phase weights sum to 100; completion percentages reflect implemented and evidenced portions of the phase. Estimated completion is **53%**, with approximately **±10 percentage points** uncertainty. This estimate is separate from the 41.5% CT strict-pass rate and must not be read as release readiness.

| Capability phase | Weight | Estimated phase completion | Weighted contribution |
|---|---:|---:|---:|
| A. Ingestion and inventory | 20% | 55% | 11.0% |
| B. Parsing and evidence graph | 20% | 60% | 12.0% |
| C. Risk and report semantics | 12% | 50% | 6.0% |
| D. Frontend review workflow | 15% | 45% | 6.75% |
| E. Contracts and source consumers | 10% | 35% | 3.5% |
| F. Test impact and coverage | 8% | 65% | 5.2% |
| G. Runtime surfaces, cache and diagnostics | 12% | 60% | 7.2% |
| H. Deployment preparation | 3% | 45% | 1.35% |
| **Total** | **100%** | — | **53.0%** |

## Requirement coverage summary

FR-001–005 are substantially implemented but have boundary and live integration gaps. FR-006–012 remain partial. FR-013 has Maven module declarations and heuristic directory grouping, but configuration precedence and Compose discovery remain incomplete. FR-008/009 have parser fixtures and browser/Node parity but do not establish full language semantics. FR-010–012 have bounded evidence-backed static graph behavior, not framework or runtime resolution. FR-014–016 are a deliberately narrow OpenAPI subset without source consumer mapping; direct cases cover optional response additions, response requiredness, enum additions/removals and operation-level tightened security, while broader compatibility rules and source-backed consumers remain incomplete. FR-017–018 now include tested direct-import JUnit/Vitest associations, explicit import provenance, test graph edges, and scoped missing-test wording; coverage SHA validation remains absent. FR-019–020 are partial. FR-021–023 are partial: the live report is data-driven but lacks a complete interactive graph, source diff viewer, and evidence drawer. FR-024 and FR-029 are implemented. FR-025 is implemented as a flow but unverified against an external PR. FR-026 now has a bounded report-only browser IndexedDB cache; lifecycle and failure-path acceptance coverage remains partial. FR-027 now supports immutable local Git comparisons plus public PR mode; broader CLI parity remains incomplete. FR-028 lacks end-to-end Action parity. FR-030–032 are partial. FR-033 (P2 private access) and FR-034 (P3 runtime evidence) are deferred by the LLD.

## Executed validation

| Command / check | Result |
|---|---|
| Runtime versions | Node `v24.22.1` (selected bundled runtime); pnpm `10.34.9`; system-default Node `v26.14.0` was not used. |
| `pnpm install --frozen-lockfile` | Initial sandbox attempt failed `EPERM` creating pnpm workspace-state symlink; elevated rerun passed, lockfile unchanged. |
| `pnpm lint` | Pass, exit 0 after the source changes. |
| `pnpm typecheck` | Pass, exit 0 after the source changes. |
| `pnpm test` | Pass, exit 0, 69 tests across packages; `packages/analysis-core/src/index.test.ts` has 25 passing tests. |
| Focused analysis-core test | Pass, `pnpm --filter @changetrace/analysis-core test`, 25 tests. |
| `pnpm test:e2e` | Sandbox invocation stalled after Vite startup. Elevated `pnpm --filter @changetrace/web exec playwright test --reporter=line --timeout=15000` passed all 3 Chromium tests in 22.3 seconds. |
| `pnpm build` | Pass, exit 0; Worker build used Wrangler `--dry-run`; Vite emits two upstream `eval` warnings from `web-tree-sitter`. Tracked Action bundle was regenerated. |
| CLI config/capabilities/local changed-commit smoke | Not run in this task. |
| Live GitHub PR / Action end-to-end / security fuzzing / benchmark measurements | Not run. |

Nothing was deployed, published, staged, committed, pushed, or opened as a PR/release.

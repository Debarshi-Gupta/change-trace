# LLD acceptance audit

Audit date: 2026-12-06. Primary specification: [`changetrace-lld.md`](changetrace-lld.md). A status of **Pass** means the local automated test covers the listed acceptance intent; **Partial** means only part of the acceptance condition is covered; **Unverified** means no direct acceptance-level evidence is available. This audit does not treat package builds or unrelated unit tests as acceptance coverage.

## CT-001–CT-065

| ID | LLD case (name / type / priority) | Linked FR | Status | Evidence / remaining gap |
|---|---|---|---|---|
| CT-001 | Canonical repo URL / unit / Critical | FR-001 | Pass | `github-client` canonical GitHub URL test. |
| CT-002 | PR URL extraction / unit / High | FR-001 | Pass | `github-client` PR URL extraction test. |
| CT-003 | Reject non-GitHub / security / Critical | FR-001 | Pass | Parameterized rejection of HTTP, GitLab, and SSH inputs. |
| CT-004 | Reject embedded credentials/query / security / High | FR-001 | Pass | Parameterized credential/query rejection; no log-redaction test. |
| CT-005 | Resolve immutable SHAs / integration / Critical | FR-002 | Pass | `github-client` exact base/head SHA metadata test. |
| CT-006 | Closed and merged PR status / integration / Medium | FR-002 | Pass | `packages/github-client/src/index.test.ts` — “retains closed and merged PR state and rejects an unavailable fork head explicitly” verifies closed + merged metadata. |
| CT-007 | Fork PR with available SHA / integration / High | FR-002 | Pass | Fork repository/SHA metadata fixture. |
| CT-008 | Missing fork head / failure / High | FR-002 | Pass | The same GitHub-client test verifies absent immutable head SHA/repository returns `HEAD_COMMIT_UNAVAILABLE`; no alternate SHA is substituted. |
| CT-009 | Paginate PR file list / integration / Critical | FR-003 | Pass | `packages/github-client/src/index.test.ts` — “follows a three-page changed-file response without dropping entries” checks all 205 entries and page 3. |
| CT-010 | Max PR files reached / boundary / High | FR-003 | Partial | Client cap/truncation behavior tested at a smaller cap; full 3,000-file boundary not tested. |
| CT-011 | Fetch base and head archives / integration / Critical | FR-004 | Unverified | No end-to-end paired immutable archive fixture through Node runtime. |
| CT-012 | Archive truncated during stream / failure / High | FR-004 | Partial | Malformed/truncated archive rejection is tested, not a missing central-directory stream case specifically. |
| CT-013 | Archive traversal path / security / Critical | FR-004 | Pass | ZIP traversal entry rejected by archive parser. |
| CT-014 | Archive symlink rejection / security / Critical | FR-004 | Pass | `packages/runtime-browser/src/index.test.ts` — “rejects ZIP symlinks, expansion-ratio bombs and entry-count overflow” mutates ZIP Unix mode to a symlink and asserts rejection. |
| CT-015 | ZIP bomb ratio / security / Critical | FR-004 | Pass | The same archive test uses a highly compressible source fixture and a low injected limit to assert expansion-ratio rejection. |
| CT-016 | Entry/file count cap / boundary / High | FR-004 | Pass | The same archive test verifies entry-count enforcement with a small injected test cap rather than allocating 20,001 entries. |
| CT-017 | LFS pointer and submodule / parser / Medium | FR-004 | Partial | `packages/runtime-browser/src/index.test.ts` verifies an LFS pointer is disclosed and excluded from parsed source; submodule gitlink handling remains unverified for ZIP snapshots. |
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
| CT-030 | OpenAPI 3.0/3.1 parse / contract / Critical | FR-014 | Pass | Analysis-core tests cover YAML 3.0 and 3.1 plus JSON 3.0.3 and 3.1.0 in the canonical comparison. |
| CT-031 | Removed response property / contract / Critical | FR-015 | Pass | Removed response property produces a confirmed High finding with base/head evidence. |
| CT-032 | Added required request property / contract / Critical | FR-015 | Pass | Added required request property finding tested. |
| CT-033 | Optional response property addition / contract / Medium | FR-015 | Pass | `packages/analysis-core/src/index.test.ts` — “classifies optional response additions as compatible and enum additions as possible”; covered by `pnpm test`, Node 24.22.1 / pnpm 10.34.9, exit 0. |
| CT-034 | Enum removal and addition / contract / High | FR-015 | Pass | `packages/analysis-core/src/index.test.ts` — “classifies a removed response enum value as a confirmed breaking change” asserts High/CONFIRMED; “classifies optional response additions as compatible and enum additions as possible” asserts Medium/POSSIBLE. |
| CT-035 | Auth requirement tightened / contract / High | FR-015 | Pass | `packages/analysis-core/src/index.test.ts` — “detects an operation-level authentication requirement added to an open operation”; covered by `pnpm test`, Node 24.22.1 / pnpm 10.34.9, exit 0. |
| CT-036 | External `$ref` unsupported / failure / Medium | FR-014 | Pass | External OpenAPI reference is reported unresolved without network resolution. |
| CT-037 | Consumer source mapping / integration / Critical | FR-016 | Pass | “maps a breaking OpenAPI operation to an exact source call with AST evidence” requires an imported generated-client `operationId`, links the caller to an API operation node, and checks AST import/call line evidence and impact path. |
| CT-038 | Name-only consumer heuristic / graph / High | FR-016 | Pass | “keeps source/spec name-only contract candidates at Possible confidence” checks a `POSSIBLE` graph edge and explicit no-usage-evidence limitation. |
| CT-039 | Java JUnit candidate test / test-discovery / High | FR-017 | Pass | `packages/analysis-core/src/index.test.ts` — “maps a JUnit-style test to changed Java source through its exact import”; `pnpm test`, Node 24.22.1 / pnpm 10.34.9, exit 0. |
| CT-040 | Vitest candidate test / test-discovery / High | FR-017 | Pass | `packages/analysis-core/src/index.test.ts` — “maps a Vitest-style test import to changed TypeScript source”; `pnpm test`, Node 24.22.1 / pnpm 10.34.9, exit 0. |
| CT-041 | Missing test evidence / integration / Critical | FR-017/018 | Pass | `packages/analysis-core/src/index.test.ts` — “limits missing-test evidence to the indexed snapshot”; asserts exact scoped wording and no false candidate; `pnpm test`, Node 24.22.1 / pnpm 10.34.9, exit 0. |
| CT-042 | Coverage SHA mismatch / test-discovery / High | FR-017 | Unverified | Bounded LCOV/JaCoCo ingestion now records CURRENT/STALE/UNKNOWN revision state and excludes stale/unknown hits from risk; direct acceptance evidence has not been run. |
| CT-043 | Breaking API risk score / risk / Critical | FR-019 | Pass | The exact consumer scenario verifies a High contract + confirmed consumer + scoped no-test gap yields `BLOCKED_PENDING_VERIFICATION`; the risk unit test asserts capped factor contributions and deterministic caveat. |
| CT-044 | Unknown coverage recommendation / risk / Critical | FR-019 | Pass | “forces insufficient evidence when forty percent of changed files are unsupported despite a resolved path” uses 2/5 unsupported changes and asserts `INSUFFICIENT_EVIDENCE`. |
| CT-045 | Same input deterministic score / property / High | FR-019 | Pass | Same risk input produces deterministic score/order. |
| CT-046 | JSON report schema / report / Critical | FR-020/029 | Pass | Versioned JSON serialization/report validation tested. |
| CT-047 | Markdown report includes evidence / report / High | FR-020/029 | Pass | `packages/reporting/src/index.test.ts` — “includes contracts, path, tests, gaps, risk and evidence metadata without source excerpts” asserts report sections and source-free evidence metadata. |
| CT-048 | Graph keyboard alternative / UI / High | FR-021 | Partial | Live dependency edges are keyboard-operable buttons and impact paths list their edge IDs; graph/path acceptance remains unverified. |
| CT-049 | Diff when patch absent / UI / Medium | FR-022 | Unverified | Live changes now show bounded PR patch hunks when supplied and a file-level metadata fallback when absent; direct UI acceptance evidence remains open. |
| CT-050 | Evidence drawer exact source / UI / High | FR-023 | Partial | Selecting a live dependency edge opens an evidence panel with path, range, SHA, detector, confidence and limitations; no UI acceptance check was run. |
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

**Acceptance status:** 39 Pass, 14 Partial, 12 Unverified (65 cases total). Strict acceptance verification is 39/65 (60.0%); partial cases are not counted as verified. These are CT requirement statuses, not unit-test counts. Prior statuses are carried forward except cases explicitly reverified in this continuation; substantial P0/P1 scope remains incomplete.

## Coarse effort-weighted progress estimate

This is a judgment-based estimate from source and test inspection, not a measured metric. Phase weights sum to 100; completion percentages reflect implemented and evidenced portions of the phase. Estimated completion is **59.7% (about 60%)**, with approximately **±10 percentage points** uncertainty. This estimate is separate from the 60.0% CT strict-pass rate and must not be read as release readiness.

| Capability phase | Weight | Estimated phase completion | Weighted contribution |
|---|---:|---:|---:|
| A. Ingestion and inventory | 20% | 58% | 11.6% |
| B. Parsing and evidence graph | 20% | 66% | 13.2% |
| C. Risk and report semantics | 12% | 70% | 8.4% |
| D. Frontend review workflow | 15% | 45% | 6.75% |
| E. Contracts and source consumers | 10% | 60% | 6.0% |
| F. Test impact and coverage | 8% | 65% | 5.2% |
| G. Runtime surfaces, cache and diagnostics | 12% | 60% | 7.2% |
| H. Deployment preparation | 3% | 45% | 1.35% |
| **Total** | **100%** | — | **59.7%** |

## Requirement coverage summary

FR-001–005 are substantially implemented but have boundary and live integration gaps. FR-006–012 remain partial; reverse impact now follows head edges, preserves baseline evidence, and discloses traversal truncation, but overload candidate evidence, broad resolver cases, and graph-bound coverage remain. FR-013 has Maven module declarations and heuristic directory grouping, but configuration precedence and Compose discovery remain incomplete. FR-008/009 have parser fixtures and browser/Node parity but do not establish full language semantics. FR-014–016 now map exact imported OpenAPI `operationId` calls with AST evidence and graph paths; name/path-only matches are `POSSIBLE`. Response status removal, request type/enum/nullability narrowing, response nullability/format changes, and JSON/YAML 3.0/3.1 fixtures are covered. Provider/consumer config precedence, parameter comparisons, broader format/range rules, and spec discovery remain incomplete. FR-017–018 include direct-import JUnit/Vitest associations and scoped missing-test wording; coverage SHA validation remains absent. FR-019 integrates contract consumers, impact paths, test gaps, unsupported changes and traversal results into deterministic risk; verified coverage adjustment and complete rule evaluation remain. FR-020/029 Markdown now includes contracts, paths, tests, gaps, risk and evidence metadata without source excerpts; broader golden/schema round-trip coverage remains. FR-021–023 remain partial: live graph controls, source diff rendering and evidence drawer behavior are incomplete. FR-024 is implemented. FR-025 remains unverified against an external PR. FR-026 has a bounded report-only browser IndexedDB cache; lifecycle and failure-path coverage remains partial. FR-027 supports immutable local Git and public PR modes; broader CLI parity remains incomplete. FR-028 lacks end-to-end Action parity. FR-030–032 are partial. FR-033 (P2 private access) and FR-034 (P3 runtime evidence) are deferred by the LLD.

## Session 08 implementation delta

The current uncommitted implementation adds bounded LCOV/JaCoCo ingestion, explicit CURRENT/STALE/UNKNOWN revision records, matched changed-line evidence and a capped risk deduction only for explicit head-SHA matches. Coverage report files are retained from `coverage/` paths under the existing archive bounds. Unresolved imports, inheritance references and calls now appear as UNKNOWN graph edges with source-location evidence rather than disappearing. The live UI provides selectable edge evidence and discloses metadata-only handling when GitHub omits a patch. The Action bundle was rebuilt from the shared engine. These additions have not received direct acceptance tests, typechecking, E2E testing or external Action parity validation in this session; existing CT statuses are therefore not upgraded.

## Executed validation

| Command / check | Result |
|---|---|
| Runtime versions | Node `v24.22.1` (selected bundled runtime); pnpm `10.34.9`; system-default Node `v26.14.0` was not used. |
| `pnpm install --frozen-lockfile` | Initial sandbox attempt failed `EPERM` creating pnpm workspace-state symlink; elevated rerun passed, lockfile unchanged. |
| `pnpm lint` | Pass, exit 0 after the source changes. |
| `pnpm typecheck` | Pass, exit 0 after the source changes. |
| `pnpm test` | Pass, exit 0, 83 tests across workspace packages; analysis-core 32, runtime-browser 6, GitHub client 14, reporting 4. |
| Focused package suites | Pass: analysis-core 32; runtime-browser 6; GitHub client 14; reporting 4. |
| `pnpm test:e2e` | Sandbox invocation stalled after Vite startup. Elevated `pnpm --filter @changetrace/web exec playwright test --reporter=line --timeout=15000` passed all 3 Chromium tests in 27.6 seconds. |
| `pnpm build` | Pass, exit 0; Worker build used Wrangler `--dry-run`; Vite emits two upstream `eval` warnings from `web-tree-sitter`. Tracked Action bundle was regenerated. |
| CLI config/capabilities/local changed-commit smoke | Not run in this task. |
| Live GitHub PR / Action end-to-end / security fuzzing / benchmark measurements | Not run. |

Nothing was deployed, published, staged, committed, pushed, or opened as a PR/release.

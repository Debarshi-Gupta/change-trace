# Implementation status

This map tracks the current ChangeTrace implementation against the LLD. “Implemented” means present in this repository; validation is listed separately. It does not imply full LLD acceptance.

| Scope | Current implementation | Validation | Status |
|---|---|---|---|
| Repository and PR input normalization | `packages/github-client` accepts canonical public `github.com` repository URLs and positive PR numbers; rejects ambiguous or unsafe inputs | Unit tests cover URL edge cases, conflicts, and PR number handling | Implemented |
| Public PR metadata and changed files | `packages/github-client` fetches PR metadata and paginated file metadata, preserving exact base/head SHAs and reporting truncation | Unit tests cover pagination caps and immutable SHA metadata | Implemented |
| Exact source snapshots | `packages/runtime-node` and `packages/runtime-browser` fetch/extract base and head archives independently; archives are bounded, redirects allowlisted, paths and entry types checked, text hashed | Unit tests cover archive extraction, traversal, corruption, and caps | Implemented; real network PRs not exercised |
| Shared analysis/report schema | `packages/analysis-core`, `packages/contracts`, `packages/reporting` provide deterministic graph traversal, risk findings, bounded OpenAPI comparison, versioned validated reports, Markdown and JSON output | Unit tests cover traversal, risk determinism, OpenAPI cases, report validation and rendering | Partial: no Java/TypeScript AST adapters; source changes remain UNKNOWN and graph evidence is empty |
| Browser UI and live PR flow | `apps/web` provides a static UI, clearly marked offline synthetic sample, and a separate live public PR flow when `VITE_ARCHIVE_PROXY_URL` is configured | Component tests and production build | Partial: live browser flow is not exercised against a real PR; no source syntax graph or interactive diff viewer |
| Archive proxy | `apps/archive-worker` is a narrow GET/OPTIONS proxy with exact-origin CORS, fixed GitHub archive URL construction, bounded redirects, and streaming byte limits | Worker unit tests and dry-run bundle build | Implemented; not deployed |
| CLI | `packages/cli` supports public PR analysis, capabilities, JSON/Markdown reports, limits, and fail-on thresholds | Typecheck/build passed; dedicated CLI behavior tests not added | Partial: local-directory mode, config validation, cache, and some requested flags are not implemented |
| GitHub Action | `action` supports pull-request and manual-dispatch inputs, writes report artifacts and job summary, and never runs analyzed code | Typecheck/build passed; action integration tests not added | Partial |
| E2E and acceptance traceability | Two Playwright smoke cases cover sample separation and invalid-host handling; LLD CT-001–CT-065 traceability remains outstanding | Playwright runner stalled before the Vite server opened its port; not validated | Partial |

No deployment, publishing, real external PR analysis, or full LLD acceptance is claimed. See the root `AGENTS.md` for the safety boundary that forbids executing or building analyzed repositories.

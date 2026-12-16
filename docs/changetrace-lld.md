# ChangeTrace — Low-Level Design

**Document version:** 1.0 (design baseline)  
**Research and design date:** 5 December 2026  
**Status:** Implementation specification; no application implementation has been started  
**Companion:** [`changetrace-free-deployment-plan.md`](changetrace-free-deployment-plan.md)

> **Decision summary.** Build a static-first hybrid product: a React application on Cloudflare Pages; a small Cloudflare Worker used only as a constrained public GitHub archive-streaming proxy; and one deterministic TypeScript analysis engine shared by the browser Web Worker, Node.js CLI, and GitHub Action. The browser downloads the actual base and head snapshots by immutable commit SHA and analyzes them locally. There is no hosted source-analysis server, database, queue, or paid inference dependency in the contest release. The web UI also includes clearly labelled deterministic fixtures for a dependable offline first-run demo. Large or unsupported repositories are directed to the CLI or a GitHub Action installed in the repository.

---

## 1. Overview

### 1.1 Purpose and audience

This document defines ChangeTrace at product, module, interface, data, workflow, security, test, and delivery levels. It is the primary implementation contract for a solo engineer and Codex. Architecture or scope changes made during implementation must be recorded as ADRs and must preserve the capability boundaries in this specification.

Intended readers: product owner, frontend/backend engineers, static-analysis engineers, CI maintainers, security reviewers, QA, and Codex operating in the project repository.

### 1.2 Product description

ChangeTrace is a PR-centered change-impact and release-confidence workbench for multi-service repositories. A user supplies a GitHub repository and pull request. ChangeTrace resolves the actual PR base/head commits, obtains source snapshots and diff metadata, parses supported code and contracts, builds an evidence-bearing dependency graph, traces likely downstream impact, maps candidate tests, and produces an explainable risk and verification report.

**Central chain:** proposed code change → affected files/symbols/components → downstream consumers/contracts → relevant verification evidence → release-readiness recommendation.

The core algorithm is deterministic and does not require an LLM, account, database, or paid API.

### 1.3 Problem statement and differentiator

A diff identifies changed lines; it does not by itself explain who may depend on them, which API or event contracts may be affected, what tests provide evidence, or where analysis is incomplete. General code search, dependency graphs, and architecture diagrams answer adjacent questions. ChangeTrace differentiates itself by connecting a particular proposed change to evidence-backed impact paths, contract compatibility findings, candidate tests, and a review checklist.

### 1.4 Goals

1. Analyze real, public GitHub PRs that satisfy published support limits; never substitute fixture output for a live request.
2. Provide Java and TypeScript/JavaScript syntax-aware analysis with explicit limitations.
3. Show graph relationships and findings with source provenance and confidence.
4. Detect a useful first set of OpenAPI breaking changes and associate them with likely consumers.
5. identify candidate tests and verification gaps without claiming to execute them.
6. Generate deterministic JSON and Markdown reports.
7. Reuse one analysis core across browser, CLI, and GitHub Action.
8. Provide a fast, offline, reproducible sample experience for judges.
9. Run without paid hosting, LLM keys, or a persistent database.

### 1.5 Deliberate non-goals

ChangeTrace is not a full compiler, complete runtime call-graph generator, security scanner, replacement for CI, test runner, release approval authority, service catalog, general code search product, or automatic code fixer. It does not execute repository source, builds, package scripts, tests, migrations, containers, or workflows. It does not promise support for every language/framework or private GitHub repositories in the first release. A fixture is not live analysis and must always be labelled as such.

### 1.6 Target users and use cases

| User | Main need | Primary use case |
|---|---|---|
| PR reviewer | Understand blast radius quickly | Enter repository + PR; inspect changed and affected symbols/services |
| Backend engineer | Know which consumers/contracts to revisit | Follow dependency paths and inspect OpenAPI changes |
| Tech lead | Form a defensible verification plan | Review evidence, confidence, tests, blind spots, recommendation |
| Platform engineer | Understand service boundaries | Inspect module/service relationships and high fan-out changes |
| CI maintainer | Repeat analysis consistently | Run the CLI or GitHub Action on a PR |

### 1.7 Assumptions and status labels

Every important statement in this design uses one of these labels where needed:

- **Verified:** supported by current official documentation reviewed on 5 Dec 2026.
- **Inferred:** a technical conclusion from verified capabilities, not a guarantee.
- **Proposed:** design choice or initial operational threshold; validate with tests and representative repositories.
- **Unverified:** not established by public contest material or provider documentation.
- **Implementation validation required:** test in the actual app/repository before calling it supported.

The supplied five judging weights (30/25/20/15/10) are **participant-supplied working criteria**, not independently verified official scoring rules. The preceding contest research describes the public GeeksforGeeks event as invite-only, aimed at working professionals, a month-long build, and a real build through deployment; it also records unresolved submission/evidence-pack details. Verify the actual invite/portal before submission. No additional official contest requirement is invented here.

### 1.8 Glossary

| Term | Meaning |
|---|---|
| Base | Target branch commit at the PR's resolved base SHA |
| Head | Proposed PR commit at the PR's resolved head SHA |
| Snapshot | Source tree for one immutable commit SHA |
| Changed node | File/symbol represented by an actual base-to-head change |
| Dependency edge | A directed, provenance-bearing relationship between graph nodes |
| Consumer | Component that depends on a provider, API, event, or symbol |
| Reverse impact | Traversal from a changed dependency to nodes that depend on it |
| Evidence | Source range, manifest declaration, contract, or test mapping supporting a claim |
| Confidence | How directly evidence supports a relationship or conclusion |
| Finding | Actionable risk or verification item in the report |
| Fixture | Curated test/demo PR and its deterministic output, not a live repository scan |

---

## 2. Product scope and prioritization

Priorities are based on end-to-end value, implementation cost, distinctiveness, data availability, security, and contest demonstration value—not on the number of features. P0/P1 are the contest-release scope; a coherent vertical slice takes precedence over superficial breadth.

| Feature | Priority | Rationale / release boundary |
|---|---:|---|
| Repository URL + PR number input; GitHub URL normalization | P0 | Main product entry point |
| Actual PR metadata and base/head SHA resolution | P0 | Proves live workflow is real |
| Actual base and head source snapshot retrieval | P0 | Required for source analysis, not a selected fixture |
| GitHub diff/file metadata processing | P0 | Changed-file baseline and change classification |
| Browser Web Worker analysis | P0 | Free hosted path for bounded repositories |
| Java parsing | P0 | Primary language, syntax-level AST extraction |
| TypeScript/JavaScript parsing | P0 | Primary frontend/backend ecosystem language |
| File/module import dependency graph | P0 | Reliable initial graph foundation |
| Limited symbol extraction and reference resolution | P0 | Adds meaningful symbol insight; unresolved cases stay unknown |
| Reverse dependency traversal with evidence paths | P0 | Central differentiator |
| Service/module discovery via manifests/conventions | P0 | Enables service-level results |
| OpenAPI 3.0/3.1 document discovery + core compatibility rules | P1 | High-value contract story; limit to local refs and declared specs |
| Test discovery and conservative associations | P1 | Candidate tests and explicit verification gaps |
| Explainable findings/risk recommendation | P0 | Makes output actionable |
| Interactive graph, diff, evidence and findings UI | P0 | Core user experience |
| JSON + Markdown report/download | P0 | Reproducible output across environments |
| CLI over public PR and local Git working tree | P1 | Handles larger repos locally and supports reuse |
| GitHub Action using same engine | P1 | In-repository PR workflow and evidence |
| Bundled deterministic demo scenarios | P0 | Offline/instant judge experience; clearly marked fixture |
| Index cache / report cache | P1 | Browser IndexedDB cache keyed by commit SHA + engine version |
| Explicit repository ownership (CODEOWNERS) | P2 | Useful but not necessary for impact core |
| AsyncAPI and event-schema producer/consumer mapping | P2 | Separate schema parser/semantic model after REST contracts stable |
| Flyway/Liquibase/SQL migration semantic analysis | P2 | Start with detection/classification; semantic schema linking deferred |
| Test-to-component metadata and LCOV/JaCoCo ingestion | P2 | Better test association when files exist |
| Historical change and baseline-to-head graph history | P2 | Needs durable data and many snapshots |
| Incremental repository index across commits | P2 | Optimize only after profiling; initial snapshots can be bounded |
| AI-generated natural-language explanation | P2 | Optional, evidence-grounded, disabled by default; never generates graph facts |
| GitHub App for private repositories | P2 | Requires secure auth, consent, scoped permissions and server-side token model |
| Runtime traces / OpenTelemetry correlations | P3 | Runtime graph requires external telemetry and secure ingestion |
| Additional languages / bytecode / dynamic call graph | P3 | Broader ecosystem beyond limited release |
| Multi-repository organization graph | P3 | Requires auth, persistence, policy, scale and tenancy |
| Automatic code changes, test execution, deployment, release approval | Out of scope | Unsafe and not required for evidence-backed advisory product |
| General-purpose repository execution/build farm | Out of scope | Dangerous on public hosting and outside free compute constraints |

**Definition of live PR analysis:** for an arbitrary supported public `github.com` repository not pre-registered or included in fixtures, the application retrieves the PR metadata and the actual source trees at its base and head commit SHAs and derives findings from those snapshots. If the repository exceeds documented limits or contains unsupported semantics, the app returns a partial/unsupported report or directs the user to CLI/Action; it must not silently show curated output.

### 2.1 Competitive landscape and differentiation

The research report compares ChangeTrace with general code navigation, dependency-security and API-contract products. The release should complement rather than claim to replace these tools.

| Adjacent product/category | Strong existing capability | ChangeTrace boundary / differentiation |
|---|---|---|
| Sourcegraph/code navigation | Search, definitions, references and code navigation across repositories | ChangeTrace is a PR-centered impact and verification workflow, not a general code search/index product; its small local graph is not a full code intelligence platform |
| GitHub dependency graph / Dependabot | Package dependency inventory and supply-chain alerts | ChangeTrace focuses on in-repository source/module/API consumer relationships and a specific PR's downstream blast radius; it does not replace dependency vulnerability scanning |
| CodeQL/static analysis | Security/data-flow analysis and code query rules | ChangeTrace's deterministic checks are impact/contract/test mapping and evidence packaging, not a security vulnerability engine |
| OpenAPI diff / API governance tools (e.g. Optic, 42Crunch) | Contract validation, API change detection, security and governance | ChangeTrace attaches a contract change to source-derived candidate consumers, dependency paths and tests; its OpenAPI rule set is much smaller and narrower |
| Backstage/service catalog and architecture visualizers | Service inventory, ownership metadata and architecture discovery | ChangeTrace is tied to an actual PR and evidence; it does not aim to be a full service catalog or architecture registry |

The defensible point is the combined flow **PR diff → supported source relationships → reverse impact paths → contract compatibility → test evidence → transparent release checklist**. Every relationship must be source-linked and confidence-labelled. Avoid marketing claims such as “complete blast radius”, “runtime graph”, “AI understands all code”, or “guarantees safe release”.

Relevant official/maintainer documentation: [Sourcegraph code navigation](https://sourcegraph.com/docs/code-navigation), [GitHub dependency graph](https://docs.github.com/en/code-security/concepts/supply-chain-security/dependency-graph-data), [Dependabot alerts](https://docs.github.com/en/code-security/concepts/supply-chain-security/dependabot-alerts), [Optic](https://github.com/opticdev/optic), and [42Crunch API contract security audit](https://docs.42crunch.com/latest/content/concepts/api_contract_security_audit.htm).

---

## 3. Functional requirements

Each requirement below is independently testable. `Input`, `Processing`, `Output`, `Validation/errors`, dependencies, and acceptance criteria are included to guide implementation and QA.

| ID / Name | Priority | Input → processing → output | Validation / errors | Dependencies | Acceptance criteria |
|---|---:|---|---|---|---|
| FR-001 Repository input | P0 | GitHub repo URL + optional PR URL/number → parse and normalize → `RepositoryRef` | Reject non-HTTPS, non-github.com, credentials/query fragments, path traversal, invalid owner/repo | UI, URL parser | Supported URL forms normalize to owner/repo; malformed input gives actionable field error |
| FR-002 PR resolution | P0 | owner/repo/number → GET PR metadata → base/head refs, SHAs, state, fork info | 404, 403, 422, rate-limit, closed/deleted head | GitHub client | Report stores exact immutable base/head SHAs and PR state; no branch-only ambiguity |
| FR-003 PR file/diff metadata | P0 | PR id → paginated changed-file API → statuses, patch metadata, counts | Respect 3,000 file cap; report truncated/unavailable patch | GitHub client | Handles pagination and marks incomplete responses |
| FR-004 Source retrieval | P0 | owner/repo/SHA → archive API/stream → bounded snapshot file map | Archive size, entry, path, compression, symlink, LFS limits | Worker proxy, browser archive adapter | Fetches both exact SHAs; never executes extracted content |
| FR-005 File change classification | P0 | authoritative PR changed-file metadata + base/head file maps → additions/modifications/deletions/renames/moves/config/spec/migration | Missing rename correspondence, snapshot-only divergence, or binary/unavailable content | FR-003/004 | Every PR-listed file accounted for as classified or unsupported; snapshot-only differences are disclosed and are not counted as PR changes |
| FR-006 Repository indexing | P0 | One commit snapshot → filter, parse manifests and source → repository inventory | Max size/count/depth; malformed config | Parser adapters | Deterministic index keyed by repo/SHA/engine version |
| FR-007 Language detection | P0 | file path/content/manifest → extension + content heuristics → supported/unsupported | Do not mislabel unknown extensions | Indexer | Every file has language status and reason |
| FR-008 Java extraction | P0 | `.java` source → Tree-sitter AST query → package/import/types/methods/annotations/extends/implements | Syntax error recovery; generated files ignored/marked | Java grammar | Golden fixtures extract stable qualified declarations and source ranges |
| FR-009 TS/JS extraction | P0 | `.ts/.tsx/.js/.jsx` → AST query → imports/exports/types/classes/functions/call references | Dynamic import and alias unresolved flags | TS grammar | Handles relative imports, TSX, type-only imports, re-exports in tested cases |
| FR-010 Dependency graph | P0 | extracted declarations + manifests → normalize node/edge ids → graph | Avoid duplicate/cyclic explosion | FR-006/008/009 | Stable deterministic nodes and provenance-bearing edges |
| FR-011 Symbol resolution | P0 | import/reference candidates + local symbol tables → limited resolution | Ambiguous overload/dynamic dispatch becomes Possible/Unknown | FR-008/009 | Each resolution reports rule and confidence; no fabricated target |
| FR-012 Impact traversal | P0 | changed node set + directed graph → reverse BFS bounded depth → impact paths | Cycles, depth cap, node cap | FR-010 | Exact known paths returned; cycles deduplicated; paths preserve edge evidence |
| FR-013 Service/module discovery | P0 | module manifests, Compose, directory and metadata → service/module nodes | Ambiguous boundaries labelled heuristic | Indexer | Services discovered with source references or declared manual mapping |
| FR-014 Contract discovery | P1 | OpenAPI candidate files → parse local references and operation model | Unsupported version/external refs/invalid YAML | Contract engine | Supported spec identified and indexed; unsupported portions visible |
| FR-015 OpenAPI comparison | P1 | base/head OpenAPI models → compatibility rules → contract findings | Rule scope and severity defined below | FR-014 | Deterministic contract regression fixtures pass |
| FR-016 Contract consumer mapping | P1 | endpoint/schema usage references + service manifests/source → consumer candidates | Naming/path-only inference is not confirmed | Graph + contract engine | Consumer finding links spec operation and source evidence; confidence stated |
| FR-017 Test discovery | P1 | source/test files, framework markers, names, imports → test candidates | No test execution; coverage only if supplied | Language adapters | Identifies tests with reason and confidence |
| FR-018 Verification gap | P0 | changed/impacted component + associated tests/coverage → missing-evidence finding | Absence of discovered test ≠ proof no test exists | FR-017 | Report says “no matching test found in indexed scope” not “untested” |
| FR-019 Risk assessment | P0 | findings, impact, contracts, test evidence, blind spots → deterministic score + reasons | No calibrated probability; unsupported data adds uncertainty | FR-012/015/018 | Same input+engine version gives same score and decision |
| FR-020 Report generation | P0 | analysis result → JSON/Markdown serialization → downloadable files | Schema validation, escaping, size cap | Reporting | Both formats include provenance, limitations, SHA, version and timestamps |
| FR-021 Graph UI | P0 | graph payload → interactive diagram with filters, path highlight and evidence panel | Large graph reduction/virtualization | Frontend | Reviewer can trace any selected affected node to changed source |
| FR-022 Diff viewer | P0 | changed file data → base/head diff view with line navigation | No patch available fallback to file-level summary | Frontend | Changed hunks/files shown and mapped to graph nodes when resolvable |
| FR-023 Findings/test UX | P0 | finding and candidate tests → grouped filters and evidence drawer | Unknown and partial-analysis labels | Frontend | Each finding displays severity, confidence, explanation and next step |
| FR-024 Sample scenario | P0 | selected fixture id → bundled deterministic report → UI | Must be labelled precomputed fixture | Fixtures | Offline sample opens without GitHub, credentials, or paid API |
| FR-025 Web live analysis | P0 | valid public repo + PR → browser orchestration + worker analysis | Hard caps/timeouts and cancellation | FR-001–023 | For supported repo, UI proves actual metadata/SHAs and derived analysis; no fixture fallback |
| FR-026 Analysis cache | P1 | repo/SHA/config/engine version → IndexedDB lookup/store | TTL, quota failure, private data not retained | Browser | Cache never crosses users/browser profiles and can be cleared |
| FR-027 CLI analysis | P1 | repo URL+PR or local repo+base/head → Node engine → files/reports | Resource caps, Git availability for local mode | Shared engine | Same input fixture produces equivalent core report to web |
| FR-028 GitHub Action | P1 | PR event/manual run → resolve exact base/head refs and archives → shared engine → report artifact and job summary | Read-only permissions, time budget | CLI, engine | Same core report as CLI for fixture; no PR write without explicit optional permission |
| FR-029 Report download | P0 | report format selection → Blob/CLI filesystem → download/write | Filename sanitization | FR-020 | JSON and Markdown are readable, schema-valid and deterministic |
| FR-030 Capability disclosure | P0 | engine/parser registry → supported/unsupported matrix | Version tied to build | UI/CLI | UI exposes scope, limits, confidence definitions and “not analyzed” reasons |
| FR-031 Cancellation | P0 | user cancel → terminate Web Worker / CLI AbortSignal → cancelled state | Clean temporary buffers and cache writes | Analysis runtime | User can cancel; no partial report mistaken for complete |
| FR-032 Diagnostics | P1 | phase timings and structured event data → diagnostics panel/log | Redact source/token data | All modules | Errors have request/job correlation id and safe explanation |
| FR-033 Optional private GitHub access | P2 | GitHub App auth + installation grant → scoped API requests | Server-side token security/revocation | Auth service | Only after security ADR and permission tests; not part of public MVP |
| FR-034 Optional runtime evidence | P3 | OpenTelemetry/trace file → runtime edge annotations | Source maps/identity mapping required | External adapter | Runtime evidence clearly distinct from static evidence |

---

## 4. Non-functional requirements

These are **proposed targets** for validation, not observed benchmarks or service-level guarantees.

| ID | Attribute | Proposed acceptance target / boundary |
|---|---|---|
| NFR-001 Performance | Fixture results appear in ≤2 seconds on a typical desktop; bounded live analysis target ≤90 seconds, hard client timeout 150 seconds |
| NFR-002 Repository limits | Browser baseline: archive ≤15 MiB compressed per commit; ≤20,000 entries; ≤1,500 supported source/config/spec files; ≤20 MiB extracted selected text per snapshot; single source file ≤512 KiB |
| NFR-003 Graph limits | Target ≤15,000 nodes, ≤60,000 edges; default reverse traversal depth 5, configurable maximum 10; UI applies filtering/aggregation above 5,000 visible nodes |
| NFR-004 PR limits | Browser supports ≤100 changed files; GitHub metadata file endpoint hard ceiling documented as 3,000 files; over-cap reports are incomplete and not presented as complete |
| NFR-005 Reliability | Every run terminates as completed, partial, failed, or cancelled; no indefinite spinner; safe retry on transient network failure only |
| NFR-006 Determinism | For identical source SHAs, configuration, and engine/parser versions, normalized graph and findings are deterministic |
| NFR-007 Scalability | Browser workload is per-user; no global hosted analysis queue. CLI/Actions scale with user machines/runner concurrency subject to GitHub limits |
| NFR-008 Security | No arbitrary source/build/test execution; archive extraction rejects path escape, symlinks, suspicious compression and limit violations |
| NFR-009 Privacy | Public MVP retains no central source or report data; optional browser cache local to browser and user-clearable; no auth required |
| NFR-010 Availability | Static front-end/demo availability depends on Cloudflare Pages; local CLI remains fallback. Do not claim 99.9% SLA on free tiers |
| NFR-011 Accessibility | WCAG 2.2 AA as a target for core forms, results, graph alternatives, keyboard and contrast; graph must have synchronized accessible list/path view |
| NFR-012 Usability | New user can complete sample flow with no signup in <60 seconds; live flow shows each phase and what is fetched |
| NFR-013 Maintainability | Modular packages, strict TS, typed schemas, ADRs, tests around every analysis rule; no cross-package import cycles |
| NFR-014 Extensibility | Parser, contract, test framework and report registries permit additive adapters without changing core graph traversal |
| NFR-015 Testability | Golden fixture corpus, deterministic clocks/IDs, fake GitHub adapter and contract fixtures; ≥85% line coverage target for graph/risk modules, ≥75% parser extraction package as measured by Istanbul/Vitest |
| NFR-016 Observability | Timings per phase, node/edge/file counters, parser errors, API status and safe reason codes; never log source content, tokens or raw secrets |
| NFR-017 Portability | Engine runs in browser Web Worker and Node 24 LTS; Action runs on GitHub-hosted Ubuntu runner |
| NFR-018 Reproducibility | Report includes repo, PR, base/head SHAs, config fingerprint, engine/parser versions, analysis time and coverage/limitations |

---

## 5. System architecture

### 5.1 Architecture decision

Use a **modular monorepo / modular application**, not microservices. The analysis engine is a pure TypeScript domain core with runtime adapters. The web app is static. The browser does the parse/graph/risk workload inside a Web Worker. Cloudflare Worker is a narrow archive stream proxy only; it does not parse or index. CLI and GitHub Action invoke the same core under Node.js. No database or remote job orchestration is necessary for the release scope.

### 5.2 System context

```mermaid
flowchart LR
  U[Reviewer / Engineer] --> WEB[ChangeTrace Web UI]
  WEB --> GH[GitHub REST API]
  WEB --> PROXY[Archive Stream Worker]
  PROXY --> GHARCH[GitHub Repository Archive]
  WEB --> BW[Browser Web Worker]
  BW --> CORE[Shared Analysis Engine]
  CLI[ChangeTrace CLI] --> CORE
  ACT[GitHub Action in target repo] --> CORE
  CLI --> GH
  ACT --> GH
  WEB --> FIX[Bundled Fixture Reports]
  WEB --> IDB[(Browser IndexedDB cache)]
```

### 5.3 Component diagram

```mermaid
flowchart TB
  subgraph Browser[Browser runtime]
    UI[React UI / React Router]
    ORCH[Analysis Orchestrator]
    GHCLIENT[GitHub REST Client]
    ARCHIVE[Archive Downloader + Safe Extractor]
    WORKER[Dedicated Web Worker]
    IDB[IndexedDB Cache]
    UI --> ORCH
    ORCH --> GHCLIENT
    ORCH --> ARCHIVE
    ARCHIVE --> WORKER
    ORCH --> WORKER
    WORKER --> IDB
  end
  subgraph Shared[packages/shared]
    INPUT[Input normalization / schemas]
    DIFF[Diff & change classifier]
    PARSE[Parser adapters: Tree-sitter WASM]
    INDEX[Repository indexer]
    GRAPH[Graph builder + traversal]
    CONTRACT[OpenAPI compatibility]
    TESTS[Test discovery]
    RISK[Risk engine]
    REPORT[JSON / Markdown report]
  end
  WORKER --> INPUT
  WORKER --> DIFF
  WORKER --> PARSE
  PARSE --> INDEX
  INDEX --> GRAPH
  GRAPH --> CONTRACT
  GRAPH --> TESTS
  CONTRACT --> RISK
  TESTS --> RISK
  RISK --> REPORT
  subgraph Node[Node 24 runtime]
    CLI[CLI adapter]
    ACTION[GitHub Action adapter]
    CLI --> Shared
    ACTION --> Shared
  end
  subgraph Edge[Cloudflare]
    PAGES[Pages static assets]
    W[Archive stream Worker]
    PAGES --> UI
  end
  ARCHIVE --> W
  W --> GHARCH[GitHub zipball/codeload]
```

### 5.4 Responsibilities and runtime placement

| Component | Responsibility | Runtime | Stateless/stateful |
|---|---|---|---|
| React UI | Input, progress, results, graph, report download | Browser | UI state only |
| GitHub client | Public PR metadata, API pagination, rate-limit parsing | Browser and Node | Stateless; in-memory ETag cache |
| Archive stream Worker | Validate owner/repo/SHA route; request ZIP archive; safely stream redirect response with CORS and size headers | Cloudflare Workers Free | Stateless; no archive storage or parsing |
| Archive extractor | Validate ZIP entries/path/size/ratio/symlink; construct source file map | Browser/Node | In-memory bounded buffers |
| Web Worker | Keep expensive parse/traversal off UI thread; cancellation; progress messages | Browser | Per run |
| Parser adapter | Tree-sitter syntax parsing, AST nodes, imports/exports/types/calls | Browser WASM and Node binding | Stateless per file |
| Indexer/graph | Resolve supported local relationships, build service/module graph, attach evidence | Shared engine | In-memory per analysis |
| Contract engine | OpenAPI model extraction and compatibility rules | Shared engine | Deterministic |
| Test discovery | Identify tests/candidates and evidence | Shared engine | Deterministic |
| Risk engine | Score rule-driven risk; generate findings and recommendation | Shared engine | Deterministic |
| Reporter | Versioned JSON schema and Markdown output | Shared engine | Stateless |
| CLI | Clone/fetch local repo, retrieve public PR refs, invoke engine, write outputs | Node 24 | Local temp files, no daemon |
| GitHub Action | Resolve PR metadata, fetch exact base/head archives through GitHub API, invoke same engine, write report files and step summary | GitHub-hosted runner | Runner workspace only |
| IndexedDB | Optional local cache of report/index metadata keyed by revision; no central store | Browser | Local user profile |
| Fixtures | Offline known scenario reports | Static asset bundle | Immutable release data |

### 5.5 Analysis data flow

1. Validate and normalize GitHub URL and PR number.
2. Fetch `GET /repos/{owner}/{repo}/pulls/{pull_number}`; record base/head repository, branch, SHA, state, `updated_at`, and fork status.
3. Fetch PR changed-file pages from `GET /repos/{owner}/{repo}/pulls/{pull_number}/files`; stop and mark incomplete if API cap reached.
4. For each resolved SHA, request `GET /repos/{archiveOwner}/{archiveRepo}/zipball/{sha}` via the constrained Worker stream proxy. The base archive uses `base.repo.full_name`; the head archive uses `head.repo.full_name` for fork PRs when present. If the head repository is missing/deleted, attempt the base repository only when GitHub confirms that the exact head SHA is available there; otherwise fail with `HEAD_COMMIT_UNAVAILABLE`. Use immutable SHAs, not mutable branch names.
5. Validate and extract each archive under strict resource caps. No symlink materialization, script execution, or filesystem writes in browser.
6. Build a base snapshot index and head snapshot index for supported files, contracts and manifests.
7. Treat the complete GitHub PR changed-file list (or local Git diff metadata in local mode) as authoritative for which paths are PR changes. Compare those paths against the snapshots and map them to changed graph nodes. If other snapshot paths differ, disclose the count as possible base/head branch divergence; do not classify those paths as PR changes or include them in changed-file totals/findings. When the changed-file list is incomplete, disclose that incompleteness and do not claim complete change coverage.
8. Build head dependency graph (with optional baseline graph for deleted/renamed symbol context); compute reverse impact.
9. Compare OpenAPI specs and derive consumer candidates; discover relevant tests.
10. Create findings, risk score, recommendation and blind-spot ledger.
11. Serialize versioned report; render UI; allow download; cache non-source report metadata locally if enabled.

### 5.6 Deployment topology

```mermaid
flowchart TD
  J[Judge / User browser] --> CF[Cloudflare Pages: static React app]
  CF --> API[GitHub REST API: public PR metadata/files]
  CF --> ARCH[Cloudflare Worker: validated archive stream proxy]
  ARCH --> GH[GitHub archive endpoint / codeload]
  CF --> BW[Browser Web Worker: local parser + analysis]
  BW --> REPORT[Results rendered + downloadable JSON/MD]
  DEMO[Bundled fixture dataset] --> CF
  CLI[Local Node 24 CLI] --> GH
  CLI --> ENGINE[Same TS engine]
  ACTION[Repo-installed GitHub Action] --> ENGINE
  ENGINE --> ART[Actions artifact / check summary]
```

### 5.7 Key sequence — browser live analysis

```mermaid
sequenceDiagram
  actor User
  participant UI as React UI
  participant GH as GitHub REST API
  participant W as Archive Worker
  participant ZIP as GitHub archive
  participant BW as Browser Web Worker
  User->>UI: Submit repo URL + PR number
  UI->>GH: GET PR metadata
  GH-->>UI: base SHA, head SHA, state, fork metadata
  UI->>GH: GET PR files (pagination)
  GH-->>UI: changed-file list/patch metadata
  UI->>W: GET archive(owner, repo, base SHA)
  W->>ZIP: Fetch zipball URL
  ZIP-->>W: Redirect + ZIP stream
  W-->>UI: CORS-enabled stream
  UI->>BW: Transfer bounded base archive
  UI->>W: GET archive(owner, repo, head SHA)
  W->>ZIP: Fetch zipball URL
  ZIP-->>W: Redirect + ZIP stream
  W-->>UI: CORS-enabled stream
  UI->>BW: Transfer bounded head archive + diff metadata
  BW->>BW: Extract, parse, index, graph, contract/test analysis
  BW-->>UI: Phase progress + result payload
  UI-->>User: Findings, graph, report, limitations
```

### 5.8 Key sequence — CLI / GitHub Action

```mermaid
sequenceDiagram
  participant Runner as CLI / Actions runner
  participant GitHub as GitHub API
  participant Engine as Shared Node engine
  participant FS as Local report filesystem / artifact
  Runner->>GitHub: Resolve PR metadata and exact base/head repository + SHA refs
  GitHub-->>Runner: PR metadata and immutable commit refs
  Runner->>GitHub: Download base/head ZIP archives by SHA (or open local snapshots in CLI mode)
  Runner->>Engine: Analyze normalized snapshot input
  Engine-->>Runner: AnalysisReport
  Runner->>FS: Write changetrace-report.json/.md
  Runner-->>Runner: Exit code + concise summary
```

### 5.9 Error and job state model

Browser states: `idle → validating → resolving_pr → fetching_metadata → downloading_base → downloading_head → extracting → indexing → comparing → tracing_impact → generating_report → completed`. Any state can transition to `cancelled` or `failed`; supported partial output goes to `completed_with_warnings`. `failed` means no trustworthy report; `completed_with_warnings` means report explicitly marks limited coverage. CLI states are logged per phase, not remotely observable. There is no central job table or async hosted queue.

---

## 6. Technology stack and decisions

### 6.1 Selected stack

| Layer | Selection | Why / alternatives / constraints |
|---|---|---|
| Frontend | React 19.x + TypeScript + Vite | Mature component ecosystem and static build; official React 19.3 released Sep 2026. No Next.js/server rendering needed |
| Styling/components | Tailwind CSS + shadcn/ui (copy-in components) | Fast, accessible primitives; validate contrast/keyboard; avoid lock-in to hosted component service |
| Graph | `@xyflow/react` (React Flow) | Nodes/edges, zoom/pan, custom node cards, viewport controls. Need a synchronized accessible list for keyboard and large graph |
| Code diff | Monaco Editor | Mature code viewer/diff editor; bundle-size heavy; lazy-load diff screen. Lightweight fallback: `react-diff-viewer` or custom unified diff |
| Parsing | Tree-sitter + `web-tree-sitter` WASM + Java and TypeScript grammars | Syntax tree and resilient error recovery; grammar does not resolve full semantics, classpath, overloads or runtime behavior |
| Archive | `fflate` | Browser/Node ZIP decompression; always wrap with strict entry/size/path policy |
| API client | Native `fetch` + typed Zod schemas | Avoid unnecessary SDK dependency; retry/backoff under explicit policy |
| Shared engine | TypeScript pure modules | One business logic implementation in browser/Node |
| CLI | Node.js 24 LTS + `commander` or `cac` + `tsx`/compiled Node dist | Local processing resource is user's; `git` optional for URL snapshot acquisition, required for local working tree |
| GitHub Action | Node.js JavaScript Action with the shared engine bundled at release | Reuse same engine; pin action to reviewed commit SHA; least privilege |
| Build/monorepo | pnpm workspaces + Turborepo optional | Small monorepo; omit Turborepo until measured need |
| Tests | Vitest, fast-check, Playwright, Testing Library | Unit/property, UI, E2E and deterministic fixture verification |
| Validation | Zod + JSON Schema export | Validate inputs, report payloads, config and persisted cache |
| Persistence | No server DB; optional IndexedDB | No account/history requirement, no cross-user storage/retention risk |
| Hosting | Cloudflare Pages + one Cloudflare Worker archive proxy | Static hosting and limited stream proxy; not a CPU analysis backend |
| Optional challenge protection | Cloudflare Turnstile, disabled initially | Add only if abuse occurs; server-side token verification required |

### 6.2 Parser choice and semantic boundary

Tree-sitter is selected because it provides incremental concrete syntax trees and can parse incomplete/error-containing code. The web binding runs in WASM in the browser. The Java and TypeScript grammars are separate language packages; grammar query results alone are not a semantic compiler. The engine will implement limited import/symbol resolution using parsed declarations and repository conventions.

Alternatives:
- **TypeScript Compiler API:** better TS symbol/type resolution when `tsconfig` and package resolution are available; heavier and requires careful handling of arbitrary `tsconfig` paths and compiler config. Consider P2 adapter for Node CLI only, not baseline browser engine.
- **JavaParser:** Java AST support and symbol solver, but semantic resolution needs classpath/build metadata; not naturally shared as browser WASM. Could be a later Node-only adapter with explicit capability difference.
- **Language Server Protocol / compiler invocation:** more precise in configured repos but means building a project and honoring untrusted build scripts; unsuitable for hosted analysis baseline.
- **Regex:** only supplemental file/header detection; never use regex as the primary source parser.

### 6.3 Licensing / compatibility notes

Tree-sitter core, Java/TypeScript grammars, `web-tree-sitter`, React Flow, Monaco, and `fflate` are distributed under permissive licenses (commonly MIT; verify each exact package and transitive dependency license at lockfile generation). Before publishing, add a license inventory/notice file and check exact npm package licenses. Never assume a GitHub repository's source license grants permission to publish its code or include it in fixtures; use synthetic or clearly licensed fixtures.

### 6.4 Version policy

Pin exact dependency versions in `pnpm-lock.yaml`; record versions in report metadata. As of research date, Node 24.23.0 is LTS and a conservative baseline; Node 26 is also LTS but baseline compatibility must be validated. Recommend Node `>=24.0.0 <25` for first release, then update through CI and compatibility tests. Do not hardcode parser runtime versions into report assumptions; populate them from package versions at build time. The deployment plan records current version sources and exact provider snapshot date.

### 6.5 Packages deliberately not selected

No Spring Boot service, PostgreSQL, Redis, Kafka, Docker runtime, paid LLM, or full hosted queue is needed for the P0/P1 system. These add cost, operational burden, or attack surface without improving the core user workflow. Docker can be provided as an optional local packaging path later, but it is not required for browser/CLI release.

---

## 7. Repository and pull-request processing

### 7.1 Accepted input formats

Accept only HTTPS URLs on `github.com`, no credentials, query, fragment, or arbitrary host:

- `https://github.com/{owner}/{repo}`
- `https://github.com/{owner}/{repo}/`
- `https://github.com/{owner}/{repo}.git`
- `https://github.com/{owner}/{repo}/pull/{number}` (PR number may be extracted)
- Repository URL plus positive integer PR number

Reject GitHub Enterprise, GitLab, Bitbucket, raw API URLs, SSH URLs, embedded credentials, URL-encoded separators, additional path segments except `/pull/{n}`, non-integer/zero PR number, and redirect targets outside allowlisted GitHub hosts. Owner and repo are normalized for API lookup while preserving original display casing. Do not allow user-supplied complete archive URL; construct endpoint paths from validated owner/repo/SHA.

### 7.2 PR metadata resolution

Call `GET https://api.github.com/repos/{owner}/{repo}/pulls/{number}` with `Accept: application/vnd.github+json`, `X-GitHub-Api-Version: 2026-03-10` (verify current supported version before implementation), and a neutral user agent.

Required fields: `number`, `state`, `draft`, `merged`, `created_at`, `updated_at`, `base.ref`, `base.sha`, `base.repo.full_name`, `head.ref`, `head.sha`, `head.repo.full_name`, `head.repo` presence, `html_url`, and `title`. Record whether PR head is from a fork. Use the immutable `base.sha` and `head.sha` for all subsequent archive requests. PR branches can move; analysis is pinned to returned SHAs. A deleted fork may retain a head SHA retrievable from API/archive, or may be unavailable; report the exact failure rather than substituting a different commit.

- Open PR: normal analysis.
- Closed, not merged: allow analysis with a “closed PR” badge; no assumption that it is releasable.
- Merged: allow retrospective analysis with a “merged PR” badge.
- Draft: allow analysis and show draft status.
- Missing head repository: attempt retrieval by PR head SHA in base repository only if GitHub confirms availability; otherwise fail with `HEAD_COMMIT_UNAVAILABLE`.
- Private repo: `404` may conceal existence; explain that public anonymous mode requires a public repository. Private access is P2 GitHub App only.
- PR over 3,000 files: GitHub endpoint ceiling; metadata is incomplete by definition and report is marked unsupported for full analysis.

### 7.3 GitHub retrieval strategy

| Resource | Preferred mechanism | Reason / fallback |
|---|---|---|
| PR metadata | GitHub REST `GET /pulls/{n}` | Exact base/head SHA, fork and state metadata; public endpoint unauthenticated |
| Changed files | REST `GET /pulls/{n}/files?per_page=100&page=k` | Includes filenames, status, additions/deletions/changes and often patch; paginate until fewer than 100 or max cap |
| Commit/tree metadata | REST Trees API only when necessary | Recursive tree can be truncated; not the only source of truth |
| Full source snapshot | Repository archive `GET /repos/{owner}/{repo}/zipball/{sha}` | One archive per SHA, fewer API calls than fetching thousands of blobs |
| File content fallback | REST Contents API for selected files only | API has size and media-type limits; avoid N+1 calls for full repo |
| Git clone/fetch | CLI/GitHub Action | More suitable for local/CI environment and larger repos; shallow fetch by exact SHA when possible |

**GitHub constraints verified on 5 Dec 2026:** public REST resources can be accessed unauthenticated; unauthenticated REST rate limit is 60 requests/hour per originating IP, authenticated personal user typically 5,000/hour, and `GITHUB_TOKEN` rate limits are separate (commonly 1,000/hour per repo). The PR files endpoint exposes up to 3,000 files. Recursive Trees API can return `truncated: true` when over 100,000 entries or 7 MB. The GitHub REST documentation states CORS is supported for AJAX requests from any origin. See references in §29. These provider limits may change.

The browser must request only metadata plus two archives per PR. Use ETag/conditional requests when GitHub returns one, honor `Retry-After`/`X-RateLimit-Reset`, do not retry a rate-limit response in a tight loop, and show remaining quota where available. An optional signed-in token is not in the MVP. Never ask a user to paste a PAT into a public static app.

### 7.4 Archive acquisition and extraction

The Worker route accepts only `GET /archive/v1/{owner}/{repo}/{sha}` where path segments match GitHub owner/repository/SHA rules. It constructs the GitHub zipball URL and follows only expected redirects to GitHub/codeload allowlisted hosts. It enforces the compressed-byte cap using bytes actually read from the upstream body; `Content-Length` is only an early-rejection hint and is never trusted as the sole limit check. The Worker may buffer at most the configured cap in transient memory so it can return HTTP 413 before sending a partial 200 response, then returns the bounded archive with CORS and conservative cache headers and sanitized `Content-Disposition`. It does not parse or persist the archive, and must not fetch arbitrary URL values or accept a free-form redirect target.

The browser/CLI receives the ZIP stream and validates before use:

1. Reject declared or observed compressed size above 15 MiB in browser (initial release proposal; CLI default may be 100 MiB configurable).
2. Reject more than 20,000 archive entries; stop as soon as cap is exceeded.
3. Normalize path separators and remove a single GitHub archive root prefix.
4. Reject absolute paths, drive prefixes, NUL bytes, `..` segments, duplicate normalized paths, invalid Unicode edge cases and names outside repository root.
5. Reject symlink/hardlink entries. Do not materialize symlinks; do not follow them.
6. Reject individual decompressed file >512 KiB for source text in browser; selected source/config/spec total per snapshot ≤20 MiB.
7. Track cumulative decompressed bytes and expansion ratio. Proposed ratio cap 100:1 and snapshot expanded selected bytes 25 MiB; validate on adversarial fixtures.
8. Skip binary files after checking signatures/encoding; do not decode as source text.
9. Mark Git LFS pointer files as `lfs_pointer_not_hydrated`; do not retrieve LFS objects.
10. Mark submodules as references, not recursively fetched content.
11. Ignore `.git`, build outputs, `node_modules`, `vendor`, `target`, `dist`, generated/minified bundles, and files matched by `.changetraceignore`; retain an `ignoredRegions` list and reason.
12. Do not execute any extracted code, scripts, package managers or test commands.

The `fflate` library or equivalent is a byte parser, not a trust boundary by itself. Enforce limits outside the decompressor too; use streamed input where feasible; terminate the Worker/CLI on exceeded cap.

### 7.5 Incremental indexing and cache

Initial release obtains both bounded base/head archives. It may skip unchanged parsing using an in-memory content hash map between the two snapshots and browser IndexedDB cache. Cache keys: repository canonical URL, commit SHA, engine version, grammar version, selected language/config and ignore config fingerprint. Do not persist raw source by default. Optional report metadata cache is user-local, max 10 analyses / 100 MiB / TTL 7 days (proposed, configurable and measured); clear button must delete all. No central user history. CLI can use local `.changetrace/cache` with user opt-in; provide `--no-cache` and `--cache-dir`.

### 7.6 Processing boundaries / support definition

The hosted browser workflow supports **public repositories on github.com** only, no more than 15 MiB compressed per snapshot, 20,000 entries, 1,500 selected source/config/spec files, 20 MiB selected text per snapshot, 512 KiB per individual source file, 100 changed files, 15,000 graph nodes / 60,000 edges, 90-second target and 150-second hard client deadline. These are proposed engineering guardrails, not GitHub/provider limits; they must be adjusted from benchmarks. An analysis can be `partial` if only certain languages/files are unsupported; over-hard-limit means reject with `REPOSITORY_LIMIT_EXCEEDED` and CLI/Action instructions, not false completion.

Supported hosts for remote ingestion: `github.com` only. The CLI may also analyze a local checkout/clone regardless of hosting provider if the user already has local access; this does not add hosted private-repository support. Supported source syntax for initial release: Java and TypeScript/JavaScript. Common manifests: Maven `pom.xml`, Gradle files as text/config (not build evaluation), `package.json`, pnpm/yarn workspace files, `docker-compose.yml` limited service declarations, `.changetrace.yml`, `CODEOWNERS` as ownership hints. Other languages remain listed as unsupported/ignored. Generated, binary, LFS, submodule and vendored files are not analyzed. No build execution or compiler semantic model.

### 7.7 Rate limits, caching and retries

- Read rate-limit headers on every API response; show “GitHub anonymous quota low” warning when remaining ≤10.
- Conditional GET/ETag where supported; cache only public metadata in memory/IndexedDB with TTL ≤10 minutes for PR detail and ≤24 hours for immutable SHA archive references. Revalidate metadata before a fresh analysis.
- Retry network timeouts/5xx at most twice with exponential backoff plus jitter (e.g. 500 ms, 1.5 s); no retry for 400/401/403/404/422 without reason classification.
- `403` with rate-limit headers or `429`: do not repeat; show reset time from header.
- `422` from spam/invalid endpoint: show validation/retry-after guidance; no blind retry.
- `502/503` from archive endpoint: retry once; otherwise `GITHUB_ARCHIVE_UNAVAILABLE`.
- Never use multiple public proxies or rotate IPs to evade limits.

### 7.8 Browser, backend and GitHub Action feasibility

| Dimension | A. Browser-only | B. Hosted analysis backend | C. GitHub Actions | D. Recommended hybrid |
|---|---|---|---|---|
| Arbitrary public repos | Yes, on github.com within browser limits | Yes if compute permits | Only on repo that installs/configures workflow or owner authorizes dispatch | Browser public arbitrary bounded; CLI any cloneable public repo within local limits; Action in installed repo |
| Actual base/head PR | Yes, metadata + exact-SHA archives | Yes | Yes, event supplies base/head; manual inputs resolve refs | Yes, by immutable SHA |
| Java + TypeScript | WASM parsers and same TS engine possible | Yes in Node | Yes in Node | Same parser/engine adapters across runtimes |
| Reasonable repo processing | Bounded; browser memory/performance limits | Render free sleeps/compute limits; Cloudflare Worker 10ms CPU unsuitable for parse | Good for large work, up to runner limits | Browser for modest; CLI/Action for large |
| Free deployment | Static Pages + browser CPU | No dependable general-purpose free always-on worker | Public repo standard hosted runner currently free | Yes, static + limited Worker + user/CI compute |
| Response time | Download + local parsing; device dependent | Cold starts/quotas/queue needed | Minutes and asynchronous; not ideal anonymous immediate web UX | Immediate sample; bounded live; local/CI fallback |
| Security | Untrusted content parsed, never executed; user device isolation | Public attacker inputs on shared compute require sandbox/quotas | Repo-owned workflow, still untrusted code; static parsing only | Smallest hosted attack surface |
| Auth for public repos | No, public unauth limits apply | No for public; service token must be protected if used | Event context token or authorized workflow dispatch | No account for bounded public browser flow |
| Scalability | Per-user resource; GitHub quota is bottleneck | Needs job queue, isolation and storage; free tiers not credible | Scales with workflow concurrency/free quotas | User browser + CI capacity, no central queue |
| Reliability | Browser can close or lack memory; cancellation/partial states | Free instances can sleep/fail; persistent queue would be needed | Durable logs/artifacts; job may fail/time out | Fixtures always; CLI/Action independent of static UI |
| Complexity | Moderate/high parsing and WebAssembly | High security/ops/cost complexity | Moderate, permissions/trigger UX complex | Moderate and aligned with free contest constraints |

**Conclusion:** actual arbitrary public GitHub PR analysis is feasible on a bounded public release, but not as unlimited, always-on hosted compute. Browser analysis is practical for a limited repo envelope because GitHub REST supports public CORS and source archives can be requested at commit SHAs. However, browser memory, downloads, ZIP expansion, parser speed and anonymous API limits require hard caps. Hosted Workers are unsuitable for heavy parsing: the Workers Free CPU allowance is 10 ms per request, even though network wait/streaming can outlive that CPU budget. A GitHub Action is excellent for a repository's own PRs but cannot anonymously initiate a workflow in every unrelated public repository; `workflow_dispatch` requires authorized Actions write permission and the workflow must exist on the default branch. The hybrid is honest and practical.

### 7.9 Approach-specific conclusions

**A — Browser:** GitHub REST CORS support means API calls from the browser are technically supported. Public PR details and files can be fetched unauthenticated. Archives can be streamed through the Worker to handle redirects/CORS. Parsing belongs in a Web Worker, not the UI thread. Use Tree-sitter WASM parsers, strict caps and transferable buffers. Browser memory is finite and cannot be controlled by the site; hard-cancel if limits or deadline are exceeded. This is the anonymous “enter URL + PR” feature for supported repositories.

**B — hosted backend:** a Node parser service would be technically feasible on paid compute or self-hosted hardware, but the chosen free providers are inadequate for an unrestricted shared analyzer. Cloudflare Worker 10ms CPU/request is a proxy/orchestration allowance, not enough for parse/graph work. Render Free spins down after inactivity and has ephemeral storage; request/job handling and cold start make user experience unreliable. Serverless function duration, memory and build limits vary by plan. Do not deploy a heavy analysis backend in P0. Reconsider only with a budget or user-provided compute.

**C — GitHub Actions:** use as an in-repository automation path, triggered by `pull_request` (safe event) and optionally `workflow_dispatch`. For PR events, resolve `github.event.pull_request.base.sha` and `head.sha` plus their repository names from PR metadata; fetch the exact base and head archives, not a synthetic merge ref. The Action does not check out or execute PR source. Standard GitHub-hosted runners for public repositories are currently free; job max duration is documented as six hours. Workflow dispatch through API requires an authorized token with Actions write and the workflow on default branch. Anonymous cross-repository dispatch is not possible without a repo owner/authorized actor granting access. Avoid `pull_request_target` and write permissions. Report artifacts work with no external storage. PR comments/check runs require explicit `pull-requests: write` or Checks API permission and are optional P2; initial Action can publish artifact + job summary only.

**D — hybrid:** static hosted UI, local browser analysis for bounded public PRs, shared Node CLI for local/full scans, repo-installed Action for CI. Optional archive Worker only streams GitHub archive. The sample report is a separately labelled precomputed fixture and not the path used for live analysis.

---

## 8. Source parsing, indexing and dependency graph

### 8.1 Supported language strategy

#### Java (P0)

Parser: `tree-sitter-java` grammar loaded through `web-tree-sitter` WASM in browser and compatible Node binding in CLI/Action. Extract:

- package declarations and imports (including static imports);
- class/interface/enum/record declarations, nested types, annotations;
- extends/implements clauses;
- method/constructor declarations, modifiers, visibility, parameters and return types;
- field declarations and method invocation expression identifiers;
- source ranges (byte and row/column) and raw source hashes.

Resolve exact package/type imports to candidate source files in repository index. Create `DECLARES`, `IMPORTS`, `EXTENDS`, `IMPLEMENTS` and limited `CALLS` edges. Method invocation target is Confirmed only where receiver/type resolution is unambiguous under local declarations; method name/receiver heuristics are Probable/Possible. No Maven/Gradle build, annotation processor execution, symbol solver requiring dependency classpath, or Spring container analysis in P0.

Special framework conventions (only if explicitly tested): Spring `@RestController`, `@RequestMapping`, `@GetMapping`/`@PostMapping`, `@FeignClient`, `@KafkaListener`, `@Bean`, `@Component`, `@Service`, JPA `@Entity`. Annotations are extraction hints; they do not guarantee runtime registration. `@Autowired`/constructor injection creates `INJECTS` candidate edge only when target type is statically resolved; qualifiers/profiles/factory methods remain uncertainty.

#### TypeScript/JavaScript (P0)

Parser: Tree-sitter TypeScript grammar for TypeScript and TSX; JavaScript grammar or TS grammar compatibility path validated for JS/JSX. Extract import/export declarations, re-exports, type aliases/interfaces, classes, methods, functions, call expressions, dynamic imports, decorators and JSX references. Resolve relative paths and index common extensions (`.ts`, `.tsx`, `.js`, `.jsx`, `.mjs`, `.cjs`, `index.*`) and `package.json` workspace boundaries. `tsconfig.json` `paths` aliases may be extracted as hints but full module resolution is not guaranteed. Dynamic `require`, computed imports, bundler aliases and runtime DI remain uncertain.

### 8.2 Repository inventory and module/service detection

Detection precedence (highest first):
1. `.changetrace.yml` explicit `services` and `moduleRoots` mapping (user-owned repo config).
2. Maven multi-module (`pom.xml` `<modules>`), Gradle `settings.gradle[.kts]` include declarations.
3. `package.json`/pnpm/yarn/npm workspace declarations.
4. Docker Compose service declarations and directory roots.
5. Common service directory conventions (`services/*`, `apps/*`, `packages/*`) as heuristic.

Every service/module node has `detectionMethod` and confidence. Explicit config is Confirmed as declaration; build-file manifest is Confirmed as declared module boundary; directory pattern is Probable/heuristic. Do not infer a service boundary solely from folder name without a visible label.

Example config (optional, no executable commands):

```yaml
version: 1
services:
  orders:
    roots: ["services/orders"]
    language: ["java"]
  billing:
    roots: ["services/billing"]
    language: ["java"]
  web:
    roots: ["apps/web"]
    language: ["typescript", "javascript"]
ignore:
  paths: ["**/generated/**", "**/target/**", "**/dist/**"]
analysis:
  maxImpactDepth: 5
```

### 8.3 Graph schema

Node types (P0/P1 where relevant): `REPOSITORY`, `SERVICE`, `MODULE`, `PACKAGE`, `FILE`, `CLASS`, `INTERFACE`, `METHOD`, `FUNCTION`, `API_OPERATION`, `API_SCHEMA`, `TEST`, `MIGRATION` (P2). Node ID is deterministic: `<type>:<normalized-path>#<qualified-symbol>`; repo scope and snapshot identity stored separately. Stable symbol ID between base/head excludes line number and includes language, module/package, symbol kind and qualified name; overloads add erased-parameter signature where parsable.

Edge types:

| Edge | Direction (from → to) | Interpretation | Reverse-impact behavior |
|---|---|---|---|
| `CONTAINS` | container → child | Structural containment | Usually filtered for impact traversal |
| `IMPORTS` | importer → imported file/module/symbol | Static import declaration | Reverse traversal from imported node finds importers |
| `CALLS` | caller → callee | Resolved or heuristic method/function call | Reverse traversal from callee finds callers |
| `EXTENDS` | subtype → base type | Inheritance declaration | Reverse traversal from base finds subtypes |
| `IMPLEMENTS` | class → interface | Implementation declaration | Reverse traversal from interface finds implementors |
| `INJECTS` | consumer class → injected type/provider | Static DI candidate | Reverse traversal from provider finds consumers |
| `EXPOSES` | service → API operation/schema | Provider publishes API | Contract analysis locates provider |
| `CONSUMES` | consumer → API operation/schema | Code/spec declares API usage | Reverse traversal from API node finds consumers; evidence confidence depends on mapping |
| `PRODUCES` | service → event/schema/topic | Event producer (P2) | Consumer analysis follows topic/schema |
| `SUBSCRIBES` | service → event/topic/schema | Event consumer (P2) | Provider-to-consumer linkage |
| `TESTS` | test → tested file/symbol/service | Candidate verification relationship | From changed node, reverse edge locates tests |
| `READS` / `WRITES` | code node → data schema/table/column | P2 SQL/static mapping | Reverse traversal locates application use |
| `DEPENDS_ON` | service/module → dependency service/module | Manifest or explicit relationship | Reverse traversal identifies downstream consumer |

For `CONTAINS`, direction is always parent to child. For dependency edges, edge direction is dependent/consumer → dependency/provider. Reverse impact from a changed provider follows incoming edges (e.g. `consumer → provider`, find `consumer`). The graph view must visually state this direction. `CALLS` direct call relationship direction caller → callee; impacted callers found by reverse traversal. Path output is from changed target back through dependents and is rendered as `changed node ← dependent ← higher-level consumer` or normalized changed→impact order while preserving original edge orientation.

### 8.4 Evidence and confidence model

Each edge contains:

```ts
export type Confidence = "CONFIRMED" | "PROBABLE" | "POSSIBLE" | "UNKNOWN";
export interface EvidenceRef {
  evidenceId: string;
  snapshotSha: string;
  path: string;
  startLine?: number;
  startColumn?: number;
  endLine?: number;
  endColumn?: number;
  excerptHash?: string;          // hash only; source excerpt shown from current local snapshot
  evidenceKind: "AST_IMPORT" | "AST_DECLARATION" | "AST_CALL" | "MANIFEST" |
    "ANNOTATION" | "OPENAPI" | "TEST_CONVENTION" | "COVERAGE_FILE" |
    "CHANGE_METADATA" | "HEURISTIC";
}
export interface GraphEdge {
  id: string;
  from: string;
  to: string;
  type: EdgeType;
  confidence: Confidence;
  detector: string;
  ruleVersion: string;
  evidence: EvidenceRef[];
  limitations?: string[];
}
```

Confidence definitions:
- **CONFIRMED:** directly declared by parsed syntax/config/contract and unambiguous within supported scope. E.g. literal import path resolves to a unique in-repo file; explicit module mapping; OpenAPI response property removal in matched operation.
- **PROBABLE:** strong static inference with known incomplete semantics. E.g. Spring injection inferred from type + common annotation; API consumer linked through a typed generated client path.
- **POSSIBLE:** heuristic/name/path/partial pattern or ambiguous resolution. E.g. same method name and possible receiver; service folder matching an API service name.
- **UNKNOWN:** parser unsupported/failed, dynamic behavior, unresolved external dependency, ambiguous path or missing information. Unknown is a coverage state, not a low-confidence edge.

A finding with no evidence cannot be marked Confirmed. All impact paths must expose constituent edge IDs and sources. UI labels distinguish **declared**, **parsed**, **inferred**, and **not analyzed**. No “complete graph” claim.

### 8.5 Resolution limitations

- Java DI, Spring profiles, proxies, factory methods, reflection, runtime route registration and generated code are not fully resolved.
- Method overload and virtual dispatch may produce candidate sets; do not claim runtime target certainty.
- Lombok/generated annotation processing, bytecode weaving, framework auto-configuration and external library types are not compiled.
- TypeScript aliases, ambient types, package exports, bundler configuration and conditional exports may be partially resolved only.
- JavaScript `eval`, computed properties, dynamic `require`, dynamic imports and reflection-like patterns are unknown.
- A caller can be in another repo, runtime plugin or external system and will not appear in the local graph.

### 8.6 Graph algorithms

1. Build typed adjacency maps `outgoing[nodeId]` and `incoming[nodeId]`.
2. Create stable normalized node IDs and deduplicate source evidence by `(snapshotSha,path,range,detector)`.
3. Resolve local imports in two passes: index all declarations first, then link references.
4. Impact seeds: changed file nodes and symbol-level additions/removals/signature modifications. If symbol diff cannot map, seed containing file and emit `SYMBOL_MAPPING_UNRESOLVED`.
5. Run reverse BFS from each seed, ignoring `CONTAINS` and optional weak `POSSIBLE` edges in strict mode; retain them in possible impacts panel. Default max depth 5; 10 max; cycle visited by `(nodeId,depth)`; cap paths per seed at 100 and graph nodes at configured maximum.
6. Aggregate multiple paths to same target, preserve shortest known path and all source edges; report `impactDepth` and path evidence.
7. Do not combine unsupported edges into confirmed path; mixed path confidence is the minimum confidence in path (`UNKNOWN` if any required edge unknown, else `POSSIBLE`, etc.).
8. Sort output deterministically by severity, confidence, path length, stable ID.

### 8.7 Example graph representation

```json
{
  "nodes": [
    {"id":"SERVICE:services/orders","type":"SERVICE","label":"orders","confidence":"CONFIRMED"},
    {"id":"FILE:services/orders/src/OrderController.java","type":"FILE","label":"OrderController.java"},
    {"id":"CLASS:services/orders#com.example.orders.OrderController","type":"CLASS","label":"OrderController"},
    {"id":"SERVICE:services/billing","type":"SERVICE","label":"billing","confidence":"CONFIRMED"}
  ],
  "edges": [
    {"id":"e1","from":"SERVICE:services/orders","to":"FILE:services/orders/src/OrderController.java","type":"CONTAINS","confidence":"CONFIRMED","evidence":[{"path":"services/orders/pom.xml","startLine":1,"evidenceKind":"MANIFEST"}]},
    {"id":"e2","from":"SERVICE:services/billing","to":"SERVICE:services/orders","type":"DEPENDS_ON","confidence":"PROBABLE","detector":"module-reference-rule","evidence":[{"path":"services/billing/pom.xml","startLine":42,"evidenceKind":"MANIFEST"}]}
  ]
}
```

---

## 9. Git diff processing and change classification

### 9.1 Inputs and canonicalization

Inputs: base/head snapshot maps, PR files API data, optional patch hunks, rename hints, and resolved SHAs. The PR files API is authoritative for file status where present; snapshot diff is used to validate and enrich. Do not parse Git diff shell output in browser. CLI can use `git diff --no-ext-diff --no-renames` as supplemental metadata but normalizes into same internal `FileChange` contract.

### 9.2 File classification

| Type | Rule | Required output |
|---|---|---|
| Added | absent base, present head / GitHub `added` | head path, content hash, discovered declarations |
| Deleted | present base, absent head / `removed` | base path, removed declarations, dependents traced against base graph |
| Modified | same normalized path, content hash differs | changed lines/hunks, before/after symbols |
| Renamed | GitHub `renamed` or similarity match by hash/AST | old/new path, confidence, both names retained |
| Moved | likely path move without identical full content | possible rename `POSSIBLE`; do not merge identity automatically |
| Binary | NUL/invalid decoding/media signature | `BINARY_UNANALYZED`, path and byte size only |
| Config/dependency | `pom.xml`, Gradle, `package.json`, workspace, Docker/CI configs | `CONFIGURATION_CHANGE` finding, no execution |
| Contract | OpenAPI YAML/JSON or AsyncAPI file | contract pipeline if supported |
| Migration | `db/migration`, Flyway/Liquibase or `.sql` | migration classification; P2 semantic rules |
| Generated/ignored | configured path, generated header or known output directory | excluded with reason and count |
| Unsupported text | text source outside supported languages | `UNSUPPORTED_LANGUAGE` coverage record |

### 9.3 Symbol-level change classification

Pair base/head declarations using stable symbol key (language, qualified parent, kind, name, parameter signature). Classify: `SYMBOL_ADDED`, `SYMBOL_REMOVED`, `SIGNATURE_CHANGED`, `VISIBILITY_CHANGED`, `TYPE_CHANGED`, `ANNOTATION_CHANGED`, `BODY_CHANGED`, `DECLARATION_CHANGED`, `UNKNOWN_SYMBOL_DIFF`. Body changes can be matched to source range/hunks; line shifts do not become semantic changes. A changed file with parse errors or unpaired symbols is file-level impact seed plus explicit “symbol diff unavailable” finding.

### 9.4 Diff parser output

```ts
export interface FileChange {
  id: string;
  status: "ADDED" | "MODIFIED" | "DELETED" | "RENAMED" | "MOVED" | "BINARY" | "UNSUPPORTED";
  oldPath?: string;
  newPath?: string;
  additions?: number;
  deletions?: number;
  patchAvailable: boolean;
  isGenerated: boolean;
  category: "SOURCE" | "CONFIG" | "CONTRACT" | "MIGRATION" | "TEST" | "DOC" | "BINARY" | "OTHER";
  symbolChanges: SymbolChange[];
  limitations: string[];
}
```

---

## 10. API and event contract analysis

### 10.1 OpenAPI scope

P1 supports OpenAPI 3.0.x and 3.1.x YAML/JSON documents discovered through standard paths, build config references, or `.changetrace.yml`. Resolve local `$ref` pointers inside the same document. External HTTP refs, multi-file cross-document reference resolution, callbacks, links and advanced discriminator semantics are either unsupported or reported as partial. Parse contract schemas and HTTP operations without executing generators.

### 10.2 Comparison algorithm

1. Discover OpenAPI spec candidates in base/head. Pair by normalized path, or explicit `.changetrace.yml` provider mapping.
2. Parse each spec into canonical model: path+method, operationId, request body, parameters, response status/media/schema, auth/security requirements, component schemas, required arrays, enum values, property types/nullability.
3. Normalize ordering and references; compare matched operations and schemas by stable path/method/name.
4. Create findings for removals/requiredness/type/auth changes using deterministic rule table.
5. If matching spec cannot be established or parse fails, report coverage gap, do not guess provider or consumer.
6. Map provider service via explicit config/manifest path; consumer via explicit mapping, generated-client imports, endpoint constants, or tested annotation patterns. Heuristic name/path match is Possible only.
7. Link impact finding to operation/schema evidence, source evidence for consumer usage, and candidate tests.

### 10.3 Compatibility rule table

| Contract change | Default classification | Why / caveat |
|---|---|---|
| Remove an endpoint/path+method | Breaking / High | Existing consumers may call it |
| Change HTTP method on same path | Breaking / High | Method is part of operation identity |
| Remove response property | Breaking / High | Consumers may access missing property; only if type/schema matches confidently |
| Rename response property | Breaking / High | Modeled as remove + add; rename itself inferred Possible unless explicit mapping |
| Add required request property | Breaking / High | Existing consumers may omit it |
| Change request property type incompatibly | Breaking / High | E.g. string to integer; compatibility based on conservative type lattice |
| Make optional response field required | Usually compatible to consumers but provider contract tightening; Medium | Check server response semantics; classify caution not guaranteed break |
| Add optional request/response property | Usually compatible / Low | Potential unknown strict schema validators |
| Add enum value | Medium / Possible breaking | Exhaustive client enum/switch handling may fail |
| Remove enum value | Breaking / High | Existing clients may send/expect value |
| Narrow accepted request formats/ranges | Breaking / High when inferable | Required fields, min/max, pattern, format changes may constrain callers |
| Change response type/format | Breaking / High | Type/format may violate client assumption |
| Remove response status code | Medium/High | Consumer may depend on specific status; mark severity based on operation usage evidence |
| Add a response status code | Usually compatible / Low | Strict clients may reject unknown status |
| Tighten authentication/security requirement | Breaking / High | Consumers may not attach required credential |
| Loosen auth requirement | Security-sensitive / Medium | Not a compatibility break, but potential security review item |
| Remove required request property | Usually compatible / Low | Server may accept less constrained payload; check schema semantics |
| Change nullable true→false on response | Breaking / High | Consumers may receive fewer nulls; depending on client type contract semantics, treat cautiously |
| Change nullable false→true on response | Breaking / Medium | Clients may not expect null |
| External `$ref` or unresolved schema | Unknown | Do not claim compatibility |

Severity reflects deterministic compatibility potential, not a real production outage probability.

### 10.4 Consumer mapping evidence

Consumer evidence order: explicit provider/consumer mapping in `.changetrace.yml` → generated client reference or endpoint constant parsed from a source file → service dependency declaration → route string/name heuristic. Each mapped consumer edge retains the source range and mapping rule. No consumer detected means “no consumer found in indexed supported scope,” not “there are no consumers.”

### 10.5 AsyncAPI and event schemas

AsyncAPI is **P2**, not mandatory for initial contest release. Future adapter should parse AsyncAPI documents, topics/channels, operation actions, message schemas, producer/consumer annotations or metadata, and compare Avro/JSON Schema/Protobuf/AsyncAPI message compatibility. Rules for field removal/rename, type changes, required fields, enum narrowing and compatibility direction depend on serialization registry and configured backward/forward/full compatibility. Do not ship a simplified event compatibility rule and imply Kafka's runtime schema registry will enforce it. Event Scenario D is tested only in P2 extension branch; P0/P1 release reports event contracts as unsupported/unknown if modified.

---

## 11. Database migration analysis

Migration semantic analysis is **P2**. In P0/P1, detect Flyway, Liquibase and SQL migration paths, classify as `DATABASE_MIGRATION_CHANGED`, include in risk factors, and recommend manual forward/backward compatibility review. Do not claim column dependency analysis in release.

Potential P2 support:
- Flyway `V*__*.sql`, repeatable migrations, SQL dialect configured.
- Liquibase XML/YAML/JSON/SQL changelog with include references.
- SQL statements for create/drop/alter table/column, type, nullability, default, index, foreign key and rename.
- Cross-reference parsed SQL identifiers with Java/JPA entity/table annotations and explicit schema names.
- Optional migration configuration declares database dialect and naming strategy.

Compatibility evidence required before High severity: parsed DDL operation with unambiguous table/column and application reference through JPA mapping/SQL string/explicit mapping. Dropping a column with uncertain references becomes `POSSIBLE`, not confirmed. Type coercion and data migration behavior are dialect-specific; no automatic data-loss guarantee. A destructive migration with no source mapping is still a review flag but not proof of impact.

---

## 12. Test discovery and verification evidence

### 12.1 Scope and candidate sources

Test discovery is **P1**. It identifies tests likely relevant, not tests that pass or cover a behavior. Supported hints:

- Java: `src/test/java`, JUnit 4/5 annotations (`@Test`, `@ParameterizedTest`), names ending `Test`/`Tests`/`IT`, package mirror path, test imports/references to changed class.
- TypeScript/JavaScript: `.test.*`, `.spec.*`, `__tests__`, Jest/Vitest config declarations, import of changed modules and test name. Recognize common setup/config without executing it.
- Service-level integration tests: path convention, Spring `@SpringBootTest`, WebTestClient/MockMvc mentions, test fixture/config references.
- Explicit `.changetrace.yml` test mapping.
- Existing JaCoCo XML/LCOV reports: parse only if included in repository snapshot and identify report commit mismatch; coverage numbers considered valid only if report references the head SHA or is declared current by config.

### 12.2 Test association rules

| Signal | Confidence | Reason |
|---|---|---|
| Test imports or directly calls a changed symbol | Confirmed association signal | Syntax/reference evidence; still not behavior coverage guarantee |
| A test-named file is changed in the PR | Probable | Changed-file metadata plus test filename convention; assertions and execution are not verified |
| Test explicitly maps to service via `.changetrace.yml` | Confirmed declared mapping | User declaration |
| Package/path mirror and recognized test class naming | Probable | Convention, not actual assertion scope |
| Same service/module directory but no symbol link | Possible | Co-location only |
| Test mentions matching endpoint/contract path literal | Possible/Probable based on unique exact link | String may be stale/dead code |
| Coverage report line hits changed source and head SHA matches | Confirmed coverage evidence for lines executed, not assertion quality | Runtime evidence from supplied report |

### 12.3 Output distinctions

The report must distinguish:
- `candidateTests`: discovered and mapped with reason/confidence;
- `recommendedTests`: ranked tests suggested for developer execution;
- `testsExecuted`: always empty for browser MVP and CLI/Action default static mode;
- `testResults`: not present unless imported CI artifact explicitly provides status with provenance;
- `coverageEvidence`: only supplied current coverage report;
- `verificationGaps`: no matching tests found in indexed scope, unsupported test framework or absent coverage evidence.

Do not say “this test covers this behavior” unless evidence supports a coverage artifact or explicit declared mapping. Default recommendation: candidate tests sorted by direct symbol references, service mapping, path convention, then path lexical order. User can export test list.

### 12.4 Test execution policy

No arbitrary repository tests/builds/package scripts run on the public app or default Action. CLI also does not execute them by default. The optional GitHub Action runs ChangeTrace's own packaged analyzer only. CI results may be linked from GitHub metadata later but are not assumed to be complete or passed. User runs tests in their own CI or environment.

---

## 13. Risk assessment and release confidence

### 13.1 Risk model

Use deterministic factor accumulation, not an ML probability or failure likelihood. Compute 0–100 `riskIndex` with itemized contributions. Initial proposed weights:

| Factor | Example points |
|---|---:|
| High-severity confirmed breaking API change | +25 each, cap +40 |
| High-severity probable breaking contract change | +15 each, cap +25 |
| Confirmed impacted service/consumer beyond changed component | +4 per consumer, cap +16 |
| Probable impacted consumer/service | +2 per consumer, cap +8 |
| Dependency depth >2 | +4 |
| Source/contract change with no candidate tests in indexed scope | +10 per impacted service, cap +20 |
| Test candidate found, no coverage/test execution evidence | +2 per impacted service, cap +6 |
| Destructive migration detected (P2) | +20; uncertain migration +8 |
| Deploy/runtime/configuration change | +5 |
| Large unsupported analysis region that intersects changed/impact area | +8 to +15; report uncertainty flag |
| Parser/graph errors in changed file | +10 and force evidence warning |
| Explicit matched coverage report shows changed line hit | subtract 3 to 5 (cap -10) only if report SHA verified |

Clamp index to `[0,100]`. A numeric score supports sorting/repeatable comparisons only; display the top contributing factors and clear caveat: **“This score is a deterministic review heuristic, not a calibrated probability of failure or release safety.”** Weights are proposed and will be tuned via fixture evaluation, not empirically predictive claims.

### 13.2 Severity levels

- **Critical:** confirmed breaking contract with multiple confirmed consumers, or explicitly configured release-blocking rule. Critical should be rare and evidence-rich.
- **High:** confirmed breaking API, destructive data change with confirmed usage, or high fan-out changed dependency.
- **Medium:** probable compatibility risk, configuration/dependency changes, broad impact with limited verification.
- **Low:** localized change with evidence and no detected high severity finding.
- **Unknown:** insufficient supported evidence; not a low-severity finding.

### 13.3 Overall recommendation

| Recommendation | Rule (proposed) |
|---|---|
| `BLOCKED_PENDING_VERIFICATION` | One or more Critical findings, or High breaking contract plus known impacted consumer and no verification evidence |
| `CAUTION` | Risk index ≥40, any High finding, significant possible impacts, or destructive/config migration indicators |
| `READY_FOR_VERIFICATION` | Risk <40, no High/Critical findings, supported changed areas mapped and candidate verification available |
| `INSUFFICIENT_EVIDENCE` | Changed code largely unsupported/unparsed, base/head unavailable/incomplete or more than 30% of changed non-doc files outside supported parser coverage |

This is a review aid. The term “ready for verification” is deliberately not “safe to release.” The UI must show conditions that changed the recommendation and list what remains unknown.

### 13.4 Finding schema

```ts
export interface RiskFinding {
  id: string;
  ruleId: string;
  severity: "CRITICAL" | "HIGH" | "MEDIUM" | "LOW" | "UNKNOWN";
  confidence: Confidence;
  title: string;
  explanation: string;
  impactedNodeIds: string[];
  changedNodeIds: string[];
  evidenceIds: string[];
  impactPathIds: string[];
  relatedContractIds: string[];
  candidateTestIds: string[];
  recommendedActions: string[];
  scoreContribution: number;
  limitations: string[];
}
```

### 13.5 Finding example

A removed `OrderResponse.customerId` property: rule `OPENAPI-RESPONSE-PROPERTY-REMOVED`; severity High; confidence Confirmed for spec comparison; impacted consumer edge Probable/Confirmed depending source mapping; evidence: base and head OpenAPI schema path, consumer source range if found, dependency path; action “review consumers, update contract tests, provide compatibility/deprecation strategy.” A removal with no discovered consumer still creates a contract finding but does not claim consumers exist.

---

## 14. User interface and user experience

### 14.1 Navigation and information architecture

Primary navigation: **Analyze**, **Sample scenarios**, **Capabilities**, and **About**. A live analysis route is `/analyze`; result route is `/analysis/{local-id}` and reads from in-memory/IndexedDB report. No account or server history. Sample scenario routes use fixture IDs and prominent “Precomputed sample” labels.

The results page is organized as tabs or anchored panels: **Overview**, **Impact graph**, **Changes**, **Contracts**, **Tests**, **Risk & evidence**, **Report**. Keep an always-visible repository/PR header with status, base/head SHAs, analysis completeness and cancel/re-run actions.

### 14.2 Screen specifications

| Screen | Purpose and layout | Main actions / displayed data | States / responsive behavior |
|---|---|---|---|
| Landing/dashboard | Header, problem/value statement, primary Analyze card, sample cards, capability/limits section | Enter repo URL + PR number; try deterministic sample; view capabilities | Instant static load; mobile single column; sample works offline |
| Repository + PR input | Repo URL input, PR number field or PR URL mode, scope/limits notice | Validate; analyze; paste URL auto-extracts PR number | Inline validation; no authentication required for public repos; private repo error explains auth not in MVP |
| Validation summary | Repository name, visibility, PR state, base/head SHAs, file count, fork badge | Confirm and start / cancel | Shows rate limit and unsupported repo size before download where available |
| Analysis progress | Timeline with phases, live status, counts, ETA as range only if derived | Cancel; details panel for fetched files/snapshot sizes | Never invent percentage; phases progress as events; failure shows retry guidance |
| Results overview | Overall recommendation, score caveat, summary stats, top findings, compact coverage status and counts | Jump to graph, tests, contract, report; expand full coverage details | Limitation summaries wrap within the card; complete truncations and limitations stay available in a labeled disclosure; partial report includes warning strip |
| Dependency/impact graph | Focused graph containing only complete report-backed impact paths with non-UNKNOWN edges, plus synchronized path list and selected-edge evidence drawer | Select path node/edge; search path nodes; inspect exact edge evidence and uncertainty details | UNKNOWN/unresolved relationships are disclosed separately and never drawn as ordinary nodes; if no displayable path exists, show an honest empty state and label other resolved source relationships as evidence only, not impact; bound rendered nodes/edges and disclose omissions |
| Changes/diff viewer | Ordered file disclosure rows with each patch immediately below its own header | Keep one file open at a time; open the first changed file by default; inspect hunks in unified or side-by-side mode | Patch unavailable state appears within that file row; preserve existing per-file, total-byte and line caps; responsive stacked layout |
| Impacted components/consumers | Table grouped by service/module, confidence, shortest path, depth | Open component path/source evidence; export subset | Separate Confirmed/Probable/Possible/Unknown filters |
| Contracts | Provider and OpenAPI spec cards; operation/schema before→after | Expand compatibility rule, show consumer evidence and test candidates | Empty if no spec; parse failure explains invalid spec/version/reference |
| Tests | Candidate and recommended tests; mapping reason/confidence; coverage if imported | Copy test paths; filter framework/service; export | No test found is phrased as “none discovered in indexed scope”; no fake executed status |
| Risk assessment | Risk index + contribution bars, severity cards, recommendation, evidence/unknown list | Sort/filter findings; open source range and action checklist | Score legend and caveat always visible; `INSUFFICIENT_EVIDENCE` visually distinct |
| Evidence references | Readable cards describing what each existing reference supports, then source path/range, evidence kind, available confidence/detector, and snapshot identity | Expand reference details; copy full evidence ID and SHA | References without a report association are labeled as unlinked; never infer a claim or include source excerpts |
| Report | Summary, JSON schema/version, Markdown preview, metadata | Download JSON/Markdown; copy report; rerun | Download only completed or partial report with completeness flag |
| History/cache | Optional browser-local recent analyses | Open, clear local cache, remove one record | Hidden if cache disabled; browser storage quota error is non-blocking |
| Capabilities/About | Supported host/languages/contracts, limits, confidence semantics, data retention/security | Copy CLI quickstart; inspect license/source references | Static content; no assumptions about future features |

### 14.3 Results screen wireframe

```text
┌───────────────────────────────────────────────────────────────────────────┐
│ ChangeTrace  repo: acme/shop-platform   PR #142  OPEN  base… head…         │
│ Analysis: COMPLETE WITH WARNINGS  Java 72% | TS 18% | Unsupported 10%       │
├───────────────────────────────────────────────────────────────────────────┤
│ CAUTION   Risk index 54/100*   3 services impacted   2 contract findings    │
│ *Heuristic score, not failure probability.  [Download JSON] [Markdown]     │
├─────────────┬─────────────────────────────────────────────────────────────┤
│ Overview    │ TOP FINDINGS                                                  │
│ Impact graph│ HIGH  Response field removed from Orders API                 │
│ Changes     │ MED   Two candidate consumers found                          │
│ Contracts   │ MED   No matching test discovered for billing-client          │
│ Tests       │                                                             │
│ Risk        │ IMPACT GRAPH                                                 │
│ Evidence    │ [billing-client] ──IMPORTS──▶ [changed OrderResponse]          │
│ Report      │   path confidence and edge direction stay explicit            │
│             │                                                             │
│             │ SELECTED NODE: billing-client                               │
│             │ Confidence: Probable  Evidence: Client.java:44               │
│             │ [Open source] [Trace path] [Related tests: 2]                │
└─────────────┴─────────────────────────────────────────────────────────────┘
```

The visual graph is a projection of `impactPaths`, not a repository-wide dependency map. Include a path only when its ordered edges form a continuous reverse traversal from seed to impacted node, every referenced edge has source evidence and present endpoints, and no edge or endpoint is `UNKNOWN`/`UNRESOLVED`; retain supported confidence labels, including `POSSIBLE`, without upgrading them. Keep the existing edge orientation (consumer/dependent → provider/dependency) and label the relation type so an import edge is not mistaken for data flow. The current UI cap is 40 nodes and 60 edges; deterministic path order decides which paths fit, and any omitted-path count is disclosed. Unresolved relationships remain visible in a separate expandable uncertainty summary with their edge confidence, source location and available limitations. If no path qualifies, show a plain empty state that says no supported dependent path was established and does not imply that no consumers exist. The synchronized keyboard-accessible path list remains available whether or not a canvas can be drawn.

### 14.4 Graph interactions

- **Select:** opens details for a displayed path node or edge, including source location, confidence, detector and available limitations.
- **Search:** case-insensitive label/path search over nodes in the projected impact paths.
- **Pan/zoom:** mouse/touch; fit graph and reset controls.
- **Keyboard/accessibility:** canvas controls are keyboard-operable; the synchronized path list exposes the same node/path details without requiring canvas interaction.
- **Bounds:** limit the UI projection to 40 nodes and 60 edges by deterministic path, node and edge order. The report graph and impact paths remain unchanged; disclose paths omitted from the canvas.

### 14.4.1 Diff disclosures

Each changed file is one keyboard-operable disclosure row. Only one row may be expanded at a time, and the first changed file is expanded initially. Its patch, symbol summary, hunk navigation and unavailable-patch explanation appear directly below its own header. Unified and side-by-side rendering use the same bounded patch retained for the active page; preserve the existing byte/line caps and do not put patch text in report downloads or cache.

### 14.4.2 Evidence references

For each `EvidenceRef`, associate only report records that explicitly reference its `evidenceId` (graph edge evidence, finding/contract evidence IDs, or test evidence IDs). Explain the associated relation/claim using those records and show confidence/detector only when supplied by that record. Present the source path/range and evidence kind as primary review information; abbreviate the snapshot SHA in the card and expose the full SHA and evidence ID in expandable copyable details. If no association exists, say that no report link is available. Never synthesize an explanation from an unlinked reference or display source excerpts in the report.

### 14.5 Accessibility, visual design, responsive behavior

Meet WCAG 2.2 AA as target: semantic headings/forms; labels and descriptions; keyboard focus; no severity represented by color alone; sufficient contrast; reduced-motion support; accessible progress announcements; graph list fallback; diff viewer alternative summary. At <768px, stack cards, make tabs horizontally scrollable, render graph as full-screen panel, and move source detail into bottom sheet. Desktop supports two/three-column inspection layout. Keep data dense but prioritize reviewer actions.

---

## 15. HTTP/API design

### 15.1 Architectural choice: no analysis REST backend

The chosen deployment has no hosted analysis API, no job database and no result server. Browser live analysis calls GitHub REST directly and a single constrained archive Worker. The CLI and GitHub Action run in Node.js. Avoid inventing endpoints for a backend that does not exist.

### 15.2 External routes used by browser/Node

| Method | URL | Purpose | Auth | Request/response | Errors / limits |
|---|---|---|---|---|---|
| GET | `https://api.github.com/repos/{owner}/{repo}` | Repo metadata and visibility | None for public | Path owner/repo; JSON repo | 404 may mean private/missing; 403/429 rate limit |
| GET | `https://api.github.com/repos/{owner}/{repo}/pulls/{number}` | PR state and exact base/head SHAs | None for public | Positive integer PR number; `PullRequestMeta` | 404, 403, 422; no retry on bad input |
| GET | `https://api.github.com/repos/{owner}/{repo}/pulls/{number}/files?per_page=100&page=n` | Changed file metadata/patch | None public | Paginated `PullRequestFile[]` | Maximum 3,000 files; patch may be omitted |
| GET | `https://api.github.com/repos/{owner}/{repo}/zipball/{sha}` | Redirect to source archive | None public | Immutable SHA | 302/redirect; large files, unavailable head SHA, rate/availability errors |
| GET | `/archive/v1/{owner}/{repo}/{sha}` on ChangeTrace Worker | Stream allowed public ZIP with CORS | No app auth | owner/repo/SHA path only | 400 path invalid; 404 GitHub not found; 413 over cap; 429 throttled; 502 archive error |

### 15.3 Archive Worker contract

Request:

```http
GET /archive/v1/acme/shop-platform/0123456789abcdef0123456789abcdef01234567 HTTP/1.1
Origin: https://changetrace.pages.dev
Accept: application/zip
```

Success response (headers illustrative; status/encoding depends on upstream stream):

```http
HTTP/1.1 200 OK
Content-Type: application/zip
Access-Control-Allow-Origin: https://changetrace.pages.dev
Access-Control-Allow-Methods: GET, OPTIONS
Access-Control-Allow-Headers: Accept
Cache-Control: public, max-age=300
X-Content-Type-Options: nosniff
```

CORS `OPTIONS` preflight may be supported for `GET`; do not allow arbitrary origins with credentials. Worker must validate route components, make upstream fetch with fixed GitHub URL, restrict redirect host, set max allowed redirects, propagate useful status, set timeouts where platform permits, and enforce the configured cap against actual upstream bytes even when `Content-Length` is missing or inaccurate. To preserve an accurate 413 response and avoid delivering a partial archive as success, the Worker buffers no more than the configured cap in transient memory before returning the body. The Worker must not claim the archive is safe; the browser extractor validates it again and independently enforces its own limits.

### 15.4 Internal TypeScript interfaces

```ts
export interface RepositoryRef { host: "github.com"; owner: string; name: string; canonicalUrl: string; }
export interface PullRequestInput { repository: RepositoryRef; number: number; }
export interface PullRequestMeta {
  number: number; title: string; state: "open" | "closed"; draft: boolean; merged: boolean;
  htmlUrl: string; baseSha: string; headSha: string; baseRef: string; headRef: string;
  baseRepository: string; headRepository?: string; isFork: boolean; updatedAt: string;
}
export interface SnapshotFile { path: string; sha256: string; bytes: Uint8Array; kind: "TEXT" | "BINARY" | "LFS_POINTER" | "SYMLINK_REJECTED"; }
export interface Snapshot { repository: RepositoryRef; sha: string; files: SnapshotFile[]; skipped: SkippedFile[]; stats: SnapshotStats; }
export interface GitHubClient {
  getRepository(ref: RepositoryRef, signal?: AbortSignal): Promise<RepositoryMetadata>;
  getPullRequest(input: PullRequestInput, signal?: AbortSignal): Promise<PullRequestMeta>;
  listPullRequestFiles(input: PullRequestInput, signal?: AbortSignal): Promise<PullRequestFilesResult>;
  getArchive(ref: RepositoryRef, sha: string, signal?: AbortSignal): Promise<ReadableStream<Uint8Array> | AsyncIterable<Uint8Array>>;
}
export interface AnalysisInput {
  repository: RepositoryRef; pullRequest: PullRequestMeta; changedFiles: PullRequestFile[];
  base: Snapshot; head: Snapshot; config: ChangeTraceConfig; engineVersion: string;
}
export interface AnalysisEngine {
  analyze(input: AnalysisInput, options?: { signal?: AbortSignal; onProgress?: (p: ProgressEvent) => void }): Promise<AnalysisReport>;
}
```

### 15.5 API error format

Use the same error contract for Worker, GitHub adapter, CLI and UI:

```ts
export interface ChangeTraceError {
  code: string;
  message: string;                 // safe user-facing summary
  detail?: string;                 // sanitized detail; never source contents or secrets
  retryable: boolean;
  retryAfter?: string;
  phase?: string;
  correlationId: string;
  guidance?: string;
}
```

Example JSON:

```json
{
  "code": "GITHUB_RATE_LIMITED",
  "message": "GitHub's public API limit has been reached for this network.",
  "detail": "The API reports a reset time; ChangeTrace will not retry automatically.",
  "retryable": true,
  "retryAfter": "2026-12-05T15:30:00Z",
  "phase": "resolve_pr",
  "correlationId": "ct-01JEXAMPLE",
  "guidance": "Retry after the reset or run the CLI with your own GitHub authentication configured locally."
}
```

No API response includes tokens, raw stack traces to end users, raw source excerpts in error, or server environment values.

### 15.6 API versioning

The archive Worker route is `/archive/v1/{owner}/{repo}/{sha}` for externally visible compatibility; `GET /health` reports build version and no internal sensitive metadata. The shared report uses an explicit schema version independent from app release. No general `/api/analyze` endpoint exists in P0/P1. If a hosted backend is proposed later, it requires a new ADR, auth/tenant model, job lifecycle, queue and threat-model revision.

---

## 16. Data model and persistence

### 16.1 Persistence decision

No PostgreSQL, Supabase, Neon, Redis, D1 or R2 is needed for the public MVP. Data is per-run and transient in browser memory. Optional IndexedDB stores report/index metadata locally; user can disable or clear it. CLI writes output explicitly to local disk. GitHub Action writes report files in runner workspace and uploads artifact. This prevents free database pause/expiry, user account/auth, cross-user data access and unexpected costs.

### 16.2 Domain model

```ts
export interface AnalysisReport {
  schemaVersion: "1.0";
  reportId: string;
  generatedAt: string;
  engine: { version: string; parserVersions: Record<string, string>; ruleSetVersion: string };
  repository: { host: "github.com"; owner: string; name: string; url: string; visibility: "public" };
  pullRequest: { number: number; title: string; url: string; state: string; draft: boolean; merged: boolean;
    baseSha: string; headSha: string; baseRef: string; headRef: string };
  completeness: { status: "COMPLETE" | "PARTIAL" | "INSUFFICIENT"; supportedLanguages: string[];
    unsupportedFiles: number; ignoredFiles: number; parserErrors: number; truncations: string[]; limitations: string[] };
  summary: { changedFiles: number; changedSymbols: number; impactedServices: number; impactedNodes: number;
    contractsChanged: number; candidateTests: number; findingsBySeverity: Record<string, number> };
  changes: FileChange[];
  graph: { nodes: GraphNode[]; edges: GraphEdge[]; impactPaths: ImpactPath[] };
  contracts: ContractFinding[];
  candidateTests: TestCandidate[];
  verificationGaps: VerificationGap[];
  findings: RiskFinding[];
  risk: { index: number; recommendation: Recommendation; factors: RiskFactor[]; caveat: string };
  diagnostics: { durationsMs: Record<string, number>; counters: Record<string, number>; warnings: string[] };
}
```

Entities conceptually represented: repository, PR, commit, snapshot, graph node/edge, file change, symbol change, contract, consumer mapping, candidate test, risk finding, analysis result, cache entry. No server ER diagram because there is no relational persistence.

### 16.3 Report JSON example (illustrative only)

```json
{
  "schemaVersion": "1.0",
  "reportId": "ct-demo-000142",
  "generatedAt": "2026-12-05T12:30:00Z",
  "engine": {"version":"0.1.0","parserVersions":{"tree-sitter-java":"pinned-at-build","tree-sitter-typescript":"pinned-at-build"},"ruleSetVersion":"1.0"},
  "repository": {"host":"github.com","owner":"example-org","name":"example-microservices","url":"https://github.com/example-org/example-microservices","visibility":"public"},
  "pullRequest": {"number":142,"title":"Change order response contract","url":"https://github.com/example-org/example-microservices/pull/142","state":"open","draft":false,"merged":false,"baseSha":"aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa","headSha":"bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb","baseRef":"main","headRef":"feature/response-contract"},
  "completeness": {"status":"PARTIAL","supportedLanguages":["java","typescript"],"unsupportedFiles":3,"ignoredFiles":22,"parserErrors":0,"truncations":[],"limitations":["Spring runtime injection not fully resolved","Tests were discovered but not executed"]},
  "summary": {"changedFiles":4,"changedSymbols":2,"impactedServices":2,"impactedNodes":7,"contractsChanged":1,"candidateTests":2,"findingsBySeverity":{"HIGH":1,"MEDIUM":1,"UNKNOWN":1}},
  "changes": [{"id":"chg-1","status":"MODIFIED","oldPath":"contracts/orders.yaml","newPath":"contracts/orders.yaml","category":"CONTRACT","patchAvailable":true,"symbolChanges":[],"limitations":[]}],
  "graph": {"nodes":[{"id":"SERVICE:orders","type":"SERVICE","label":"orders"},{"id":"SERVICE:billing","type":"SERVICE","label":"billing"}],"edges":[{"id":"e1","from":"SERVICE:billing","to":"SERVICE:orders","type":"DEPENDS_ON","confidence":"PROBABLE","detector":"maven-module-reference","evidence":[{"evidenceId":"ev-1","snapshotSha":"bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb","path":"services/billing/pom.xml","startLine":42,"evidenceKind":"MANIFEST"}]}],"impactPaths":[]},
  "contracts": [{"id":"contract-1","ruleId":"OPENAPI-RESPONSE-PROPERTY-REMOVED","severity":"HIGH","confidence":"CONFIRMED","operation":"GET /orders/{id}","schema":"OrderResponse.customerId","evidenceIds":["ev-contract-base","ev-contract-head"],"consumerNodeIds":["SERVICE:billing"],"limitations":[]}],
  "candidateTests": [{"id":"test-1","path":"services/billing/src/test/java/BillingClientTest.java","framework":"JUnit","association":"IMPORTS_CHANGED_CLIENT","confidence":"PROBABLE","evidenceIds":["ev-test-1"]}],
  "verificationGaps": [{"id":"gap-1","nodeId":"SERVICE:billing","message":"No candidate test was discovered for this impacted component in the indexed scope.","evidenceIds":[]}],
  "findings": [{"id":"finding-1","ruleId":"OPENAPI-RESPONSE-PROPERTY-REMOVED","severity":"HIGH","confidence":"CONFIRMED","title":"Response property removed","explanation":"The base contract declared OrderResponse.customerId and the head contract does not.","impactedNodeIds":["SERVICE:billing"],"changedNodeIds":["FILE:contracts/orders.yaml"],"evidenceIds":["ev-contract-base","ev-contract-head"],"impactPathIds":[],"relatedContractIds":["contract-1"],"candidateTestIds":["test-1"],"recommendedActions":["Review all consumers of GET /orders/{id}","Update contract tests or preserve a deprecation window"],"scoreContribution":25,"limitations":[]}],
  "risk": {"index":54,"recommendation":"CAUTION","factors":[{"ruleId":"OPENAPI_BREAKING","points":25},{"ruleId":"IMPACTED_CONSUMERS","points":8},{"ruleId":"VERIFICATION_GAP","points":10}],"caveat":"Deterministic review heuristic; not a calibrated probability of failure."},
  "diagnostics": {"durationsMs":{"download":3400,"parse":810,"graph":35,"contract":12,"report":8},"counters":{"filesParsed":188,"nodes":1900,"edges":4200},"warnings":["Spring runtime injection not fully resolved"]}
}
```

Values above are explicitly illustrative and not a report from an actual repository. Parser versions and sample SHAs must be replaced by real values in implementation.

### 16.4 IndexedDB schema

Database `changetrace-cache` (version 1):
- `reports`: key `reportId`, fields `repositoryKey`, `baseSha`, `headSha`, `engineVersion`, `generatedAt`, `reportJson`, `sizeBytes`.
- `indexes`: composite key `[repositoryKey, sha, engineVersion, configHash]`, stores parsed metadata only when user enables cache; no source content by default.
- `preferences`: cache enabled, retained count, graph defaults, last used sample.

Evict least-recently-used when >10 reports or >100 MiB; TTL 7 days; catch quota errors; no analysis flow may fail solely because IndexedDB write fails. Storage is tied to browser profile and can be deleted by user using “Clear local data.” Never sync reports with a remote service.

---

## 17. CLI and GitHub Action design

### 17.1 CLI command surface

Program name: `changetrace`.

```bash
# Analyze an actual public GitHub PR
changetrace analyze --repo https://github.com/example-org/example --pr 142

# Analyze a local checkout / worktree
changetrace analyze --local . --base origin/main --head HEAD

# Select output formats and location
changetrace analyze --repo https://github.com/example-org/example --pr 142 \
  --format json,md --out ./changetrace-report --max-files 500

# Explicitly disable local cache
changetrace analyze --local . --base main --head HEAD --no-cache

# Validate a config without analysis
changetrace config validate --file .changetrace.yml

# Show parser support and limits
changetrace capabilities
```

### 17.2 CLI arguments

| Flag | Required | Meaning / validation |
|---|---|---|
| `--repo` | One of `--repo` or `--local` | Public GitHub HTTPS URL |
| `--pr` | Required with `--repo` | Positive integer PR number |
| `--local` | One of repo/local | Local Git repository root |
| `--base` | Required with local | Valid local ref/SHA; resolved to SHA before analysis |
| `--head` | Optional local | Defaults `HEAD`; resolved to SHA |
| `--format` | No | `json`, `md`, or both (default both) |
| `--out` | No | Output path prefix/directory, defaults `./changetrace-report` |
| `--config` | No | Path to `.changetrace.yml` |
| `--ignore` | No | Additional ignore file |
| `--languages` | No | Comma-separated `java,typescript,javascript`; cannot force unsupported grammar |
| `--max-files` | No | Lower/higher local cap, default 10,000; absolute safety cap 50,000 |
| `--max-bytes` | No | Default 250 MiB total selected files; max 1 GiB local; validate on disk |
| `--max-depth` | No | Default 5, max 10 |
| `--no-cache` | No | Disable local index cache |
| `--cache-dir` | No | Local cache directory |
| `--quiet` / `--verbose` | No | Log level; never expose source in verbose log by default |
| `--fail-on` | No | `critical`, `high`, or `never`; controls CI exit code only |

### 17.3 CLI output and exit codes

Default output: `changetrace-report.json`, `changetrace-report.md`, concise console summary and a note that tests were not executed. Exit codes: `0` completed; `1` completed with configured `--fail-on` severity; `2` invalid input/config; `3` GitHub/network/auth/API error; `4` repository limit or unsupported analysis; `5` internal/parser/report failure; `130` cancelled via SIGINT. Exit code `1` is not an analyzer crash; CI may choose whether it fails a workflow.

### 17.4 Local mode semantics

Local mode analyzes exact `git merge-base`/base and head commits selected by user and reads source from local checkout or temporary detached worktrees created with Git commands. It must not run hooks, filters or arbitrary build scripts. Working tree modifications are excluded unless explicit `--include-working-tree` is added in a future version. Report includes SHAs and marks local uncommitted state if later supported.

### 17.5 GitHub Action scope

Initial action is a Node 24 JavaScript Action (`runs.using: node24`) pinned to a published shared-engine release. Repository owner adds workflow to the repository's default branch. For `pull_request` event, resolve base/head SHA and repository names from PR metadata; use the base repository for base snapshot and `head.repo.full_name` for fork head snapshot. The Action downloads static archives and never checks out or executes submitted repository code. Use `pull_request` (not `pull_request_target`), only `contents: read` and `pull-requests: read`. It does not post comments/check annotations by default. It writes JSON/Markdown report files and appends concise findings to `$GITHUB_STEP_SUMMARY`; the sample workflow uploads files with `actions/upload-artifact`.

Action inputs: `repository` (defaults to `github.repository`), `pull-number` (defaults to current PR event number; required for manual dispatch), `config` (default `.changetrace.yml`), `max-files` (default 2000), `max-bytes` (default 250 MiB), `max-depth` (default 5), `format` (default `json,md`), and `fail-on` (default `never`). Inputs are validated. The action metadata uses `runs.using: node24` and a bundled `dist/index.js`; JavaScript Action may use `github.token` from the event context for read-only REST access; public archive retrieval can work unauthenticated. Never pass token to an untrusted child process.

Minimal action metadata runtime contract (the implementation adds the listed inputs/outputs):

```yaml
name: ChangeTrace
description: Evidence-backed PR impact analysis
runs:
  using: node24
  main: dist/index.js
```

For manual runs, add `workflow_dispatch` inputs named `repository` and `pull_number` as shown in the deployment plan. The Action resolves the PR itself from the repository and PR number; callers do not pass branch names or arbitrary SHAs.

Workflow example:

```yaml
name: ChangeTrace
on:
  pull_request:
    types: [opened, synchronize, reopened, ready_for_review]
permissions:
  contents: read
  pull-requests: read
jobs:
  impact:
    runs-on: ubuntu-latest
    timeout-minutes: 20
    steps:
      - name: Run ChangeTrace
        uses: example-org/changetrace-action@v1
        with:
          repository: ${{ github.repository }}
          pull-number: ${{ github.event.pull_request.number }}
          format: json,md
          fail-on: never
      - name: Upload report artifact
        if: always()
        uses: actions/upload-artifact@v4
        with:
          name: changetrace-report
          path: changetrace-report.*
          if-no-files-found: ignore
```

This is an **illustrative integration example**. The Action resolves `base.sha`, `head.sha`, `base.repo.full_name` and `head.repo.full_name` from PR metadata and downloads immutable archives; it does not check out or execute PR source. For `workflow_dispatch`, `github.event.pull_request.*` is absent; require explicit `repository` and `pull-number` and fail with a clear input error if absent. Do not use PR-only context fields as an operational manual-dispatch solution.

### 17.6 Action security and failure behavior

- Never use `pull_request_target` with untrusted PR code.
- No repository code runs; no package installs from target repo; no tests/builds.
- Do not give `contents: write`, `pull-requests: write`, `checks: write` or `actions: write` by default.
- For fork PRs, the Action uses public archive retrieval for the fork head and read-only API access to the base repo. If the fork has been deleted or the SHA cannot be fetched, report `HEAD_COMMIT_UNAVAILABLE`; never analyze the merge commit or a different branch as a substitute. It must not push commits or post comments.
- If archive too large, emit summary with CLI guidance and a non-zero code only if user sets `fail-on` / `fail-on-analysis-error`.
- Standard Action runner capacity and job time limits are documented provider limits and may change; cap analyzer runtime lower than runner timeout.

### 17.7 Engine equivalence

Browser Web Worker and Node CLI/Action share: normalized `AnalysisInput`, core graph builder, contract rules, test associations, risk engine, report serializer and golden fixtures. Runtime-specific adapters only provide source snapshot and GitHub API. Differences allowed: source acquisition/caps, available filesystem and parser binding, platform metadata, timestamps/durations, and runtime-specific warnings. A canonicalized report comparison test removes `generatedAt`, diagnostics durations and environment metadata, then asserts semantic equivalence.

---

## 18. Configuration

`.changetrace.yml` schema version 1; validate with Zod and JSON Schema. Unknown keys are warnings (error only if config schema version unsupported). No executable expressions/hooks.

```yaml
version: 1
services:
  orders:
    roots: ["services/orders"]
    language: ["java"]
    apiSpecs: ["contracts/orders-openapi.yaml"]
  billing:
    roots: ["services/billing"]
    language: ["java"]
    consumes:
      - service: orders
        operation: "GET /orders/{id}"
ignore:
  paths: ["**/target/**", "**/dist/**", "**/generated/**", "**/vendor/**"]
analysis:
  maxImpactDepth: 5
  includePossibleEdges: true
  maxFiles: 1500
  maxSourceBytes: 20971520
```

Config fields: `version`, `services`, `modules`, `ignore.paths`, `analysis.maxImpactDepth`, `analysis.includePossibleEdges`, optional `languageOverrides`, `apiSpecs`, `provider`, `consumes`, `tests`. No field can invoke shell commands, load arbitrary JS, fetch remote refs, or trigger package install. Unknown service root should report warning.

---

## 19. Security and privacy design

### 19.1 Threat model

Assets: browser session, local browser cache, archive bytes, analyzer memory, report output, GitHub API quota, Worker availability, future credentials. Adversaries: malicious or compromised public repository contributor, abusive anonymous user, archive crafted to exploit decompressor/resource limits, malicious source text attempting prompt injection, dependency/package supply-chain compromise, compromised runner action reference.

| Threat | Attack | Mitigation / residual risk |
|---|---|---|
| Malicious source file | Parser exploit, pathological syntax tree, huge token stream | Tree-sitter/WASM isolated in Web Worker; file/byte/time limits; pinned grammar; worker terminate; fuzz corpus |
| Malicious ZIP | Path traversal, symlink escape, duplicate paths, zip bomb, oversized entry | Strict archive parser; path canonicalization; reject symlink; entry/size/ratio limits; no filesystem extraction in browser |
| SSRF | User enters private IP/URL or Worker redirects to arbitrary host | Accept GitHub URL only; Worker builds fixed URL; redirect allowlist; no user-supplied upstream URL; no arbitrary metadata fetch |
| Resource exhaustion | Many files, nested compression, huge graph, adversarial AST | Bounded CPU time, file/graph/path caps, cancellation, per-browser work isolation; Worker request quota |
| GitHub API abuse | Rapid repeated requests exhaust quota | Per-analysis request budget, ETag caching, backoff, UI quota display; no retry loops; optional Turnstile later |
| Credential leakage | PAT in browser storage/log/source | Public MVP no token support; never place secret in `VITE_*`; private app deferred |
| Unauthorized repository | Private repo 404/hidden existence; cache mixing | MVP public-only; no server storage; future per-installation app token scopes and audit; no report sharing endpoint |
| Cross-user data exposure | Shared result cache or tenant key bug | No shared server cache or DB; browser-local IndexedDB; Action artifacts remain repo-access controlled by GitHub |
| Temporary source exposure | Archives stored in shared temp dir/log | Browser memory buffers; CLI temp directory restrictive permissions and cleanup; no source logging; CI workspace managed by runner |
| XSS from source content | Malicious README/source comments injected into UI | Treat source/excerpts as text, never raw HTML; Markdown rendered with safe sanitizer or plaintext; CSP; escaped code blocks |
| Archive redirect | Open redirect or codeload host manipulation | Strict host allowlist, fixed GitHub API route, bounded redirect count, reject HTTP downgrade |
| Prompt injection (optional AI) | Comment/source text instructs model to reveal secrets or fabricate links | P2 only; model input treated as untrusted quoted data; no tools/secrets; output schema validation; AI cannot create graph edges/findings |
| GHA privilege escalation | PR changes workflow or dependency/script and obtains token | Use `pull_request`, read-only permissions, pinned action versions/SHA, no checkout-persisted token, no untrusted code execution |
| Dependency supply-chain | Compromised parser/npm package | Exact lockfile, Dependabot/Renovate, npm audit, provenance/signatures where available, minimal deps, release review |

### 19.2 Security controls

- Enforce URL and path validation on client and Worker.
- Restrict archive Worker to `GET` and `OPTIONS`, validated path shape, rate/resource caps, origin CORS policy.
- No shell command or package script is constructed from repository data.
- No `eval`, dynamic Function, unsafe deserialization or source execution.
- No source snippets inserted as HTML; use text nodes and sanitized Markdown if needed.
- No tokens in frontend environment variables, local storage, IndexedDB, query params, analytics or logs.
- Do not collect analytics containing repo URL/PR by default; if anonymous aggregate metrics are later added, obtain clear consent and redact repo identity.
- Dependency versions pinned and license inventory committed.
- GHA action pinned to version/SHA in sample; use read-only permissions.
- Reports must not contain raw source file contents by default; evidence uses path, line and hash; excerpts can be loaded locally from snapshot only.
- Browser cache is opt-in/local and clearable.

### 19.3 Future private repository integration

P2 only. Preferred design is GitHub App, not user-submitted long-lived PAT. Request minimal `Contents: read`, `Pull requests: read`, and metadata read. Installation selection is user-consented; short-lived installation tokens held server-side only. OAuth user token alternative only if product flow truly needs user identity; do not put token into SPA persistence. Define webhook verification, state/CSRF, installation suspension/revocation and per-user access model. Do not store private source; analyze ephemeral and delete. A GitHub App is not required for anonymous public repo analysis. A local checkout of a private repository can be analyzed in local CLI mode because the app reads local files; it does not fetch private content from the hosted service. Never use public Worker route to retrieve private content.

### 19.4 Retention and privacy

Hosted Pages serves static assets only. Worker does not retain archives. GitHub API calls go to GitHub from browser (public endpoints); browser receives source into local memory. Browser IndexedDB report cache is local and user-clearable; default behavior should be disabled until user opts in. CLI writes only outputs the user requests; temporary files cleaned on exit. GitHub Actions reports remain in user's repository's Actions artifact retention policy. State this plainly in Privacy/Capabilities screen.

---

## 20. Error handling and reliability

| Error code | Cause | Retry? | User-facing action |
|---|---|---|---|
| `INVALID_REPOSITORY_URL` | Unsupported host/path/URL syntax | No | Enter canonical `https://github.com/owner/repo` |
| `INVALID_PR_NUMBER` | Missing/zero/non-numeric | No | Provide a positive PR number |
| `REPOSITORY_NOT_FOUND_OR_PRIVATE` | 404 from public API | No | Verify URL; only public repositories supported |
| `PR_NOT_FOUND` | No PR for number | No | Check PR number and repo |
| `PR_HEAD_UNAVAILABLE` | Fork deleted/commit unavailable | One metadata refresh only | Try local CLI if commit is available locally, else unavailable |
| `GITHUB_RATE_LIMITED` | 403/429 with rate headers | After reset only | Wait for reset or use authenticated local Git/CLI setup; do not enter token into public UI |
| `GITHUB_API_UNAVAILABLE` | 5xx/network outage | Up to 2 | Retry after short backoff; use CLI later |
| `PR_FILE_LIST_INCOMPLETE` | API cap or patch missing | No for cap; patch can be nonfatal | Report partial; CLI does not bypass GitHub API 3,000-file cap if using API, but local git diff can |
| `ARCHIVE_TOO_LARGE` | Archive exceeds browser limit | No | Use CLI/Action with larger configured local cap |
| `ARCHIVE_INVALID` | Malformed ZIP | No | Reject; never attempt unsafe alternate decompression |
| `ARCHIVE_PATH_REJECTED` | Traversal/absolute/symlink/duplicate path | No | Reject archive and report suspicious input |
| `REPOSITORY_LIMIT_EXCEEDED` | Files/bytes/graph/time exceeds cap | No | Run CLI or repository Action |
| `UNSUPPORTED_LANGUAGE` | Changed source outside supported set | Partial | Show file coverage gap; no unsupported parser claim |
| `PARSER_ERROR` | Bad syntax or grammar error | Partial if file skipped | Show source file and parser diagnostic summary |
| `SYMBOL_MAPPING_UNRESOLVED` | Could not resolve diff to declarations | Partial | Use file-level impact only and mark unknown |
| `OPENAPI_PARSE_FAILED` | Invalid/unsupported schema | Partial | Show contract was not compared; validate spec separately |
| `NO_CONTRACT_FOUND` | No supported OpenAPI spec in indexed paths | Not error | State no spec was found in indexed scope |
| `ANALYSIS_CANCELLED` | User cancel/deadline | No | Allow new run; discard incomplete report unless user exports diagnostics |
| `CACHE_UNAVAILABLE` | IndexedDB quota/security issue | Continue without cache | Show non-blocking warning |
| `REPORT_SERIALIZATION_FAILED` | Schema/serializer failure | One deterministic retry only | Preserve diagnostics; do not show malformed report |
| `WORKER_CRASHED` | Browser worker terminated | One restart if user consents | Suggest smaller repo/CLI if repeat |
| `INTERNAL_ERROR` | Unexpected exception | No automatic repeat | Correlation ID and safe report issue link |

Reliability policies: bounded retries; no blind retry of 4xx; idempotent GET requests; cancel propagates to downloads, parser and graph loops; partial analysis always includes a precise completeness state; no report with unknown/missing source can be labelled complete.

---

## 21. Observability and performance engineering

### 21.1 Structured events

Event fields: `analysisId`, `phase`, `startedAt`, `durationMs`, `status`, `repositoryHost` (only), counts and safe error code. Do not log full `owner/repo`, source text, SHAs unless user explicitly exports local diagnostics, tokens, headers or secrets in hosted logs. Worker logs route class/status/duration; no archive bytes.

Phases: `resolve_pr`, `list_files`, `download_base`, `download_head`, `extract`, `index_base`, `index_head`, `diff`, `graph`, `impact`, `contracts`, `tests`, `risk`, `serialize`. Metrics: bytes fetched, files/entries inspected, supported/unsupported files, parse errors, nodes/edges, impact path count, parser time, graph time, risk/report time, cache hit/miss, GitHub rate remaining, cancellation/error count.

### 21.2 Benchmark suite

Create synthetic and real permissively licensed/public fixtures representing:
- Small: 100–300 source files, 1–3 services, 10 changed files.
- Medium: 800–1,500 source/config files, 5–10 services, 30 changed files.
- Boundary: near 1,500 files/20 MiB selected text/100 changed files.
- Adversarial: deeply nested dirs, high compression ratio, invalid UTF-8, many tiny entries, giant single file, graph cycles, parser errors.

Report median and p95 on a named device/runtime; do not make performance claims until measured. Capture before/after for parser parallelization, import resolution, graph adjacency indexing and report rendering. The Web Worker should never block input animation; progress events should be coarse (phase + counts) to avoid flooding message queue.

### 21.3 Optimizations allowed after baseline

- Parse files concurrently in bounded batches (e.g. 2–4 tasks in browser) rather than uncontrolled Promise fan-out.
- Hash file content once and reuse across base/head.
- Build path/symbol indexes once; avoid repeated linear search.
- Cache immutable parsed results by SHA/content hash and engine version.
- Aggregate graph rendering by service/module and lazily expand details.
- Lazy import Monaco/graph code only on results route.
- Transfer ArrayBuffers to Worker to avoid copies; ensure UI no longer accesses detached buffer.

---

## 22. Comprehensive testing strategy

### 22.1 Test philosophy and fixture corpus

Test deterministic rules at the smallest level, then validate through the full public workflow. Golden fixture repositories must include multi-service Java and TypeScript modules, OpenAPI documents, tests, manifests and controlled changes. Fixture output stores expected nodes/edges/findings/recommendations and is versioned with engine. Use only synthetic or suitably licensed source. A real third-party repository must not be copied into test fixtures without license review.

Recommended tooling: Vitest for unit/integration; fast-check for property tests; Testing Library for React; Playwright for E2E; Node `node:test` if CLI subprocess; actionlint / `act` optional plus GitHub test repository; fuzz malformed archives/parser queries using bounded corpus. CI test layers: lint/typecheck → unit/property → parser golden → engine integration → CLI/Action contract → browser E2E → security/performance smoke.

### 22.2 Required scenario acceptance

- **A — Simple service dependency:** Java service changed; another module imports/dependency-declares it. Must show consumer and source evidence.
- **B — Transitive dependency:** A provider dependency flows to B, B is consumed by C. Reverse traversal yields B and C with distinct path evidence and depth.
- **C — Breaking REST API:** OpenAPI response property removed and consumer source references it. Must show high contract finding + consumer path.
- **D — Event schema:** P2 only. The initial release does not parse AsyncAPI; CT-062/064 assert that event-contract changes are explicitly marked unsupported rather than assigned invented compatibility findings.
- **E — Test association:** changed service plus directly linked integration test. Candidate test is recommended with association rule.
- **F — Missing test evidence:** no discovered candidate; report says no candidate found in indexed scope, not proof of no test.
- **G — Database migration:** P0/P1 detects/classifies migration files and recommends review; it does not claim column-level compatibility. P2 semantic test would check changed columns and application-code associations.
- **H — Unsupported language:** changed Python/Rust/etc. file appears in coverage and `INSUFFICIENT_EVIDENCE` may apply.
- **I — Dynamic dependency:** unresolved reflection/dynamic dispatch creates Unknown/Possible status, never fake Confirmed edge.
- **J — Arbitrary public repo:** previously unknown public repo+PR is actually resolved; base/head SHA and live downloaded bytes feed analyzer; fixture is not used.
- **K — Invalid/inaccessible repo:** errors categorized, app remains usable.
- **L — CLI/web consistency:** identical source+engine/config generates semantically equivalent core report.
- **M — GitHub Action consistency:** same fixture analyzed in Action gives equivalent findings and downloadable artifacts.
- **N — Malicious repo/archive:** path traversal, zip bomb, invalid archive, giant files rejected within limits; no repository code runs.

### 22.3 Test case catalogue

The following are **65 distinct required cases**. Every case should be automated unless marked manual. Test IDs are stable and referenced in the traceability matrix.

| Test ID | Requirement IDs | Name / type / priority | Preconditions + concrete input and steps | Expected result / validation | Automation |
|---|---|---|---|---|---|
| CT-001 | FR-001 | Canonical repo URL / unit / Critical | `https://github.com/acme/orders`; call normalizer | owner=`acme`, repo=`orders`; canonical URL exact | Automated |
| CT-002 | FR-001 | PR URL extraction / unit / High | `https://github.com/acme/orders/pull/142`; parse URL | repo + PR 142 extracted; no second PR input needed | Automated |
| CT-003 | FR-001 | Reject non-GitHub / security / Critical | Supply GitLab URL and SSH URL | `INVALID_REPOSITORY_URL`, no fetch made | Automated |
| CT-004 | FR-001 | Reject embedded credentials/query / security / High | URL with `user:token@github.com` or `?archive=` | Input rejected; token-like text not logged | Automated |
| CT-005 | FR-002 | Resolve immutable SHAs / integration / Critical | Fake GitHub PR response with base/head SHAs | Both values recorded exactly; no branch re-resolution | Automated |
| CT-006 | FR-002 | Closed and merged PR status / integration / Medium | Fixture PR `state=closed`, `merged=true` | Analysis allowed with merged badge | Automated |
| CT-007 | FR-002 | Fork PR with available SHA / integration / High | Head repo differs from base; exact head SHA archive stub | `isFork=true`, base/head from metadata | Automated |
| CT-008 | FR-002 | Missing fork head / failure / High | PR response lacks head repo and archive 404 | `PR_HEAD_UNAVAILABLE`; no substituted commit | Automated |
| CT-009 | FR-003 | Paginate PR file list / integration / Critical | API returns 100, 100, then 5 files | 205 distinct entries; no duplication | Automated |
| CT-010 | FR-003 | Max PR files reached / boundary / High | Stub max 3000 + continuation condition | Completeness partial; limit reason displayed | Automated |
| CT-011 | FR-004 | Fetch base and head archives / integration / Critical | Two deterministic archive streams at distinct SHAs | Both SHA snapshots received; content map matches expected | Automated |
| CT-012 | FR-004 | Archive truncated during stream / failure / High | Stream ends before ZIP central directory | `ARCHIVE_INVALID`; no partial success | Automated |
| CT-013 | FR-004 | Archive traversal path / security / Critical | ZIP entry `../../outside.txt` | Reject entry/archive; no escaped write or path creation | Automated |
| CT-014 | FR-004 | Archive symlink rejection / security / Critical | ZIP includes symlink to `../../etc` | Symlink is rejected/marked; never followed | Automated |
| CT-015 | FR-004 | ZIP bomb ratio / security / Critical | Small compressed stream expands beyond ratio/bytes cap | Extraction stops at cap; `ARCHIVE_TOO_LARGE` | Automated |
| CT-016 | FR-004 | Entry/file count cap / boundary / High | ZIP with 20,001 entries | Abort before parsing; limit reason | Automated |
| CT-017 | FR-004 | LFS pointer and submodule / parser / Medium | Snapshot contains LFS pointer and gitlink | Both marked not hydrated; no false source content | Automated |
| CT-018 | FR-005 | Added/removed/modified classify / unit / Critical | Base/head maps with one each | All three `FileChange` statuses accurate | Automated |
| CT-019 | FR-005 | Rename and move confidence / unit / High | Same content moved and similar but altered file | Exact hash rename confirmed; uncertain move Possible | Automated |
| CT-020 | FR-005 | Binary and unsupported file / unit / Medium | PNG + `.py` modification | Binary and unsupported language counts surfaced | Automated |
| CT-021 | FR-006/008 | Java AST declarations / parser / Critical | Java source includes package/class/interface/method | Qualified names, signatures, source lines correct | Automated |
| CT-022 | FR-006/009 | TypeScript/TSX AST / parser / Critical | TS file with import/type/class/function and JSX | Correct imports/declarations/source ranges | Automated |
| CT-023 | FR-009 | JavaScript dynamic import / parser / High | `import(pathVar)` | Mark unresolved dynamic import; no guessed edge | Automated |
| CT-024 | FR-011 | Local import resolution / graph / Critical | `orders` imports unique local `OrderClient` | One Confirmed `IMPORTS` edge with path/line | Automated |
| CT-025 | FR-011 | Ambiguous Java method overload / graph / High | Two overloads and unresolved runtime receiver | Candidate/Unknown edges; no sole Confirmed target | Automated |
| CT-026 | FR-010/012 | Cycle-safe reverse BFS / graph / High | A↔B and B→C graph, start from C dependency | A/B path deduplicated; traversal terminates; expected incoming dependents returned | Automated |
| CT-027 | FR-012 | Transitive service A→B→C / graph / Critical | A provider, B imports A, C imports B; change A | B and C identified at depth 1 and 2 with path evidence | Automated |
| CT-028 | FR-013 | Maven multi-module discovery / parser / High | `pom.xml` declares two child modules | Module nodes declared, source line attached | Automated |
| CT-029 | FR-013 | Heuristic service boundary / parser / Medium | `services/*` without metadata | Probable service nodes, heuristic label | Automated |
| CT-030 | FR-014 | OpenAPI 3.0/3.1 parse / contract / Critical | YAML and JSON spec for same operation | Canonical operation/schema model equivalent | Automated |
| CT-031 | FR-015 | Removed response property / contract / Critical | Base has `customerId`, head omits | High `OPENAPI-RESPONSE-PROPERTY-REMOVED`, exact evidence | Automated |
| CT-032 | FR-015 | Added required request property / contract / Critical | New required property in request body | Breaking High finding | Automated |
| CT-033 | FR-015 | Optional response property addition / contract / Medium | Add optional response property | Low/compatible note; no false breaking label | Automated |
| CT-034 | FR-015 | Enum removal and addition / contract / High | Remove existing enum + add new enum in separate fixtures | Removal High; addition Medium/Possible | Automated |
| CT-035 | FR-015 | Auth requirement tightened / contract / High | Add security requirement | High compatibility/security finding | Automated |
| CT-036 | FR-014 | External `$ref` unsupported / failure / Medium | Spec references remote URL | Explicit partial/Unknown; no network fetch of ref | Automated |
| CT-037 | FR-016 | Consumer source mapping / integration / Critical | OpenAPI operation + exact generated client reference | Consumer is mapped with source line and confidence | Automated |
| CT-038 | FR-016 | Name-only consumer heuristic / graph / High | Service name matches spec name but no API usage | Possible only; never Confirmed | Automated |
| CT-039 | FR-017 | Java JUnit candidate test / test-discovery / High | `OrderServiceTest` imports changed class | Candidate with direct evidence, recommended | Automated |
| CT-040 | FR-017 | Vitest candidate test / test-discovery / High | `orderClient.spec.ts` imports changed TS module | Candidate with direct edge | Automated |
| CT-041 | FR-017/018 | Missing test evidence / integration / Critical | Change service with no detected tests | Gap message constrained to indexed scope; no claim of no test globally | Automated |
| CT-042 | FR-017 | Coverage SHA mismatch / test-discovery / High | JaCoCo/LCOV metadata for base not head | Coverage not used as head verification | Automated |
| CT-043 | FR-019 | Breaking API risk score / risk / Critical | CT-031 + confirmed consumer + no test | Contributions match rule table; bounded 0–100 | Automated |
| CT-044 | FR-019 | Unknown coverage recommendation / risk / Critical | Changed file unsupported, 40% changed source | `INSUFFICIENT_EVIDENCE`, not Low/Ready | Automated |
| CT-045 | FR-019 | Same input deterministic score / property / High | Run engine twice with same fixture | Equal normalized risk/finding order | Automated |
| CT-046 | FR-020/029 | JSON report schema / report / Critical | Analyze golden scenario and serialize | JSON validates against v1 schema; includes SHAs and limitations | Automated |
| CT-047 | FR-020/029 | Markdown report includes evidence / report / High | Serialize contract fixture | All findings/paths/tests/limitations included; no raw source dump | Automated |
| CT-048 | FR-021 | Graph keyboard alternative / UI / High | Open graph and use keyboard/list navigation | Same selected node/path can be accessed without pointer | Automated + manual screen-reader audit |
| CT-049 | FR-022 | Diff when patch absent / UI / Medium | API file result has no `patch` | File-level changed summary, not blank panel crash | Automated |
| CT-050 | FR-023 | Evidence drawer exact source / UI / High | Select edge with line range | Source path/line/SHA and confidence shown | Automated |
| CT-051 | FR-024 | Offline fixture demo / E2E / Critical | Disable network; click sample | Precomputed result opens; explicit fixture label; no network call | Automated |
| CT-052 | FR-025 | Real unknown public repo + PR / E2E / Critical | Use public repo not in fixture list, within limits | Metadata and two archive SHAs fetched; actual source counts and report change with PR; fixture code path not invoked | Automated against controlled public test repo + manual external repo |
| CT-053 | FR-025 | Private repo anonymous / integration / High | Private repo yields 404 | Friendly public-only message; no auth prompt for nonexistent-looking repo |
| CT-054 | FR-025/031 | Cancel analysis / E2E / High | Start slow fixture download then cancel | Worker terminated, buffers released, state cancelled; no complete report | Automated |
| CT-055 | FR-027 | CLI/web semantic consistency / integration / Critical | Same fixture engine input through Web Worker and Node | Canonical normalized report equal | Automated |
| CT-056 | FR-027 | CLI local base/head / CLI / High | Git fixture repo with two commits | Exact SHAs, report files generated and exit 0 | Automated |
| CT-057 | FR-028 | GitHub Action read-only permissions / security / Critical | Lint sample workflow and inspect token permissions | No write permissions or `pull_request_target`; artifact summary emitted | Automated actionlint + review |
| CT-058 | FR-028 | Action/manual dispatch missing inputs / failure / High | Dispatch workflow with `repository` or `pull_number` absent | Clear validation error; no accidental default-repository/default-branch scan | Automated |
| CT-059 | FR-032 | Rate limit and transient retry / integration / High | Stub 403 rate-limit and 503 network errors | Rate limit not retried; 503 gets bounded retries; reset displayed | Automated |
| CT-060 | FR-004/019/032 | Malicious source / security / Critical | Source file contains prompt injection, script tags and huge nested syntax | Rendered escaped; parser bounded; no code executed; no AI/tool invocation | Automated |
| CT-061 | FR-005 | Migration file detection / integration / High | Add `db/migration/V14__remove_legacy_column.sql` to a PR | File classified as migration; report recommends schema review but makes no semantic compatibility claim | Automated |
| CT-062 | FR-030 | AsyncAPI unsupported disclosure / capability / High | Repository contains `asyncapi.yaml` with a producer/consumer schema change | P0/P1 report marks event contract unsupported/not analyzed; no invented compatibility or consumer result | Automated |
| CT-063 | FR-026 | IndexedDB cache key and clear / integration / High | Run same repo at two SHAs and two engine versions; populate then clear cache | Cache entries are revision/version isolated; clear removes report/index metadata; no source code stored by default | Automated |
| CT-064 | FR-030 | Capability disclosure / UI / High | Open capabilities screen for Java, TypeScript, Python and AsyncAPI | Java/TS supported with boundaries; Python and AsyncAPI marked unsupported for initial release with reason/version | Automated |
| CT-065 | FR-027/028 | Action/CLI/web report parity / integration / Critical | Execute the same controlled public PR fixture through Web Worker, CLI and GitHub Action | Canonical core findings, graph edges and risk recommendation match; environment metadata may differ; Action files and step summary exist | Automated against controlled GitHub test repository |

### 22.4 Additional module test requirements

**Graph algorithms:** property test that every returned reverse impact path follows incoming edges from seed; no repeated node within a simple path; depth bound never exceeded; deterministic path sorting; no hidden Confirmed edge is inferred from Possible. **Diff:** test line shifts, repeated declarations, file rename with modified content, deleted symbol, overload signature change and parser recovery. **Contract:** test type lattice, nullable, required arrays, auth changes, duplicate operation IDs, invalid YAML, local cyclic `$ref`, external refs and OpenAPI version mismatch. **Archive:** fuzz path normalization and ZIP metadata; run decompression bomb fixture with bounded memory. **Worker:** CORS allowlist, invalid owner/repo/SHA, redirect to non-allowlisted host, non-GET, oversized body, upstream outage. **CLI:** help/version/capabilities, cancellation, local path, output overwrite protection, exit codes, config error. **Frontend:** empty/error/progress/cancel/partial states, mobile layout, keyboard controls, download. **Action:** PR, fork PR, synchronize, workflow dispatch, permission boundary, artifact failure and report summary.

### 22.5 Coverage expectations

- Graph traversal and risk engine: ≥85% line and branch coverage target; all rule branches covered by golden tests.
- GitHub input normalizer, archive safety, diff classifier: ≥90% branch coverage target due security/correctness impact.
- Parser extraction adapters: ≥75% line coverage plus fixture coverage by syntax construct; do not use coverage alone as completeness proof.
- Report schema/serializer: ≥90%; round-trip parse and JSON schema validation.
- UI: all primary user journeys and all loading/empty/error/cancel states tested; no hard line-coverage quota for visual components.
- E2E: sample offline workflow, public PR actual-source workflow, limit failure, report downloads, CLI parity and Action parity.

### 22.6 Requirements-to-test traceability

| Requirement | Primary tests | Additional validation |
|---|---|---|
| FR-001 | CT-001–004 | URL fuzz/property tests |
| FR-002 | CT-005–008 | API schema contract tests |
| FR-003 | CT-009–010 | pagination/rate-limit simulation |
| FR-004 | CT-011–017, CT-060 | archive fuzz/security suite |
| FR-005 | CT-018–020, CT-061 | diff golden fixtures and migration detection fixtures |
| FR-006–009 | CT-021–023 | parser golden corpus |
| FR-010–012 | CT-024–027 | graph property tests |
| FR-013 | CT-028–029 | manifest fixtures |
| FR-014–016 | CT-030–038 | contract and consumer mapping golden tests |
| FR-017–018 | CT-039–042 | framework/layout fixtures |
| FR-019 | CT-043–045 | score rule mutation/property tests |
| FR-020, FR-029 | CT-046–047 | JSON schema + Markdown snapshot tests |
| FR-021–023 | CT-048–050 | responsive and accessibility checks |
| FR-024 | CT-051 | no-network browser test |
| FR-025 | CT-052–054 | live controlled repository E2E and rate-limit failure |
| FR-026 | CT-063 | cache-key isolation, eviction/quota/private-browsing and clear behavior |
| FR-027 | CT-055–056, CT-065 | Node/browser/Action parity, install-package smoke |
| FR-028 | CT-057–058, CT-065 | GitHub test repository PR/manual workflow and report parity |
| FR-030 | CT-062, CT-064 | capabilities UI and unsupported event-contract disclosure |
| FR-031 | CT-054 | cancellation under every phase |
| FR-032 | CT-059 | log redaction scan |
| NFR security | CT-003/004/013–017/057/060 | dependency audit, CSP, threat review |
| NFR performance | CT-015/016 + benchmark corpus | named-machine p50/p95 report |
| NFR portability | CT-055/056 | Windows/macOS/Linux CLI matrix |

### 22.7 Deployment smoke tests

After deployment: HTTP 200 on root, hashed assets cacheable, SPA deep link resolves, Worker health version visible, browser CORS preflight passes, sample offline workflow passes, one controlled real public PR passes, graph/diff/contract/test panel interactions work, JSON/Markdown downloads validate, mobile width has no horizontal overflow, no browser console errors, Worker does not log owner/repo or bytes, and CLI + Action release tags match web engine version.

---

## 23. Example end-to-end product walkthroughs

### 23.1 Journey 1 — curated demonstration PR

1. Judge opens ChangeTrace landing page; no signup, token, or API key.
2. Selects “Try a sample” and chooses `microservices-contract-break`.
3. UI loads a bundled fixture report and announces **Precomputed fixture — not a live GitHub scan**. The fixture metadata references a fictional repository and synthetic commit SHAs.
4. Overview reports one changed OpenAPI response property, two impacted components, two candidate tests and one verification gap. The risk recommendation is illustrative.
5. Judge opens graph; selecting `orders-api` highlights path to `billing-client`; edge detail exposes contract source path/line and consumer source evidence.
6. Judge opens contract tab; sees base vs head schema property, compatibility rule and why it is high severity.
7. Tests panel distinguishes a candidate unit test from tests actually executed (none).
8. Risk view lists each contribution and missing evidence; download Markdown/JSON report.
9. Judge clicks “Analyze a public PR” to switch to real path.

No GitHub API or external service is needed for this fixture path; sample is deterministic and must be obviously marked as precomputed.

### 23.2 Journey 2 — actual public GitHub PR

User enters `https://github.com/example-org/example-microservices` and `142`.

1. UI normalizes URL and checks positive PR number.
2. Browser requests public repository and PR metadata from GitHub REST; if public API returns 404, show not found/private ambiguity. If 403 rate-limit, display reset.
3. UI records base/head immutable SHAs, branch refs, PR status and fork metadata. It displays actual SHA values in run details.
4. Browser paginates PR file list (maximum 100/page, GitHub endpoint cap 3,000) and classifies paths.
5. Browser calls ChangeTrace archive Worker for base SHA and head SHA. Worker only resolves the archive URL and streams ZIP response; it does not parse or store repository files.
6. Browser validates ZIPs, enforces byte/entry/path rules, and passes bounded byte arrays to Web Worker.
7. Worker extracts supported source and config, parses Java/TS syntax, builds base/head graph and compares declarations. It reports unsupported files and parser errors.
8. Engine maps actual PR changed files/symbols to graph nodes, traverses reverse dependency paths, parses OpenAPI and discovers candidate tests.
9. Risk engine creates findings and recommendation from evidence and configured weights.
10. UI shows actual repository/PR title, SHAs, change counts, findings and limitations. Report downloads include the actual commit SHAs and engine version.

**If any threshold is exceeded:** the browser stops safely, reports the actual exceeded cap and offers `changetrace analyze --repo ... --pr 142` or an installed GitHub Action. It does not quietly replace live result with fixture content. A sample fallback is displayed only when the user explicitly selects sample scenario.

### 23.3 API calls and compute distinction

Live hosted browser calls GitHub REST directly for metadata/files, the ChangeTrace Worker only for archive streaming, and local Web Worker for parser/graph/risk. There is no hosted `POST /analyze` server, no queue, and no cross-user report store. This boundary is deliberate and central to the free plan.

---

## 24. Illustrative Markdown report output

```markdown
# ChangeTrace impact report

- Repository: `example-org/example-microservices`
- Pull request: #142 — Change order response contract
- Base SHA: `aaaaaaaa…`
- Head SHA: `bbbbbbbb…`
- Engine: `0.1.0` | Schema: `1.0`
- Analysis: **PARTIAL** — Java and TypeScript parsed; 3 unsupported files

## Release recommendation: CAUTION
Risk index: **54/100** (deterministic review heuristic, not failure probability)

## Summary
- Changed files: 4
- Changed symbols: 2
- Potentially affected services: 2
- Contract findings: 1
- Candidate tests: 2
- Tests executed by ChangeTrace: 0

## High findings
### OPENAPI-RESPONSE-PROPERTY-REMOVED — response property removed
- Operation: `GET /orders/{id}`
- Schema: `OrderResponse.customerId`
- Confidence: Confirmed (contract diff); Probable (consumer mapping)
- Evidence: `contracts/orders.yaml` (base/head), `services/billing/.../BillingClient.java:44`
- Recommended action: review consumers and compatibility/deprecation plan; run contract tests in repository CI.

## Candidate tests
- `services/billing/.../BillingClientTest.java` — direct symbol import; Probable association
- `services/orders/.../OrderControllerTest.java` — service/package convention; Possible association

## Verification gaps
- No matching candidate test found for `warehouse-worker` in the indexed scope.
- Tests were not executed by ChangeTrace.

## Limitations
- Spring runtime dependency injection and reflection are not fully resolved.
- 3 files use unsupported languages.
- A detected dependency is static evidence, not a complete runtime call graph.
```

All values and findings above are synthetic examples. Do not present this as a real external PR run.

---

## 25. Contest lifecycle and Codex evidence strategy

The user-provided working rubric is lifecycle 30, Codex fit 25, model/reasoning discipline 20, working result/engineering craft 15, and problem/originality 10. These are participant-supplied weights, not independently verified official criteria. Align engineering evidence to them without making claims that the organizer requires a particular evidence pack.

| Working criterion | Genuine work/evidence to preserve |
|---|---|
| Lifecycle coverage/depth (30) | Problem statement, user interviews/feedback, functional requirements, scope/acceptance, architecture diagrams, ADRs, test strategy, threat model, CI, deployed URL, smoke tests, post-launch feedback/fix |
| Codex capability fit (25) | Repository exploration, plan breakdown, multi-file implementation diffs, parser/graph tasks, test generation/execution, debugging, refactor, deployment workflows and docs; map task→commit→tests |
| Model/reasoning discipline (20) | Per-task model/reasoning setting and why; simple docs/UI vs difficult graph/security tasks; lower effort attempted first when appropriate; escalation based on failed acceptance/complexity; record rework and validation |
| Craft (15) | Clean code, pinned deps, readable errors, responsive accessible UI, deterministic reports, secure archive handling, reproducible demo, benchmark numbers and deployment smoke logs |
| Problem/originality (10) | Explain PR→impact→contracts→tests→evidence chain; competitor differentiation; demonstrate actual data from a non-fixture public PR; communicate non-goals honestly |

### 25.1 Evidence pack structure (recommendation, not official format)

```text
contest-evidence/
  00-overview.md
  01-requirements-and-acceptance.md
  02-architecture-and-adrs/
  03-codex-session-ledger.csv
  04-implementation-plans/
  05-test-results/
  06-debugging-case-studies/
  07-benchmarks/
  08-security-review/
  09-deployment-and-smoke-tests/
  10-post-deployment-improvements/
  11-demo-script-and-screenshots/
```

Session ledger fields: date/time, task ID, objective, relevant files, model selection, reasoning-effort selection, why that setting fit, planned validation, test commands/results, human review/change requests, commit/PR reference, follow-up issue. Keep only visible/approved activity evidence and task summaries; do not publish private user data, credentials, account identifiers or hidden model reasoning. Capture real failures and corrections, not fabricated logs. Benchmark before/after with same fixture/device/settings and preserve raw output.

### 25.2 Suggested engineering demonstrations

- Parser false-positive investigation: failing fixture → AST query inspection → corrected resolver → regression pass.
- Cycle and graph correctness: property-based test detects an infinite traversal/duplicate path → bounded BFS fix → report parity.
- Archive hardening: malicious ZIP fixture fails safely → limit/normalization hardening → security suite pass.
- Web/CLI parity: report difference found → shared engine adapter refactor → same normalized JSON.
- Deploy regression: CORS/archive streaming failure → smoke test and Worker fix → live PR test passes.

These are planned examples only; record actual results after they occur.

---

## 26. Implementation roadmap

Timeboxes are suggestions for a one-month solo contest build. They are not commitments or official contest phases. Every phase is gated by passing tests, not simply elapsed time.

| Phase | Objectives and tasks | Dependencies | Deliverables | Required tests / exit criteria | Risks |
|---|---|---|---|---|---|
| 0. Product foundation | Confirm target users, P0/P1 scope, URL/PR flow, definitions, NFR, ADRs, data contract, wireframes | None | Requirements baseline, ADR-001 hybrid runtime, threat model, repo template plan | Review all FR and acceptance; no unresolved architecture ambiguity | Scope creep; contest deadline unknown |
| 1. Shared domain and fixtures | Package layout, Zod report schemas, fixture repo scenarios, deterministic IDs and clocks | Phase 0 | `AnalysisInput`, `AnalysisReport`, graph types, sample report | Schema validation; offline fixture E2E; report golden tests | Fixture not representative |
| 2. Git diff and snapshot adapters | GitHub URL/PR parsing, REST metadata/files, safe archive extraction, local source abstraction | Phase 1 | GitHub client, archive policy, base/head snapshot loader | CT-001–020; malicious archive suite | Rate limit/archive CORS |
| 3. Analysis kernel | Java/TS parser, file/module graph, symbol extraction, resolver and reverse BFS | Phase 1–2 | Language adapters, graph builder, path evidence | CT-021–029; graph property tests; no false Confirmed edges | Semantic gaps create false positives |
| 4. Contracts | OpenAPI discovery, base/head comparison, consumer mapping | Phase 3 | Contract findings and evidence model | CT-030–038; compatibility golden suite | Spec association ambiguity |
| 5. Verification mapping + risk | JUnit/Vitest discovery, missing evidence, score factors, recommendation | Phase 3–4 | Candidate test list, risk findings | CT-039–045; score deterministic and explainable | Overclaim test coverage |
| 6. Browser UI | Landing/input/progress/results/graph/diff/contracts/tests/risk/reports/accessibility | Phase 1–5 | Complete web workflow + offline sample | CT-048–054; mobile + keyboard/a11y; no main-thread parse | Graph performance / UX complexity |
| 7. CLI and Action | Node runtime adapter, local mode, public PR mode, Action packaging, report artifacts | Phase 1–5 | CLI commands and Action workflow | CT-055–058; same fixture output web/CLI/Action | Runtime/grammar compatibility, GHA permissions |
| 8. Security and performance | Fuzz archives, limit tuning, dependency audit, CSP, rate/backoff, benchmark | Phase 2–7 | Security findings, benchmark report, tuned caps | All security tests; target NFR measured; no arbitrary code execution | Delayed optimization or over-broad caps |
| 9. Deployment | Cloudflare Pages + Worker, GitHub workflows, npm/GitHub release, smoke test | Phase 6–8 | Public URL, tagged CLI/Action release | Deployment checklist all critical pass; real external public PR test | Provider plan/terms change |
| 10. Contest freeze/post-release | Freeze scope, fix highest impact bug, docs, evidence bundle, judge walkthrough, follow-up | Phase 9 | Release tag, report samples, evidence bundle | Clean-machine validation; live sample and fixture both pass | Last-minute feature changes |

### 26.1 Mandatory release gates

- **Gate A — data correctness:** actual base/head SHA resolution; archive ingestion bounded; graph edges have evidence; parser and diff fixtures pass.
- **Gate B — impact usefulness:** direct and transitive dependencies, breaking OpenAPI property, candidate tests, missing evidence and Unknown behavior all have golden tests.
- **Gate C — product experience:** offline sample works; user can paste public repo + PR; supported live repo is actually analyzed; limits/errors are understandable; no fixture masquerades as live.
- **Gate D — distribution:** CLI works on clean machine; Action runs on test repo; semantic report parity passes.
- **Gate E — ship:** deployed Pages URL and Worker verified; one public non-fixture PR validated; JSON/MD downloads parse; security suite passes; release docs/evidence link to same tag/commit.

Do not start P2/P3 work until A–E pass. If delivery time is constrained, prioritize live public repo ingestion + Java/TS import graph + direct impact + OpenAPI rule + tests + transparent risk over extra languages or a richer graph animation.

---

## 27. Risks, assumptions and open decisions

| Item | Status | Resolution / owner action |
|---|---|---|
| Participant-provided judging weights | Participant-supplied | Use as planning lens; check contest portal for official rubric |
| Evidence Pack required structure | Unverified publicly in prior research | Follow compact recommendation; inspect invite/portal |
| Public anonymous GitHub analysis | Verified API availability, rate limit applies | Implement bounded REST/archives and rate-limit UX |
| Archive CORS via Worker | Proposed architecture; implementation validation required | Validate redirect, browser CORS and streaming in deployed Worker |
| Browser archive size/file caps | Proposed | Benchmark on target desktop/mobile and tune before public promise |
| Tree-sitter semantic accuracy | Verified parser role, custom resolver proposed | Golden tests per grammar; label static evidence and unknowns |
| Java framework dependency mapping | Inferred and partial | Support small explicit convention set; no complete Spring graph claim |
| OpenAPI spec-provider mapping | Proposed | Explicit config first, path-based inference second |
| Static Worker streaming limits | Verified at platform doc level | Test runtime/redirect/header behavior; no parsing in Worker |
| CLI npm publishing and Action marketplace metadata | Proposed | Check package name and publisher account before release |
| Free provider terms | Time-sensitive | Recheck official pages immediately before deploy; no guarantee indefinitely |
| Private repo access | P2 | Separate security ADR and app review |
| Event and DB migration semantics | P2 | Excluded from core release; unsupported/partial disclosures |

---

## 28. Acceptance criteria for implementation handoff

Implementation is acceptable for contest release only when all conditions below hold:

1. A judge can load the static application without signup or an API key and use the bundled fixture offline.
2. Fixture mode is prominently labelled precomputed and never confused with live analysis.
3. Live mode accepts public `github.com` repository URL and PR number and resolves actual PR metadata/base/head SHAs.
4. For a public repository within published limits, the app retrieves actual base and head snapshots and derives the graph/report from them.
5. If any file/archive/graph/runtime limit is exceeded, the app reports the exact limit and gives CLI/Action alternatives; it never fabricates completeness.
6. Java and TypeScript/JavaScript support is bounded and versioned; unsupported files are disclosed.
7. Each key graph edge and finding has source evidence, detector and confidence.
8. Overview coverage text remains within its card at desktop and narrow widths; full truncation/limitation details remain available without flooding the summary.
9. Impact graph shows only complete report-backed paths with non-UNKNOWN edges; unresolved items are disclosed outside the canvas, and the no-path state does not claim that no consumers exist.
10. Each Changes disclosure renders its patch inline; the first file starts expanded and opening another closes the previous file.
11. Evidence cards link only through report evidence IDs, preserve full IDs/SHAs in copyable details, and do not add source excerpts.
12. OpenAPI breaking-change tests pass for removed response property and required request property; unsupported external refs are visible.
13. Candidate tests are not called executed; missing tests is phrased as missing discovered evidence in indexed scope.
14. Risk score displays factors and caveat; it is not described as failure probability.
15. JSON and Markdown reports contain immutable SHAs, versions, completeness, findings, evidence and limitations.
16. CLI and GitHub Action invoke the shared engine and pass report parity tests.
17. Hosted service never executes source/build/test scripts from submitted repositories.
18. Archive, SSRF, token, CORS, XSS and quota controls pass their tests.
19. ≥40 distinct meaningful test cases are automated; this design provides 60 concrete cases plus property/security/performance suites.
20. Deployment has a live URL and a tagged runnable CLI/action release; smoke tests are recorded.

---

## 29. References and research notes

Research date: **5 December 2026**. Provider and library capabilities may change; recheck before implementation/release. Official references are preferred. The previous contest shortlist is the supplied research source and distinguishes publicly confirmed program details from participant-supplied rubric and unknown form requirements.

### Contest and Codex

- [GeeksforGeeks × OpenAI — Build with Codex](https://www.geeksforgeeks.org/build-with-codex) — official event page reviewed in the supplied research, including broad build/deployment journey, audience, live session and FAQ. The five weighted criteria and submission field details remain participant-supplied or unverified as described in §1.7.
- [OpenAI Developers — Codex](https://developers.openai.com/learn/codex) — Codex learning and capability resources.
- [OpenAI Developers — Custom Code Review rules for Codex](https://developers.openai.com/blog/custom-code-review-rules-for-codex) — repository `AGENTS.md` rules and code-review integration article (20 July 2026).

### GitHub

- [REST API rate limits](https://docs.github.com/en/rest/using-the-rest-api/rate-limits-for-the-rest-api) — anonymous/authenticated limits and handling.
- [REST API versions](https://docs.github.com/en/rest/about-the-rest-api/api-versions) — use the currently supported `2026-03-10` API version in the `X-GitHub-Api-Version` header (verified 5 Dec 2026).
- [REST API pull requests](https://docs.github.com/en/rest/pulls/pulls) — PR metadata and PR files; file list limit of 3,000.
- [REST API Git Trees](https://docs.github.com/en/rest/git/trees) — recursive tree/truncation limits.
- [REST API repository contents / archives](https://docs.github.com/en/rest/repos/contents) — source archive and content retrieval.
- [GitHub REST CORS and JSONP](https://docs.github.com/en/rest/using-the-rest-api/using-cors-and-jsonp-to-make-requests) — browser-origin support.
- [Trigger workflows](https://docs.github.com/en/actions/how-tos/write-workflows/choose-when-workflows-run/trigger-a-workflow) — `workflow_dispatch` requirements.
- [Actions workflows REST API](https://docs.github.com/en/rest/actions/workflows) — authorized workflow dispatch.
- [GitHub Actions product billing](https://docs.github.com/en/billing/concepts/product-billing/github-actions) and [Actions limits](https://docs.github.com/en/actions/reference/limits) — runner billing and time constraints.
- [Action metadata syntax](https://docs.github.com/en/actions/reference/workflows-and-actions/metadata-syntax) — action.yml structure and `runs.using: node24`.

### Language and libraries

- [Tree-sitter](https://tree-sitter.github.io/tree-sitter/) and [Tree-sitter repository](https://github.com/tree-sitter/tree-sitter) — incremental parsing and parser architecture.
- [web-tree-sitter WASM binding](https://github.com/tree-sitter/tree-sitter/tree/master/lib/binding_web) — browser/WASM runtime.
- [Tree-sitter Java grammar](https://github.com/tree-sitter/tree-sitter-java) and [TypeScript grammar](https://github.com/tree-sitter/tree-sitter-typescript) — supported syntax trees/grammar repos.
- [React](https://react.dev/blog) — React release information.
- [React Flow / @xyflow](https://github.com/xyflow/xyflow) — graph component.
- [Monaco Editor](https://github.com/microsoft/monaco-editor) — code/diff editor.
- [fflate](https://github.com/101arrowz/fflate) — ZIP library.
- [Node.js release schedule](https://nodejs.org/en/about/previous-releases) and [Node 24 LTS 24.23.0 release](https://nodejs.org/en/blog/release/v24.23.0) — Node 24 current LTS reference.
- [pnpm installation and compatibility](https://pnpm.io/installation) — Node version support.

### Research method

All numeric performance thresholds, graph weights, browser repository caps, risk points, cache bounds, and confidence rules labelled Proposed are design defaults requiring implementation validation. They are not provider-imposed limits unless explicitly identified as such. External links are documentation sources, not proof that every selected library feature is implemented in ChangeTrace.

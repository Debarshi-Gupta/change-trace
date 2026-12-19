# Prompt 10 — Define the LLD and deployment plan

## Record metadata

- **Date:** 2026-12-06
- **Commit:** #9
- **Implementation environment:** Existing local ChangeTrace workspace
- **Project:** ChangeTrace
- **Repository:** [https://github.com/Debarshi-Gupta/change-trace](https://github.com/Debarshi-Gupta/change-trace)

## User prompt text

## 1. Mission

Establish a comprehensive, implementation-ready technical specification for ChangeTrace and a separate, thoroughly researched plan for deploying and distributing the product with a target recurring operating cost of ₹0/month.

This is primarily a documentation and architecture-definition task.

Do not implement application functionality as part of this task.

The repository has already undergone substantial engineering work. The objective is to consolidate the product's intended architecture, feature scope, requirements, interface contracts, security boundaries, testing expectations and deployment strategy into two authoritative documents.

The resulting documentation must be sufficiently detailed that another Codex session or engineer can implement the product without repeatedly making fundamental architectural decisions.

Produce two substantial documents:

1. `docs/changetrace-lld.md`
2. `docs/changetrace-free-deployment-plan.md`

The LLD is the authoritative product and engineering specification.

The deployment plan is subordinate to the LLD and describes how the specified architecture can eventually be hosted and distributed using free-tier services.

The documentation must be internally consistent, technically implementable, evidence-based and explicit about proposed versus verified decisions.

---

## 2. Repository reconnaissance and source material

Before writing the documents, inspect the existing repository and all relevant project context.

Review:

- Root `README.md`.
- `AGENTS.md`.
- Existing monorepo structure.
- Package manifests and dependency versions.
- Existing parser architecture.
- Shared contracts and analysis engine.
- Browser runtime and Worker.
- GitHub API client.
- Node runtime and CLI.
- GitHub Action.
- Reporting package.
- Frontend implementation.
- Existing sample fixtures.
- Existing tests and acceptance evidence.
- `docs/codex-evidence-pack/`.
- Previous architecture decisions and implementation limitations.

Also review the existing research material supplied for the ChangeTrace project, especially:

- Product problem and differentiator.
- Target users.
- Competitor analysis.
- Contest expectations.
- Deployment requirements.
- Free hosting/provider research.
- User-provided evaluation rubric.

### Important architectural rule

The selected parsing architecture is Tree-sitter WASM.

Do not replace it with JavaParser, the TypeScript Compiler API or a compiler-based semantic analysis architecture.

The product must maintain one shared deterministic TypeScript analysis engine.

The browser, Node CLI and GitHub Action must reuse that engine.

Do not design independent analysis implementations for each runtime.

### Evidence discipline

Classify important design statements as:

- VERIFIED: confirmed using official documentation or observable repository evidence.
- INFERRED: derived technical conclusion.
- PROPOSED: initial design choice requiring validation.
- UNVERIFIED: not established by available evidence.
- IMPLEMENTATION VALIDATION REQUIRED: must be tested in the actual repository before claiming support.

Do not confuse planned functionality with implemented functionality.

The LLD must define the intended product, not falsely claim that every requirement is already implemented.

---

## 3. Core product definition

Define ChangeTrace as:

**A PR-centered change-impact and release-confidence workbench for multi-service repositories.**

The fundamental workflow must be:

```text
GitHub Pull Request
        |
        v
Resolve Immutable Base / Head SHAs
        |
        v
Download Actual Repository Snapshots
        |
        v
Identify Changed Files and Symbols
        |
        v
Parse Supported Source Languages
        |
        v
Build Evidence-Bearing Dependency Graph
        |
        v
Trace Reverse Dependencies
        |
        v
Analyze API Contracts
        |
        v
Discover Candidate Tests
        |
        v
Identify Verification Gaps
        |
        v
Calculate Explainable Risk
        |
        v
Generate JSON / Markdown Reports
        |
        v
Interactive Release-Review Experience
```

### 3.1 Product differentiator

The central differentiator is the ability to connect an actual proposed code change to:

- Changed files and symbols.
- Affected modules and services.
- Downstream source consumers.
- API contract compatibility findings.
- Candidate verification tests.
- Missing verification evidence.
- Explainable risk contributions.
- Evidence-backed review recommendations.

The product must not make claims such as:

- Complete runtime blast-radius analysis.
- Guaranteed release safety.
- Full compiler-level semantic resolution.
- Automatic verification of application behavior.
- Complete support for every programming language.

The graph is a bounded static-analysis graph, not a complete runtime call graph.

### 3.2 Goals

Document these product goals:

1. Analyze actual public GitHub PRs.
2. Support Java and TypeScript/JavaScript syntax-aware analysis.
3. Produce evidence-backed graph relationships.
4. Identify downstream impacts.
5. Detect an initial set of breaking OpenAPI changes.
6. Associate contracts with possible source consumers.
7. Identify candidate tests.
8. Report verification gaps conservatively.
9. Generate explainable deterministic risk.
10. Export reproducible JSON and Markdown.
11. Reuse a shared engine across browser, CLI and GitHub Action.
12. Provide a deterministic offline demo.
13. Avoid paid hosting, paid inference and persistent backend infrastructure.

Document non-goals and future capabilities separately.

---

## 4. Authoritative Low-Level Design

Create:

`docs/changetrace-lld.md`

Document metadata:

- Version: 1.0 (design baseline).
- Research/design date: 5 December 2026.
- Status: Implementation specification.
- Companion: `changetrace-free-deployment-plan.md`.

The document should provide product, module, interface, data, workflow, security, testing and delivery-level specifications.

Use Mermaid diagrams, TypeScript interfaces, YAML configuration examples, tables, concrete examples and acceptance criteria wherever they improve implementation clarity.

### 4.1 Product scope and prioritization

Organize the complete feature set using P0, P1, P2 and P3.

**P0 — Essential release functionality**

- Repository URL and PR input.
- GitHub PR metadata and immutable SHA resolution.
- Base/head snapshot retrieval.
- Changed-file processing.
- Browser Web Worker analysis.
- Java parsing.
- TypeScript/JavaScript parsing.
- File/module dependency graph.
- Bounded symbol resolution.
- Reverse-impact traversal.
- Service/module discovery.
- Deterministic risk assessment.
- Interactive graph and findings UI.
- JSON and Markdown reporting.
- Offline deterministic samples.

**P1 — Important release functionality**

- OpenAPI 3.0/3.1 support.
- Contract compatibility detection.
- API consumer mapping.
- JUnit/Vitest test discovery.
- Verification gaps.
- CLI.
- GitHub Action.
- Browser caching.
- Additional reporting evidence.

**P2 — Future capabilities**

- CODEOWNERS ownership mapping.
- AsyncAPI/event contracts.
- SQL/Flyway/Liquibase semantic analysis.
- Enhanced test and coverage mapping.
- Historical change analysis.
- Incremental indexing.
- Optional AI-generated explanations with strict evidence boundaries.
- Private repository access through a secure GitHub App.

**P3 — Longer-term capabilities**

- Runtime tracing.
- OpenTelemetry integration.
- Additional languages and bytecode analysis.
- Dynamic call-graph capabilities.
- Multi-repository organization-wide graphs.

Keep automated code modifications, test execution and deployment outside the product's advisory scope.

### 4.2 Functional requirements FR-001–FR-034

Define exactly 34 functional requirements.

Each requirement must independently specify:

- ID and name.
- Priority.
- Input.
- Processing.
- Output.
- Validation and error cases.
- Dependencies.
- Acceptance criteria.

Cover the following functional areas:

1. Repository input and URL normalization.
2. PR metadata retrieval.
3. Changed-file retrieval and pagination.
4. Immutable base/head snapshot retrieval.
5. File inventory and ignore rules.
6. Configuration loading.
7. Repository/module/service discovery.
8. Java source parsing.
9. TypeScript/JavaScript source parsing.
10. Symbol extraction.
11. Dependency graph creation.
12. Reverse-impact traversal.
13. OpenAPI discovery.
14. OpenAPI parsing.
15. OpenAPI compatibility comparison.
16. Contract consumer mapping.
17. Test discovery.
18. Verification-gap identification.
19. Risk calculation.
20. JSON/Markdown report generation.
21. Interactive graph.
22. Diff viewer.
23. Findings/test review interface.
24. Offline sample scenarios.
25. Live public PR analysis.
26. Browser IndexedDB cache.
27. CLI.
28. GitHub Action.
29. Report export/download.
30. Capability disclosure and unsupported contract reporting.
31. Cancellation.
32. Diagnostics and error handling.
33. Optional private GitHub access.
34. Optional runtime evidence.

Ensure the FR mappings remain stable throughout the entire document.

### 4.3 Non-functional requirements

Define proposed performance, capacity, reliability, accessibility, compatibility, privacy and security requirements.

Include initial browser limits:

| Resource | Proposed baseline |
|---|---:|
| Compressed archive per commit | 15 MiB |
| ZIP entries | 20,000 |
| Selected source/config/spec files | 1,500 |
| Selected text per snapshot | 20 MiB |
| Individual source file | 512 KiB |
| Graph nodes | 15,000 |
| Graph edges | 60,000 |
| Default impact depth | 5 |
| Maximum impact depth | 10 |
| Browser changed files | 100 |
| Live analysis target | 90 seconds |
| Hard client timeout | 150 seconds |

Clearly label these as proposed limits requiring benchmark and adversarial-fixture validation.

A partial analysis must explicitly report its limitations.

Never label an analysis complete when a repository snapshot or changed-file inventory has been truncated.

### 4.4 Architecture and runtime boundaries

Use a hybrid static-first architecture.

```mermaid
flowchart TB
    User --> Pages[Cloudflare Pages]
    Pages --> UI[React Application]
    UI --> GH[GitHub REST API]
    UI --> Worker[Archive Streaming Worker]
    Worker --> Archive[GitHub Archive Endpoint]
    UI --> BW[Browser Web Worker]
    BW --> Engine[Shared TypeScript Engine]
    Engine --> Report[JSON / Markdown]
    CLI[Node 24 CLI] --> Engine
    Action[GitHub Action] --> Engine
    Sample[Bundled Offline Fixture] --> UI
```

Define these components and responsibilities:

**React application**

- Input and validation.
- Progress.
- Sample selection.
- Live results.
- Graph.
- Diff.
- Evidence.
- Contracts.
- Candidate tests.
- Reports.

**Browser Web Worker**

- Archive extraction.
- Parsing.
- Indexing.
- Graph creation.
- Contract/test analysis.
- Risk calculation.
- Cancellation.
- Progress reporting.

**Shared TypeScript analysis engine**

- Input normalization.
- Diff classification.
- Parsing adapters.
- Repository indexing.
- Graph construction.
- Contract compatibility.
- Test discovery.
- Risk calculation.
- Report serialization.

**Cloudflare Worker**

Only acts as a constrained GitHub archive-streaming proxy.

It must not:

- Decompress repositories.
- Parse source.
- Execute code.
- Persist archives.
- Store reports.
- Run analysis.
- Host a job queue.

**Node CLI and GitHub Action**

Reuse the exact shared engine.

Runtime-specific adapters may differ, but core analysis must remain equivalent.

### 4.5 Technology stack

Document the chosen technologies, alternatives and rationale.

Include:

| Layer | Technology |
|---|---|
| Frontend | React 19, TypeScript, Vite |
| Styling | Tailwind CSS, shadcn/ui |
| Graph | `@xyflow/react` |
| Diff | Monaco Editor, with lazy loading |
| Parsing | Tree-sitter WASM |
| Java grammar | Tree-sitter Java |
| TypeScript/JavaScript grammar | Corresponding Tree-sitter grammars |
| Archive | fflate |
| Validation | Zod |
| API | Native fetch |
| Shared engine | TypeScript |
| Browser concurrency | Web Workers |
| Local execution | Node.js 24 |
| Package management | pnpm |
| Browser tests | Playwright |
| Edge streaming | Cloudflare Workers |
| Static hosting | Cloudflare Pages |

Do not introduce a backend framework merely because it is conventional for full-stack applications.

### 4.6 Input and GitHub ingestion

Specify:

- Accepted GitHub URL formats.
- Repository normalization.
- PR number validation.
- Open/closed/merged states.
- Base/head repository resolution.
- Fork PR handling.
- Exact immutable SHA validation.
- Changed-file pagination.
- GitHub API rate limits.
- Retry policy.
- Archive retrieval.
- Error classifications.

A missing or inaccessible fork head must never be substituted with a merge commit, base SHA or guessed branch.

### 4.7 Archive security

Provide an explicit ZIP ingestion policy.

Cover:

- Absolute paths.
- Drive prefixes.
- Traversal.
- Duplicate normalized paths.
- Unicode path edge cases.
- Symlinks and hardlinks.
- Oversized archive entries.
- Compression ratios.
- Cumulative expanded bytes.
- Invalid UTF-8.
- Binary files.
- Git LFS pointers.
- Submodules.
- Generated files.
- Ignored paths.

No extracted source or repository script may be executed.

### 4.8 Parsing and dependency graph

Define the supported Tree-sitter extraction scope.

Java:

- Packages/imports.
- Classes/interfaces/enums/records.
- Methods and constructors.
- Fields.
- Modifiers.
- Inheritance and interfaces.
- Annotations.
- Calls.
- Object creation.
- Type references.

TypeScript/JavaScript:

- Imports and exports.
- Type-only imports.
- Aliases.
- Classes/interfaces.
- Functions and methods.
- Calls.
- Dynamic imports.
- Supported JSX relationships.

Define stable symbol identity using language, qualified parent, declaration kind, name and signature.

Define graph edge directions and semantics.

Include:

```text
CONTAINS
IMPORTS
CALLS
EXTENDS
IMPLEMENTS
INJECTS
EXPOSES
CONSUMES
PRODUCES
SUBSCRIBES
TESTS
DEPENDS_ON
```

P2 event relationships must remain deferred.

Define confidence levels:

```text
CONFIRMED
PROBABLE
POSSIBLE
UNKNOWN
```

Every important relationship must retain evidence, detector, rule version and limitations.

Name similarity and directory proximity must never establish a Confirmed relationship.

### 4.9 Contract analysis

Specify OpenAPI 3.0 and 3.1 parsing using YAML and JSON.

Cover:

- Operations and operation IDs.
- HTTP methods and routes.
- Request and response schemas.
- Requiredness.
- Nullable properties.
- Enums.
- Authentication/security.
- Local `$ref` handling.
- External references.
- Consumer mapping.
- Compatibility findings.
- Evidence and confidence.

Do not fetch external references.

Do not extend P0/P1 into full AsyncAPI semantic analysis.

### 4.10 Migration analysis

P0/P1 should detect and classify database migration files.

Support detection of:

- Flyway.
- Liquibase.
- SQL migration directories.
- Relevant declarative migration files.

Create a `DATABASE_MIGRATION_CHANGED` classification and review recommendation.

Do not claim semantic database compatibility in the initial release.

### 4.11 Testing and verification evidence

Define conservative candidate discovery:

- Java JUnit.
- TypeScript Jest/Vitest.
- Integration-test conventions.
- Explicit configuration mappings.
- Direct import/reference evidence.
- Package/path conventions.
- Test confidence.

Keep these concepts separate:

```text
candidateTests
recommendedTests
testsExecuted
testResults
coverageEvidence
verificationGaps
```

ChangeTrace must not execute repository tests or package scripts.

A missing candidate must be worded as:

"No matching test found in the indexed scope."

Do not claim that no tests exist globally.

### 4.12 Risk model

Define deterministic 0–100 risk accumulation.

Document the initial proposed factors and weights:

| Risk factor | Proposed contribution |
|---|---:|
| High confirmed breaking API | +25, capped at +40 |
| High probable contract break | +15, capped at +25 |
| Confirmed affected consumer | +4 each, capped at +16 |
| Probable affected consumer | +2 each, capped at +8 |
| Impact depth greater than 2 | +4 |
| No candidate tests | +10 per impacted service, capped at +20 |
| Candidate tests without execution/coverage evidence | +2 per service, capped at +6 |
| Destructive migration | +20, P2 |
| Deployment/configuration change | +5 |
| Large intersecting unsupported scope | +8 to +15 |
| Parser/graph errors on changed file | +10 |
| Verified changed-line coverage | Proposed deduction of 3–5, capped at 10 |

These weights are proposed design baselines, not statistically calibrated probabilities.

Define recommendation categories and precedence.

Unsupported evidence must be capable of overriding an apparently reassuring numerical score.

Retain the explicit caveat that risk is a deterministic review heuristic, not a calibrated failure probability or release-safety guarantee.

### 4.13 Frontend specification

Specify:

- Landing/input.
- Sample selector.
- Analysis progress.
- Cancellation.
- Results dashboard.
- Impact graph.
- Evidence drawer.
- Diff viewer.
- Findings.
- Contract changes.
- Candidate tests.
- Verification gaps.
- Risk details.
- Report downloads.
- Capability disclosure.

Define graph selection, path highlighting, filters, search, expand/collapse, keyboard accessibility and large-graph behavior.

Use WCAG 2.2 AA as the accessibility target.

Specify responsive behavior at the mobile breakpoint and desktop inspection layouts.

### 4.14 Shared data model and APIs

Include detailed TypeScript contracts for:

- RepositoryRef.
- PullRequestMeta.
- SnapshotFile.
- Snapshot.
- FileChange.
- GraphNode.
- GraphEdge.
- ImpactPath.
- EvidenceRef.
- ContractFinding.
- TestCandidate.
- VerificationGap.
- RiskFinding.
- AnalysisReport.

Document API error envelopes, correlation IDs, retryability and safe error messages.

Explicitly state that there is no general hosted analysis REST API in P0/P1.

### 4.15 CLI and GitHub Action

Specify a complete CLI command surface.

Include:

```bash
changetrace analyze --repo https://github.com/example-org/example --pr 142

changetrace analyze --local . --base origin/main --head HEAD

changetrace analyze --repo https://github.com/example-org/example \
  --pr 142 --format json,md --out ./changetrace-report

changetrace config validate --file .changetrace.yml

changetrace capabilities
```

Define flags, validation, outputs and exit codes.

Specify:

- Node 24 Action.
- `pull_request` event.
- Read-only permissions.
- Fork-head resolution.
- Manual dispatch inputs.
- Report files.
- Workflow summary.
- Artifact upload through the consuming workflow.
- No PR comments or write permissions.

Document strict equivalence requirements between browser, CLI and Action.

### 4.16 Configuration

Define `.changetrace.yml`.

Cover:

- Service roots.
- Module roots.
- Languages.
- API specifications.
- Provider mappings.
- Consumer mappings.
- Test mappings.
- Ignore paths.
- Maximum impact depth.
- Graph behavior.
- Source/file limits.

Configuration must be declarative.

Never allow embedded JavaScript, arbitrary commands, shell execution, external file retrieval or package installation.

### 4.17 Security and threat model

Define threat actors and relevant assets.

Cover:

- Malicious source.
- ZIP attacks.
- SSRF.
- Redirect manipulation.
- Resource exhaustion.
- GitHub API abuse.
- Credential leakage.
- Unauthorized private repository access.
- Cross-user data exposure.
- Temporary source exposure.
- XSS.
- Prompt injection for any future AI component.
- GitHub Action privilege escalation.

Include explicit mitigations and residual risks.

### 4.18 Testing and acceptance requirements

Create exactly 65 stable acceptance test cases:

```text
CT-001 through CT-065
```

Each test must define:

- ID.
- Functional requirement.
- Test name.
- Test type.
- Priority.
- Preconditions.
- Concrete input.
- Execution steps.
- Expected behavior.
- Validation.
- Automation classification.

Cover:

- URL parsing.
- GitHub metadata.
- File pagination.
- Base/head snapshots.
- Archive security.
- Java parsing.
- TypeScript parsing.
- Graph correctness.
- Reverse impact.
- OpenAPI compatibility.
- Consumer mapping.
- JUnit/Vitest.
- Verification gaps.
- Risk.
- Reporting.
- UI interactions.
- Offline sample.
- Live unknown public PR.
- Invalid/private repository behavior.
- Cancellation.
- CLI/web parity.
- GitHub Action permissions.
- Rate limiting.
- Malicious source.
- Migration classification.
- AsyncAPI unsupported disclosure.
- Coverage.
- Caching.
- Capability disclosure.
- Three-runtime parity.

Also define graph property tests, diff fixtures, contract golden tests and archive security fuzzing.

### 4.19 Traceability and roadmap

Add an FR-to-CT traceability matrix.

Define implementation phases, dependencies, deliverables, validation gates and major risks.

Prioritize coherent vertical slices instead of superficial feature breadth.

Clearly distinguish P0/P1 release requirements from deferred P2/P3 work.

---

## 5. Free Deployment and Distribution Plan

Create:

`docs/changetrace-free-deployment-plan.md`

Document metadata:

- Version: 1.0.
- Verification date: 5 December 2026.
- Target recurring operating cost: ₹0/month for normal contest demonstration usage.
- Companion: `changetrace-lld.md`.

This document must translate the architecture into an actionable deployment and release plan.

Research the providers' official documentation and distinguish current verified free-tier allowances from estimates and assumptions.

Use the 5 December 2026 historical design date for the initial snapshot.

Do not describe free-tier limits as permanent guarantees. Include a requirement to reverify them before actual deployment.

### 5.1 Deployment architecture

Select:

**Cloudflare Pages** for static React/Vite hosting.

**One Cloudflare Worker** for constrained public GitHub archive streaming.

**Browser Web Worker** for live public PR analysis.

**Node 24 CLI** for larger local/public repository analysis.

**Repository-installed GitHub Action** for repeatable CI analysis.

Use this model:

```text
Cloudflare Pages
    |
    v
React Frontend
    |
    +---- GitHub REST API
    |
    +---- Archive Streaming Worker
    |            |
    |            v
    |       GitHub Archives
    |
    v
Browser Web Worker
    |
    v
Shared TypeScript Engine
    |
    v
JSON / Markdown Reports


Node CLI ------------------+
                           |
GitHub Action -------------+
                           |
                           v
                    Shared Engine
```

There must be no hosted repository-analysis server.

### 5.2 Strict cost architecture

Do not require:

- PostgreSQL.
- Supabase.
- Neon.
- Redis.
- Cloudflare D1.
- Cloudflare R2.
- Durable Objects.
- A job queue.
- Object storage.
- Paid LLM APIs.

Browser processing uses the user's own device.

Reports remain in local downloads or opt-in browser storage.

Action artifacts remain within GitHub.

The Worker is stateless and streams public archives.

The expected monthly operating cost should be ₹0 within the verified free-tier assumptions.

Do not silently introduce paid resources or automatic billing.

### 5.3 Provider research

Compare relevant providers across:

**Static hosting**

- Cloudflare Pages.
- Vercel Hobby.
- Netlify Free.
- GitHub Pages.

**Edge compute**

- Cloudflare Workers.

**CI/analysis execution**

- GitHub Actions.
- Local Node CLI.
- Relevant alternatives where useful.

**Database/storage options**

- Supabase.
- Neon.
- Cloudflare D1.
- Cloudflare R2.
- IndexedDB/local filesystem.

Include:

- Free-tier allowances.
- Build limits.
- Execution limits.
- Memory constraints.
- Bandwidth/request limits.
- Storage limits.
- Eligibility restrictions.
- Pausing/sleep behavior.
- Billing risks.
- Product fit.
- Reasons for selection or rejection.
- Official source URLs.

Select providers based on actual architectural necessity, not simply the largest free quota.

### 5.4 Browser resource limits

Define a browser-first operating envelope.

Use initial proposed limits:

- 15 MiB compressed archive per commit.
- 20,000 entries.
- 1,500 supported source/config/spec files.
- 20 MiB selected text per snapshot.
- 512 KiB per source file.
- 15,000 nodes.
- 60,000 edges.
- 5 default impact depth, 10 maximum.
- 90-second analysis target.
- 150-second hard browser deadline.

Clearly distinguish browser and local CLI limits.

When limits are exceeded:

- Do not silently truncate and claim completion.
- Show the measured limit and configured cap.
- Report unsupported/skipped areas.
- Direct the user to CLI or Action fallback.

### 5.5 Privacy and caching

Document:

- Browser memory processing.
- Optional IndexedDB.
- Opt-in default-off caching.
- Proposed seven-day TTL and ten-report limit.
- No persistent raw source by default.
- No source content in analytics.
- No shared hosted result cache.
- Local CLI private temporary directories and cleanup.
- GitHub artifact access and retention.

Explain precisely what is cached and where.

### 5.6 Abuse prevention and failure modes

Cover:

- Archive route owner/repository/SHA validation.
- Strict GitHub host allowlisting.
- Redirect limits.
- CORS origin allowlisting.
- Per-tab analysis lock.
- Cancellation.
- Request budgets.
- Backoff.
- GitHub rate-limit messages.
- Optional future Turnstile protection.
- Emergency disabling of live archive retrieval.

Provide a failure behavior table for:

- Invalid input.
- Private/inaccessible repository.
- API quota exhausted.
- Deleted fork head.
- Oversized archive.
- Worker outage.
- Browser timeout.
- Unsupported language.
- Parser crash.

The offline sample must remain functional even when live analysis is unavailable.

---

## 6. Step-by-step future deployment instructions

The deployment plan must be practical enough to follow manually after implementation is complete.

**Do not actually perform deployment as part of this documentation task.**

### Step 1 — Prerequisites

Document:

- GitHub account.
- Public repository.
- Cloudflare Free account.
- Node 24.
- Pinned pnpm version.
- Git.
- Wrangler.
- Controlled public test repository.

Include tool-version verification commands.

### Step 2 — Static web hosting

Specify:

- Vite build command.
- Expected output `apps/web/dist`.
- Cloudflare Pages configuration.
- SPA fallback.
- Environment variables.
- Static asset behavior.
- Headers and security requirements.

Include a GitHub Pages or Netlify fallback.

### Step 3 — Environment configuration

Create an example `.env.example` with harmless placeholders.

Specify:

- Application name/version.
- Archive Worker URL.
- Public GitHub API version.
- Browser cache flag.
- Pages origins.
- Worker archive-byte cap.
- Redirect cap.
- Optional Turnstile variables.

Explicitly separate public frontend values from Worker secrets.

Never expose secrets through `VITE_*`.

### Step 4 — Archive Worker

Specify:

```text
GET /archive/v1/{owner}/{repo}/{sha}
GET /health
OPTIONS
```

Define:

- Validated owner/repository/SHA.
- Fixed upstream GitHub archive URL.
- Redirect host allowlist.
- Maximum redirect count.
- CORS policy.
- Streaming response.
- Safe error mapping.
- No archive persistence.
- No parsing or decompression.

Provide Wrangler configuration and local validation instructions.

### Step 5 — GitHub Action

Define the workflow installation.

Use read-only:

```yaml
permissions:
  contents: read
  pull-requests: read
```

Use `pull_request`, not `pull_request_target`.

Document:

- Action metadata.
- Manual dispatch.
- Required inputs.
- Report output.
- Step summary.
- Artifact upload.
- Controlled fork-PR validation.

Do not grant write permissions for comments or checks in the initial release.

### Step 6 — CLI distribution

Describe:

- Node 24 packaging.
- Package publication options.
- Versioning.
- JSON/Markdown output.
- Local immutable Git mode.
- Public PR mode.
- Large-repository fallback.

Keep publication optional and explicitly separate from deploying the web application.

### Step 7 — CI

Provide a reproducible CI workflow.

Include:

```bash
pnpm install --frozen-lockfile
pnpm lint
pnpm typecheck
pnpm test
pnpm test:e2e
pnpm build
pnpm audit --prod
```

Use Node 24 and the pinned pnpm version.

Add Playwright, parser fixtures, archive-security tests and Action metadata validation.

Pin third-party workflow actions to immutable commit SHAs in production workflows.

### Step 8 — Pages and Worker release

Document:

- Separate build/deployment workflow.
- Restricted Cloudflare API tokens.
- Branch protection.
- Deployment ordering.
- Health checks.
- CORS checks.
- Live PR smoke tests.
- Rollback.

Do not assume successful local build means successful production deployment.

### Step 9 — Release validation

Include:

- Offline fixture demo.
- Live public PR.
- Second-network/browser validation.
- Worker failure fallback.
- CLI smoke test.
- Action smoke test.
- JSON/Markdown downloads.
- Mobile layout.
- Accessibility.
- Privacy verification.
- Cost verification.

Include a final release checklist.

### Step 10 — Cost monitoring and maintenance

Document:

- Cloudflare usage inspection.
- Worker quota monitoring.
- Pages build monitoring.
- GitHub API rate-limit behavior.
- Third-party dependency updates.
- Provider pricing verification.
- Emergency Worker disablement.
- CLI fallback.

Never rely on automatic paid upgrades.

---

## 7. Repository documentation and source-of-truth updates

After both primary documents are complete:

### 7.1 Update AGENTS.md

Replace the previous nonexistent/root-level LLD reference with:

`docs/changetrace-lld.md`

Add the companion reference:

`docs/changetrace-free-deployment-plan.md`

State explicitly:

- LLD is the engineering source of truth.
- Deployment plan is informational.
- Deployment plan does not authorize deployment, publishing, cloud mutation or release creation.
- ChangeTrace is deterministic and evidence-based.
- One shared TypeScript engine must be retained.
- Contracts must remain runtime-neutral.
- Analyzed repository code must never be executed.

### 7.2 Update README.md

Replace obsolete references to the user-local downloaded LLD.

Point to the repository-owned document:

`docs/changetrace-lld.md`

Include:

- LLD version.
- Original source hash.
- Specification role.
- Deployment companion link.
- Deployment-plan limitations.
- Historical note that a different v1.0.0 architecture described in earlier continuation instructions was not selected.

Do not leave absolute Windows download paths as authoritative project references.

### 7.3 Update Evidence Pack

Update:

```text
docs/codex-evidence-pack/01-project-context.md
docs/codex-evidence-pack/06-integrity-and-provenance.md
docs/codex-evidence-pack/MANIFEST.sha256
docs/codex-evidence-pack/evidence/evidence-pack.json
docs/implementation-audit.md
```

The project context should identify the selected document versions and SHA-256 values.

Preserve the original supplied document hashes where relevant.

Record the new repository-copy hashes after moving/updating links.

The manifest must contain the correct hashes for every affected file.

The evidence-pack JSON must identify these documents as design/specification artifacts, not implementation proof.

Refresh the implementation audit so the authoritative LLD path is correct.

Do not invent test results, implementation achievements or deployment completion.

---

## 8. Integrity, provenance and document quality

The two documents must be internally consistent.

Check:

1. All 34 functional requirements exist.
2. All 65 acceptance IDs exist exactly once.
3. All FR-to-CT references point to valid IDs.
4. Priority definitions agree.
5. Runtime boundaries agree.
6. Parser architecture consistently uses Tree-sitter.
7. Browser and CLI resource caps are not contradictory.
8. The Worker is never described as an analysis backend.
9. P2/P3 features remain deferred.
10. The risk model is identical wherever referenced.
11. Report schema examples are valid and coherent.
12. Configuration examples are valid YAML.
13. Mermaid diagrams parse.
14. Every official provider claim has a source.
15. The deployment instructions do not authorize deployment during this task.

Use a consistent style:

- Detailed technical prose.
- Clearly named headings.
- Tables for requirements and interfaces.
- Mermaid diagrams for architecture and sequences.
- TypeScript interfaces for contracts.
- Concrete command examples.
- Explicit limitations.
- Traceable acceptance conditions.

Avoid generic statements such as "implement proper security" or "ensure scalability" without defining what that means.

---

## 9. Verification and research methodology

Use external research for provider and toolchain claims.

Prioritize primary sources:

- Official Cloudflare documentation.
- Official GitHub documentation.
- Official Node.js release documentation.
- Official pnpm documentation.
- Official React documentation.
- Official Tree-sitter documentation.
- Official Playwright documentation.
- Official provider pricing/limit pages.

Record:

- Source URL.
- Relevant claim.
- Date verified.
- Whether the claim is current or proposed.

For provider comparisons, distinguish published free quotas from estimated actual usage.

Do not derive an ongoing ₹0 cost claim from temporary promotional credits.

Avoid selecting a provider that requires a sleeping backend when static hosting meets the product requirement.

Document the exact reasons for rejecting database, hosted backend and paid inference infrastructure.

The deployment plan must be explicit that its research figures are a dated snapshot, not guaranteed future terms.

---

## 10. Scope and execution restrictions

This is a documentation-authoring task.

Do not:

- Rewrite the analysis engine.
- Change parser architecture.
- Add a new database.
- Introduce a hosted analysis API.
- Introduce an LLM dependency.
- Execute analyzed repositories.
- Run arbitrary builds or tests from repositories being analyzed.
- Deploy Cloudflare Pages.
- Deploy Workers.
- Publish npm packages.
- Create a GitHub release.
- Add credentials.
- Enable paid infrastructure.

Do not stage, commit or push changes.

Preserve all previous implementation work.

Use the repository's current code only as evidence for describing existing architecture and implementation boundaries.

When the intended design differs from current implementation, state it as a target requirement rather than presenting it as completed.

---

## 11. Final validation

After creating both documents and updating supporting files, validate:

- Markdown headings and links.
- Mermaid diagram syntax.
- YAML examples.
- Requirement count.
- Acceptance test count.
- Traceability matrix completeness.
- Source links.
- Version metadata.
- SHA-256 integrity.
- Evidence Pack manifest.

Verify the original LLD source hash:

`2F575E4AD54B287B91135D0F74BD48648B1B51A426457018ACD47B678A60A6B4`

The initial deployment-plan source hash supplied during design was:

`14b4964e9ad31c403608a332de8902baccd51811942030df431cadf015209397`

Do not assume that these original hashes must match modified repository copies after relative links or metadata are changed.

Record both original and current-copy hashes accurately.

No production deployment or application implementation is part of this validation.

---

## 12. Final response requirements

Provide an evidence-based documentation completion report.

### A. Primary documents

List both documents, their versions, lengths, creation paths and SHA-256 hashes.

### B. LLD contents

Summarize:

- Product scope.
- 34 functional requirements.
- Non-functional requirements.
- Architecture.
- Technology stack.
- Data contracts.
- Graph semantics.
- Parser scope.
- OpenAPI requirements.
- Test discovery.
- Risk model.
- Frontend interactions.
- CLI and Action.
- Configuration.
- Threat model.
- 65 acceptance tests.
- Traceability matrix.
- Roadmap.

### C. Deployment plan

Summarize:

- Selected providers.
- Free-tier research.
- Deployment architecture.
- Resource caps.
- Pages configuration.
- Worker specification.
- GitHub Action installation.
- CLI distribution.
- CI configuration.
- Cost model.
- Security safeguards.
- Rollback.
- Release checklist.

### D. Supporting-document updates

List all files updated under:

- Root README.
- AGENTS.
- Evidence Pack.
- Implementation audit.

### E. Provenance

Report original versus repository-copy hashes and confirm the manifest verifies.

### F. Scope boundary

Explicitly state:

- No application features were implemented as part of this task.
- No actual production deployment took place.
- No package publication occurred.
- The deployment instructions are future operational instructions, not evidence of execution.
- Free-tier values require revalidation before release.

### G. Git state

Provide:

```bash
git status --short --branch
git diff --stat
git diff --check
```

Confirm no staging, committing, pushing, deployment or publication occurred.

---

## Execution instruction

Begin with repository reconnaissance and source-document verification.

Then produce the complete LLD, followed by its companion free-deployment plan.

Update the root guidance, README and Evidence Pack provenance only after the documents are internally consistent.

Do not produce a shallow architecture overview.

Do not replace measurable acceptance criteria with generic implementation suggestions.

Do not invent provider limits, contest rules or test results.

The final output must be a rigorous product and engineering specification plus an actionable zero-cost deployment and distribution blueprint.

**The objective is to establish one unambiguous source of truth for what ChangeTrace must become, how its components must interact, how correctness and security will be tested, and how the resulting product can eventually be demonstrated and distributed without requiring paid infrastructure.**

## Archive notes

None.

# Prompt 11 — Continue implementation in the existing workspace

## Record metadata

- **Date:** 2026-12-13
- **Commit:** #10
- **Implementation environment:** Existing local ChangeTrace workspace
- **Project:** ChangeTrace
- **Repository:** [https://github.com/Debarshi-Gupta/change-trace](https://github.com/Debarshi-Gupta/change-trace)

## User prompt text

# 1. Mission

Continue implementing ChangeTrace in the existing repository and existing development workspace.

The project already has a substantial implementation, including:

- Tree-sitter WASM parsing.
- Immutable GitHub base/head snapshots.
- Local Git analysis.
- Evidence-bearing dependency graphs.
- Reverse-impact traversal.
- OpenAPI compatibility analysis.
- Source-backed API consumer mapping.
- JUnit/Vitest candidate-test discovery.
- LCOV/JaCoCo coverage ingestion.
- Deterministic risk assessment.
- JSON and Markdown reporting.
- Browser Worker analysis.
- Node CLI.
- GitHub Action.
- Initial React review interface.
- Offline sample reports.
- Basic documentation and deployment preparation.

However, the implementation must be audited against the authoritative LLD before declaring any area complete.

There are still significant acceptance gaps, correctness defects, runtime integration issues, incomplete UI workflows, insufficient real-world validation and inconsistent reporting semantics.

**The objective is to bring all feasible P0/P1 requirements as close to full implementation and acceptance verification as possible, prioritizing correctness, evidence completeness, deterministic behavior, security and cross-runtime consistency.**

Do not equate:

- A source implementation with a tested capability.
- A unit-test count with acceptance coverage.
- A successful build with runtime correctness.
- A green sample fixture with successful real-repository analysis.
- A weighted implementation estimate with the strict acceptance-test pass rate.
- A local Action test with an actual hosted GitHub Actions run.

Work through the roadmap systematically, implement meaningful code, test every coherent feature slice, and continuously update the Evidence Pack.

Do not stop after writing another audit or implementation plan.

---

# 2. Authoritative specifications and workspace controls

## 2.1 Specification authority

Read the actual repository documents before changing code.

Primary specification:

`docs/changetrace-lld.md`

Expected selected LLD SHA-256 from the recorded execution baseline:

`35927063D230A301DF2330EE439EECE972EBE59458CA119E483F1B5C2029A3E7`

Supplementary document:

`docs/changetrace-free-deployment-plan.md`

Execution roadmap:

`docs/implementation-plan.md`

The LLD is authoritative.

The deployment plan is subordinate and must not override the architecture or authorize actual deployment.

The product must retain:

- React/Vite static frontend.
- Browser Web Worker analysis.
- One shared deterministic TypeScript analysis engine.
- Tree-sitter WASM Java/TypeScript/JavaScript parsing.
- Node 24 CLI.
- Node 24 GitHub Action.
- Optional constrained archive-streaming Worker.
- No hosted source-analysis backend.
- No repository-code execution.

Do not replace Tree-sitter with JavaParser or the TypeScript Compiler API.

Do not create independent analysis implementations for the browser, CLI and Action.

If the LLD hash differs, investigate before making changes. Never silently replace the selected specification.

## 2.2 Starting workspace audit

Begin with:

```powershell
git status --short --branch
git rev-parse HEAD
git diff --stat
git diff --cached --stat
git ls-files action/dist
```

Verify the starting revision and all pre-existing modifications.

Preserve user changes.

Do not clone, reinitialize, reset, clean, switch branches or overwrite existing work.

## 2.3 Toolchain

Use:

```text
Node.js 24.23.0
pnpm 10.34.9
```

The repository engine requirement is:

```text
>=24 <25
```

Use the machine's existing Node version manager when available. Do not install an alternative manager unnecessarily.

Enable strict engine validation.

Verify:

```powershell
node --version
pnpm --version
```

Do not use Node 26 as a replacement for the pinned Node 24 toolchain.

## 2.4 Git and release restrictions

Do not execute:

- `git add`
- `git commit`
- `git push`
- Branch creation.
- PR creation.
- Tag creation.
- GitHub release creation.
- npm publication.
- Cloudflare Pages deployment.
- Cloudflare Worker deployment.
- Cloud infrastructure mutation.

The participant performs Git and release operations manually.

The tracked GitHub Action bundle may be regenerated locally.

## 2.5 Repository-under-analysis restrictions

ChangeTrace is an advisory static-analysis tool.

Never execute a repository being analyzed.

Specifically, do not execute:

- Package scripts.
- Maven/Gradle builds.
- Test suites.
- Repository shell scripts.
- Git hooks.
- External diff drivers.
- Dockerfiles or containers.
- Database migrations.
- Downloaded repository binaries.

Only parse source, inspect metadata and read immutable Git objects or bounded archive entries.

---

# 3. Baseline completion assessment and progress methodology

Before implementing further functionality, inspect:

- Current source.
- Current test suite.
- Existing acceptance audit.
- Implementation status.
- Evidence Pack.
- Previous task notes.
- Existing implementation plan.
- Known defects and unverified behavior.

Produce an actual capability assessment.

The original baseline assessment was approximately:

```text
59% implemented
41% pending
```

The strict acceptance baseline was:

```text
39 Pass
14 Partial
12 Unverified
65 total
```

Treat these as historical planning data, not proof of the current working tree.

## 3.1 Fixed nine-workstream rubric

Use the following fixed weights for subsequent implementation estimates.

| Workstream | Weight |
|---|---:|
| A. Ingestion and snapshots | 16% |
| B. Parsing and dependency graph | 18% |
| C. Contracts and consumer mapping | 10% |
| D. Verification, risk and reporting | 13% |
| E. Web review experience | 15% |
| F. CLI and GitHub Action | 10% |
| G. Configuration and cache | 5% |
| H. Testing and validation evidence | 8% |
| I. Deployment and release engineering | 5% |
| **Total** | **100%** |

Every implementation estimate must explain the evidence used to determine completion.

Maintain two independent numbers:

1. Requirement-weighted implementation completeness.
2. Strict CT acceptance verification, expressed as `n/65`.

Never average the two.

Do not claim a higher implementation percentage because a package exists or the build passes.

## 3.2 Definition of completed work

A task can be marked DONE only when:

- Its exact requirement is understood.
- The source implementation exists.
- A named test, benchmark, artifact or manual check exists.
- The check has been executed against the current source.
- Its observed result meets the expected behavior.
- Limitations are documented.

A defect is closed only when a regression test proves the defect is fixed.

---

# 4. Execution roadmap

Follow the implementation roadmap's stages and dependency relationships.

The preferred execution order is:

```text
Stage 0 — Governance and toolchain
Stage 1 — Full baseline validation
Stage 2 — Ingestion completeness
Stage 3 — Parsing and graph completeness
Stage 4 — Contract completeness
Stage 5 — Verification, risk and reports
Stage 6 — Web UI completeness
Stage 7 — CLI and Action parity
Stage 8 — Configuration and cache
Stage 9 — Scale, diagnostics and security
Stage 10 — Authorized release and deployment
```

Do not attempt Stage 10 without separate explicit authorization.

Where stages are independent, make progress in parallel, but preserve dependencies.

After each coherent stage, update its task note and the implementation audit.

---

# 5. Stage 0 and Stage 1 — Governance, toolchain and baseline validation

## 5.1 Establish repository governance

Create and maintain:

`docs/adr/README.md`

Use Architecture Decision Records for significant decisions.

Ensure decisions exist for:

- ADR-0002: Browser UI stack.
- ADR-0003: OpenAPI contract identity.
- ADR-0004: Database migration classification.
- ADR-0005: Configuration field dispositions.
- ADR-0007: Tracked GitHub Action bundle.
- ADR-0008: CommonJS `import.meta` build compatibility.

The deployment topology ADR-0006 is release/deployment work and remains separately gated where implementation requires authorization.

## 5.2 Action distribution policy

Make an explicit decision about whether `action/dist` is tracked.

The repository must not have a GitHub Action that cannot execute because its generated bundle is absent.

If the bundle is tracked:

- Regenerate it using the official build script.
- Ensure it includes parser WASM assets.
- Ensure it matches source output reproducibly.
- Verify the bundle in CI.

Use an automated freshness check rather than relying on developer discipline.

## 5.3 Report-golden normalization

Implement a deterministic report comparison utility.

Normalize only known nondeterministic members:

- `generatedAt`.
- Phase durations.
- Correlation ID.

Do not remove semantic report fields.

The same semantic report must produce identical normalized JSON regardless of the runtime.

Do not mask genuine differences using an overly permissive normalizer.

## 5.4 Unified verification command

Provide:

```powershell
pnpm verify
```

It should run:

- Lint.
- Typecheck.
- Tests.
- Fresh GitHub Action bundle verification.

It must exit nonzero when a required verification step fails.

## 5.5 Full baseline

Run:

```powershell
pnpm install --frozen-lockfile
pnpm lint
pnpm typecheck
pnpm test
pnpm test:e2e
pnpm build
```

Record the exact Node/pnpm version, test counts, warnings and exit codes.

Do not call baseline verification complete until all required local checks have been reproduced.

---

# 6. Stage 2 — Ingestion and immutable snapshot correctness

**Priority: P0 / Critical**

Close remaining FR-001–005 acceptance gaps.

Modify the existing GitHub client and runtime implementations.

## 6.1 Paired immutable archives

Implement a full public-PR integration fixture that retrieves:

- Base archive at the exact immutable base SHA.
- Head archive at the exact immutable head SHA.

Validate:

- Both requests target their respective SHAs.
- Both content maps are correct.
- Snapshot hashes differ when content differs.
- The full expected analysis phase sequence is emitted.
- No merge branch or moving reference is substituted.

## 6.2 Truncated archive streams

Add a fixture where the head archive stream is truncated.

The runtime must return:

```text
ARCHIVE_INVALID
```

No partially parsed report may be returned.

Do not allow a damaged archive to produce a complete-looking analysis.

## 6.3 Rename and move classification

Inspect GitHub's original file status and compare actual file hashes.

Use:

```text
RENAMED + CONFIRMED
```

only when the rename is established by exact-content identity.

An altered move should be:

```text
MOVED + POSSIBLE
```

Add an optional `FileChange.confidence` field using the shared contract schema.

Do not classify a path similarity as an exact-content rename.

## 6.4 Binary and unsupported file inventory

Implement deterministic binary-extension classification.

A binary file must:

- Be classified as `BINARY`.
- Increment `diagnostics.counters.binaryFiles`.
- Be included in unsupported scope where required by the LLD.
- Be disclosed in completeness/reporting.

Also distinguish unsupported source languages from binary content.

For example:

- PNG: binary.
- Python: unsupported language in the selected version.
- Java: supported language.

Do not silently exclude such files from the report.

## 6.5 Database migration classification

Recognize supported migration path conventions, including Flyway.

Migration findings must recommend manual schema review.

Do not imply semantic SQL compatibility.

The report must clearly state:

"ChangeTrace classifies migration changes but does not establish semantic database compatibility."

## 6.6 Private or inaccessible repositories

Maintain anonymous public mode.

An anonymous GitHub 404 must produce a typed:

```text
REPOSITORY_NOT_FOUND_OR_PRIVATE
```

Use one unauthenticated request.

Do not attach an Authorization header.

Explain that private repositories are not available in the current public-only mode.

## 6.7 File-list limits

The LLD defines the large PR-file-list boundary.

When the configured file count is reached:

- Retain the known files.
- Mark the list incomplete.
- Set completeness to PARTIAL.
- Display the exact limit and reason.
- Include a machine-readable truncation.
- Do not discard the entire report solely because the file-list cap was reached.

Remove dead error/exit paths that incorrectly treat a disclosed partial inventory as an archive failure.

## 6.8 Git submodules

Detect Git submodule gitlinks.

Do not attempt to download or execute the referenced repository.

Record:

```text
submodule_not_hydrated
```

in the skipped-file inventory and limitations.

## 6.9 GitHub rate-limit and transient retries

Implement bounded retry behavior.

Expected behavior:

- 403 rate-limit responses: no unnecessary retry; show the reset time and actionable message.
- 422 validation errors: do not retry automatically.
- Transient 5xx responses: bounded retries with backoff and jitter.
- Persistent failures: terminate after the retry limit.
- Archive 502/503: one bounded retry.
- Archive 404: no retry.

Test the exact request count and delay sequence.

## 6.10 Browser-cap benchmark

Create a deterministic caps benchmark.

Record:

- Input file count.
- Selected files.
- Expanded archive size.
- Parser time.
- Memory where measurable.
- Excluded files.
- Whether truncation occurred.

Do not invent performance figures.

---

# 7. Stage 3 — Parsing, symbol resolution and graph completeness

**Priority: P0 / Critical**

Close FR-006–013.

Preserve the existing Tree-sitter WASM parser architecture.

## 7.1 Overload and runtime receiver resolution

The resolver must not fabricate a target for ambiguous method calls.

For non-`this`/`super` receivers that cannot be statically resolved, create an explicit:

```text
UNRESOLVED
```

relationship with:

```text
confidence: UNKNOWN
detector: bounded-static-resolution
```

Attach `AST_CALL` evidence, source line and column provenance and a candidate-set limitation.

When multiple declarations have the same method name, preserve candidate ambiguity.

Do not create multiple fictional `CALLS` edges, one per possible candidate.

## 7.2 Maven multi-module discovery

Support Maven root and child module declarations.

Example:

```xml
<modules>
  <module>modules/api</module>
  <module>modules/worker</module>
</modules>
```

Create separate module graph nodes.

Retain:

- Declaring POM path.
- Declaring line number.
- Module directory.
- File containment.

Add a two-child Maven integration fixture.

## 7.3 Service/module boundary discovery

Implement deterministic detection precedence:

```text
.changetrace.yml / .changetrace.yaml
             |
             v
        Maven modules
             |
             v
     Docker Compose services
             |
             v
     Directory heuristics
```

Support:

- `docker-compose.yml`.
- `docker-compose.yaml`.
- `compose.yml`.
- `compose.yaml`.

Every SERVICE/MODULE node must contain:

```text
detectionMethod
```

Examples:

- Explicit configuration.
- Maven manifest.
- Docker Compose.
- Directory heuristic.

Compose build contexts should claim their directory and suppress competing directory heuristics.

Unmatched explicit mappings must be disclosed through diagnostics.

Directory grouping must never prove that a directory is a deployable service.

## 7.4 Graph property testing

Add `fast-check`.

Create deterministic seeded property tests covering:

1. Reverse paths follow incoming edges.
2. No node repeats inside a path.
3. Path confidence cannot exceed the weakest relationship confidence.
4. Output order is deterministic.
5. Maximum depth and path limits are respected.
6. Cycles terminate.
7. Truncation is correct.

Use actual graph implementations, not simplified duplicate logic.

## 7.5 TypeScript resolver breadth

Extend parser facts and resolver behavior for:

- Re-exported bindings.
- `export *` where supported.
- TSConfig `baseUrl`.
- TSConfig `paths`.
- Nested `index.*` files.
- Alias imports.
- Re-export chains.

Use a bounded JSONC reader for snapshot TSConfig files.

Resolve aliases using the nearest applicable configuration directory.

Cap re-export traversal at 16 levels.

All resolver evidence must originate from the actual analyzed snapshot.

An unresolved alias must remain UNKNOWN.

## 7.6 Java resolver breadth

Support:

- Static imports.
- Qualified type imports.
- Qualified receiver information where safely resolvable.
- Package-qualified declarations.

Do not simulate Spring dependency injection, reflection or runtime dispatch.

An unresolvable receiver remains UNKNOWN.

## 7.7 Symbol-level diff

Implement declaration comparison using parsed facts.

Support all LLD §9.3 statuses:

```text
SYMBOL_ADDED
SYMBOL_REMOVED
SIGNATURE_CHANGED
VISIBILITY_CHANGED
TYPE_CHANGED
ANNOTATION_CHANGED
BODY_CHANGED
DECLARATION_CHANGED
UNKNOWN_SYMBOL_DIFF
```

Add:

- Declared type.
- Normalized callable-body hash.
- Declaration-header hash.

Ignore whitespace-only body formatting changes.

Do not guess overload pairings where the available evidence is ambiguous.

Incomplete parse results must produce:

```text
SYMBOL_MAPPING_UNRESOLVED
```

with UNKNOWN confidence.

## 7.8 Correct base/head impact seeds

Historical changes must use the correct graph revision.

Use the base graph for:

- Deleted symbols.
- Deleted files.
- Renamed/deleted baseline declarations.

Use the head graph for:

- Added symbols.
- Modified declarations.
- Re-signatured symbols.

Evidence must reference the correct snapshot SHA.

A removed dependency must not be treated as a current head relationship solely because it existed in the baseline.

---

# 8. Stage 4 — OpenAPI contract completeness

**Priority: P1 / Critical**

Close FR-014–016.

Maintain OpenAPI 3.0 and 3.1 support, JSON/YAML parsing and bounded local `$ref` resolution.

## 8.1 Request parameter compatibility

Implement parameter comparisons keyed by:

```text
in:name
```

Resolve supported local parameter references.

Detect:

- Added required parameters.
- Optional parameters made required.
- Removed parameters.
- Serialization changes to `style` and `explode`.
- Request media-type removals.
- Request body made required.
- Request schema narrowing.

Maintain appropriate confidence/severity.

Do not classify all request changes identically.

## 8.2 Schema constraint changes

Extend request-side schema comparison to include:

- Type changes.
- Format changes.
- Numeric minimum/maximum.
- String minLength/maxLength.
- Array minItems/maxItems.
- Object minProperties/maxProperties.
- Pattern changes.
- Enum removals.
- Nullability narrowing.

A newly restrictive request constraint should generate a breaking finding under the selected LLD rules.

Pattern matching must be documented as bounded syntactic comparison, not a complete proof of regex-language equivalence.

## 8.3 Response status compatibility

Handle response status additions/removals.

Maintain conservative severities:

- Response status removal: Medium/Probable.
- Response status addition: Low/Possible.

Do not classify every response status change as a confirmed breaking change.

## 8.4 OpenAPI discovery

Discover specifications through:

1. Standard OpenAPI/Swagger paths.
2. Build configuration references.
3. `.changetrace.yml` top-level `apiSpecs`.
4. Service-level `apiSpecs`.

Support relevant references inside bounded:

- Maven POM.
- Gradle configuration.
- `package.json`.
- Makefile.

The build-configuration scan must be bounded to 256 KiB per relevant file.

Every unusable or missing candidate must produce a diagnostic warning.

Do not silently skip malformed or unsupported specification documents.

## 8.5 Specification identity

Prevent collisions across multiple OpenAPI specifications.

Finding identity must include:

```text
specification path
rule identifier
operation/property identity
```

Use:

```text
openapi:${ruleId}:${specPath}:${safeKey}
```

The API operation graph identity must be spec-specific.

Example:

```text
API_OPERATION:specs/orders.yaml:GET /orders/{id}
```

Add optional `specPath` metadata to relevant contract objects.

Ensure each finding points to:

- Its own specification file.
- Its own operation node.
- Its own consumer set.
- Its own impact paths.

Never reuse the first discovered CONTRACT change for unrelated findings.

Add two OpenAPI documents with identical operation names to the regression suite.

## 8.6 Consumer-mapping precedence

Implement deterministic precedence:

**Tier 1 — Explicit configuration**

`.changetrace.yml` top-level and service-level `consumes`.

Use detector:

```text
config-declared-consumer
```

Confidence: CONFIRMED when explicitly declared and resolvable.

**Tier 2 — Imported generated client**

Exact operationId import and call.

Confidence: CONFIRMED.

**Tier 3 — Endpoint string literal**

An actual endpoint/path literal matching the operation.

Confidence: PROBABLE.

Detector:

```text
contract-endpoint-literal
```

**Tier 4 — Dependency declaration**

Source package/client dependency mapping.

Confidence: PROBABLE.

Detector:

```text
contract-dependency-declaration
```

**Tier 5 — Name/path heuristic**

Confidence: POSSIBLE.

A heuristic must never override an explicit configuration declaration.

A duplicated `operationId` is ambiguous.

Do not map the first matching declaration arbitrarily.

If no consumer is found, report:

"No consumer found in the indexed supported scope."

Do not generate a fabricated CONSUMES edge.

## 8.7 Degradation behavior

Add fixtures for:

- Invalid YAML.
- Unsupported OpenAPI version.
- Duplicate operation IDs.
- Cyclic local references.
- Malformed local references.
- External references.
- Missing configured files.
- Non-OpenAPI files at expected paths.

A parsing failure must not be treated as LOW risk or compatibility.

It should be disclosed as UNKNOWN/unsupported evidence.

---

# 9. Stage 5 — Verification, coverage, risk and reporting

**Priority: P1 / Critical**

Close FR-017–020.

## 9.1 Coverage revision integrity

Only credit a coverage report when its revision is trustworthy.

Implement:

```text
CURRENT
STALE
UNKNOWN
```

A report declaring an unrelated third commit SHA must remain STALE.

Base-revision coverage must not count as head-revision verification.

Unknown-revision coverage must not reduce risk.

### Config-declared current coverage

Extend `.changetrace.yml`:

```yaml
coverage:
  currentReports:
    - coverage/lcov.info
```

Validate repository-relative paths.

When a report is explicitly declared current:

- It can be treated as CURRENT under the LLD's supported semantics.
- Its limitation must disclose that current status came from configuration declaration.
- The file must actually exist in the head snapshot.
- A missing declared file must generate a warning.
- Do not silently credit a nonexistent report.

## 9.2 Recommended test ranking

Separate the following:

```text
candidateTests
recommendedTests
testsExecuted
testResults
coverageEvidence
verificationGaps
```

Tests must never be represented as executed by ChangeTrace.

Implement deterministic ranking:

1. Direct symbol reference.
2. Explicit service mapping.
3. Test/path convention.
4. Lexical fallback.

Each recommended test must contain:

- Rank.
- Reason.
- Path.
- Framework.
- Confidence.
- Evidence IDs where applicable.

Add a tab-separated export containing:

```text
rank
path
reason
confidence
```

## 9.3 JSON and Markdown report completeness

Update the canonical schema and JSON Schema together.

The report must require the LLD's required fields, including:

- Diagnostics counters.
- Completeness and truncations.
- Recommended tests.
- Executed tests.
- Coverage evidence.

`testsExecuted` must be constrained to:

```json
[]
```

The report must not permit arbitrary test execution claims.

## 9.4 Golden report round-trips

Create committed:

```text
packages/reporting/fixtures/report.v1.json
packages/reporting/fixtures/report.v1.md
```

Verify:

1. JSON passes `AnalysisReportSchema`.
2. JSON matches the exported JSON Schema envelope.
3. Required report members match the schema.
4. Parsed JSON serializes byte-for-byte to the expected fixture.
5. Markdown matches its golden fixture.
6. Source excerpts are not included.
7. Absolute local paths do not leak.
8. Nondeterministic fields are normalized only for comparisons.

## 9.5 Migration risk integration

Implement the LLD's migration risk weights.

Use a bounded SQL token classifier.

Support explicit examples such as:

- `DROP TABLE`.
- `DROP COLUMN`.
- Destructive type alteration.
- `SET NOT NULL` without a safe default.
- Safe `ADD COLUMN`.

Classify migration outcomes conservatively:

```text
DESTRUCTIVE
UNCERTAIN
SAFE
```

Risk:

- DESTRUCTIVE: +20.
- UNCERTAIN: +8.

A destructive classification requires sufficient unambiguous evidence.

Ambiguous syntax must not become CONFIRMED.

Keep the report limitations explicit:

- No SQL execution.
- No dialect-complete parsing.
- No proof of data loss.
- No full database semantic compatibility assessment.

Add ADR-0004.

## 9.6 Risk rule-table parity

Add mutation/table-driven tests that cover all LLD §13.1 risk inputs.

Include:

- Confirmed breaking contracts.
- Probable breaking contracts.
- Confirmed consumers.
- Probable consumers.
- Impact depth.
- Verification gaps.
- Candidate tests without execution evidence.
- Configuration changes.
- Unsupported regions.
- Changed-file parser errors.
- Coverage deduction.

Verify:

- Each individual cap.
- The 0–100 final clamp.
- No coverage deduction without verified hits.
- Unsupported evidence can override a positive recommendation.
- All four recommendations are supported.

Never infer release safety from a high score.

## 9.7 Completeness versus risk versus insufficient evidence

Make these three signals independently justified.

| Signal | Meaning |
|---|---|
| `completeness.status` | How much changed source was actually indexed and resolved? |
| `risk.recommendation` | What should the reviewer do based on the available change evidence? |
| `INSUFFICIENT_EVIDENCE` | Is there enough evidence to make a defensible recommendation? |

Allowed completeness states:

```text
COMPLETE
PARTIAL
INSUFFICIENT
```

Expected semantics:

**COMPLETE**

- Clean changed-source parsing.
- Required evidence resolved.
- No disclosed truncations or relevant unsupported limitations.

**PARTIAL**

- Some usable evidence exists.
- One or more limits, parser errors, unsupported areas or truncations affect analysis.

**INSUFFICIENT**

- Required changed-source evidence is missing or insufficient to support meaningful conclusions.

Risk can independently produce CAUTION even for COMPLETE analysis.

PARTIAL analysis can still provide a non-blocking recommendation where sufficient evidence exists.

INSUFFICIENT_EVIDENCE must override an otherwise positive risk recommendation.

Do not rewrite completeness status merely because risk is high.

Add an eight-case truth-table regression test.

## 9.8 Compute impacted services

Remove any hard-coded `impactedServices` values.

Derive it from actual service/module boundary graph relationships.

Test:

- Two impacted services.
- No impacted services.
- No false service counting.
- Matching JSON and Markdown summaries.

## 9.9 Machine-readable truncation codes

Implement stable codes:

```text
PARSE_CAP
PATCH_CAP
GRAPH_CAP
PATH_CAP
FILE_LIST_CAP
IMPACT_DEPTH
```

Additional runtime-specific codes may be included when justified.

Every truncation must include:

- Machine-readable code.
- Human-readable message.
- Associated limit.
- Relevant count where possible.

Never present a limited result as COMPLETE.

## 9.10 Config fingerprint and determinism

Calculate a SHA-256 fingerprint of canonical effective configuration.

Record:

- Config fingerprint.
- Engine version.
- Rule-set version.

The same effective configuration must produce the same fingerprint regardless of property insertion order.

Different effective configurations must produce different fingerprints.

Do not include absolute configuration paths or secret information in report metadata.

---

# 10. Stage 6 — Complete the web review experience

**Priority: P0/P1**

Follow ADR-0002 for the browser UI stack.

Use the chosen stack to implement full review surfaces.

Retain the existing CSS where possible rather than undertaking an unnecessary full styling migration.

## 10.1 Application routes

Implement:

```text
/
 /analyze
 /sample
 /sample/:scenarioId
 /analysis/:reportId
 /capabilities
 /about
```

Add an explicit unknown-route state.

Support deep-linkable report state backed by IndexedDB where appropriate.

Direct navigation and browser back/forward must work.

## 10.2 Shared capability matrix

Create a single shared `CAPABILITY_MATRIX`.

Use it in:

- Web capabilities screen.
- CLI `capabilities`.
- Action where relevant.
- README.
- Report metadata.

Disclose:

- Supported languages.
- Unsupported languages.
- OpenAPI version support.
- AsyncAPI unsupported status.
- Migration limitations.
- Repository-size limits.
- Confidence semantics.
- Static-analysis limitations.
- Source retention.
- Cache behavior.
- Engine version.

Python must be explicitly shown as unsupported in the selected release.

Do not advertise unsupported functionality as implemented.

## 10.3 Findings interface

Create `Findings.tsx`.

Show all findings with:

- Severity.
- Confidence.
- Rule ID.
- Explanation.
- Affected nodes.
- Evidence links.
- Recommended actions.

Support filters by:

- Severity.
- Confidence.
- Category.

Provide clear empty and partial-report states.

Do not show only `findings[0]`.

## 10.4 Impact graph

Create `GraphView.tsx`.

Use the actual graph from `AnalysisReport`.

Implement:

- Central changed node.
- Impacted paths.
- Relationship types.
- Confidence filters.
- Node search.
- Zoom and fit.
- Path highlighting.
- Service/module aggregation.
- A synchronized accessible graph list.
- Keyboard selection.
- Focus handling.

At more than 5,000 visible nodes, aggregate or lazily expand.

Do not render an unlimited graph.

Do not create a synthetic graph for live analysis.

Unknown edges must remain visually distinct.

## 10.5 Diff viewer

Create `DiffView.tsx`.

Support:

- Changed-file list.
- File status.
- File category.
- Unified diff.
- Side-by-side base/head view.
- Symbol summary.
- Hunk navigation.
- Line navigation.

When patch text is unavailable:

- Show file-level metadata.
- State that a patch is unavailable.
- Do not invent missing patch contents.

Keep navigation linked to the corresponding evidence entries.

## 10.6 Sample index

Create `SampleIndex.tsx`.

Provide several clearly labelled, deterministic precomputed scenarios.

Each scenario must remain separate from live analysis.

A live analysis error must never silently fall back to sample data.

## 10.7 Evidence drawer

Create `EvidenceDrawer.tsx`.

Show:

- Repository path.
- Source line range.
- Snapshot SHA.
- Evidence kind.
- Detector.
- Confidence.
- Relationship limitations.
- Associated graph edge/path.
- Related finding.

When the source text is unavailable, show the SHA/path/hash metadata.

Never show a stale excerpt from another repository or revision.

## 10.8 Report workspace

Create `ReportWorkspace.tsx`.

Provide:

- Report overview.
- Findings.
- Graph.
- Diff.
- Evidence.
- Coverage.
- Recommended tests.
- Verification gaps.
- Risk.
- JSON preview.
- Markdown preview.
- Downloads.
- Completeness banner.

Explicitly state:

```text
Tests executed by ChangeTrace: 0
```

## 10.9 Accessibility

Target WCAG 2.2 AA.

Provide:

- Native controls.
- Visible keyboard focus.
- Keyboard-only review.
- Synchronized graph-list alternative.
- ARIA state.
- Appropriate contrast.
- Reduced-motion support.
- Sensible mobile layouts.
- Screen-reader announcements.

Add automated axe checks for critical/serious violations.

Record a manual screen-reader audit separately.

Do not claim the manual audit passed solely because automated axe checks are green.

## 10.10 Cancellation

Implement full live-analysis cancellation.

On cancellation:

- Abort active network requests.
- Terminate the Worker.
- Release relevant buffers.
- Clear partial report state.
- Remove incomplete graph/diff/download surfaces.
- Display an explicit cancelled state.

The cancelled run must never leave a complete-looking report.

Add a Chromium E2E test using a deliberately slow archive-proxy fixture.

## 10.11 AsyncAPI disclosure

Detect changed AsyncAPI documents.

Classify them as event contracts.

Emit:

```text
ASYNCAPI_NOT_ANALYZED
```

Disclose that semantic event-contract analysis is unsupported.

Link the limitation to the capability matrix.

Do not invent producer/consumer compatibility results.

## 10.12 Error experience

Create a centralized mapping for:

- Unconfigured archive proxy.
- GitHub rate limits.
- Missing/invalid repository.
- Deleted fork head.
- Archive errors.
- Resource limits.
- Parser errors.
- Cancellation.
- Unsupported input.

Every user-visible error should state:

- What happened.
- Whether retry is appropriate.
- What evidence is still available.
- Whether CLI/Action is a viable alternative.

---

# 11. Stage 7 — CLI and GitHub Action parity

**Priority: P0/P1**

## 11.1 CLI flag surface

Implement typed parsing in:

`packages/cli/src/options.ts`

Support:

```text
--repo
--pr
--local
--base
--head
--config
--ignore
--languages
--no-cache
--cache-dir
--verbose
--quiet
--format
--out
--fail-on
--max-files
--max-bytes
--max-depth
--overwrite
```

Enforce mode-specific validation.

Reject:

- Unknown options.
- Missing values.
- Conflicting flags.
- Unsupported languages.
- Invalid numbers.
- Incompatible public/local options.

Read configuration under a 64 KiB bound.

Use a bounded gitignore-subset implementation for `--ignore`.

Support an explicit Java/TypeScript/JavaScript allow-list for `--languages`.

`--cache-dir` and `--no-cache` must be mutually exclusive.

The CLI must disclose unsupported or unapplied configuration.

Never put a local configuration path into the final report.

## 11.2 Full CLI exit-code matrix

Separate the injectable runner from the process wrapper.

Implement:

```typescript
runCli(argv, deps, io)
```

The CLI entry point should be a thin process wrapper.

Map:

| Exit code | Meaning |
|---:|---|
| 0 | Success |
| 1 | Fail-on policy triggered |
| 2 | Invalid input/config/output conflict |
| 3 | GitHub/transport failure |
| 4 | Limits/unsupported repository |
| 5 | Internal/parser/Git failure |
| 130 | Cancellation |

Use the LLD's exact intended classification where needed.

## 11.3 Atomic output handling

Do not overwrite existing report files by default.

Use:

- Temporary output.
- Atomic rename.
- Exclusive file creation/reservation.
- Parent-directory creation.
- Cleanup on failure.

An existing file must remain byte-identical when a write is rejected.

## 11.4 Parsed-facts cache

Implement optional local CLI cache.

Cache parsed syntax facts only.

Never cache raw source content.

Include cache version and engine/parser version isolation.

Support:

```text
--cache-dir
--no-cache
```

The cache must be optional and safely clearable.

## 11.5 Real subprocess fixture

Create a controlled two-commit Git fixture.

Build the CLI and execute it as a real subprocess using exact immutable base/head SHAs.

Verify:

- JSON output.
- Markdown output.
- Exit codes.
- Ignore behavior.
- Language filters.
- Verbose SHA metadata.
- Opt-in cache.
- Limit reporting.
- Invalid revisions.
- Existing output protection.

## 11.6 CLI package contents

Ensure the CLI npm package contains:

```text
package.json
dist/
```

Do not accidentally ship:

- `src/`.
- Test files.
- TypeScript configs.
- Fixtures.
- Source maps unless intentionally required.

Verify with:

```powershell
pnpm --filter @changetrace/cli pack
```

Inspect the actual tarball contents.

## 11.7 Action manual dispatch

Harden `workflow_dispatch`.

Require explicit:

- `repository`.
- `pull-number`.

Do not fall back to `GITHUB_REPOSITORY` or scan a default repository.

For `pull_request`, event-derived repository and PR values may be used.

Validate the remaining Action inputs:

- Format.
- Fail-on.
- Numeric bounds.
- Configuration path.
- Working-directory containment.

Missing or malformed inputs must fail clearly.

## 11.8 Read-only GitHub permissions

Preserve:

```yaml
permissions:
  contents: read
  pull-requests: read
```

Never use:

```yaml
pull_request_target
```

The Action must not:

- Comment on PRs.
- Write repository content.
- Write checks.
- Mutate branches.
- Change repository settings.

Add a reusable workflow audit that rejects:

- Write permissions.
- Missing explicit top-level permissions.
- `pull_request_target`.
- Missing Node 24 runtime.
- Missing Action distribution files.
- Invalid input/output declarations.

Require full commit SHA pins in README workflow examples.

## 11.9 Action artifact and step summary

Implement a testable Action runner.

It should:

- Validate Action inputs.
- Invoke the shared engine.
- Generate JSON and Markdown.
- Write the output files.
- Append Markdown to `GITHUB_STEP_SUMMARY`.
- Set the required Action outputs.
- Map fail-on severity to the exit status.

Add unit tests for the runner and Action input parsing.

## 11.10 Tracked bundle reproducibility

Provide:

```powershell
pnpm build:action
```

Run the bundle build twice.

All six generated distribution files must have identical SHA-256 hashes across builds.

Add:

`scripts/check-action-dist.mjs`

The check should resolve the appropriate esbuild JavaScript entry and invoke it with `process.execPath`, avoiding Windows `.CMD` spawning issues.

Run the check in CI.

## 11.11 Actionlint

Use actionlint v1.7.7.

Validate all repository workflows.

Integrate the actionlint validation into CI.

A zero-issue result is required for the local workflow audit.

A local actionlint result is not proof of a hosted GitHub Actions execution.

---

# 12. Stage 8 — Configuration and cache correctness

**Priority: P1**

## 12.1 Declarative configuration

Provide:

`docs/changetrace.example.yml`

and ensure it validates in tests and CI.

Support currently implemented fields, including relevant:

- Service declarations.
- Module declarations.
- API specification paths.
- Impact depth.
- Possible-edge inclusion.
- Coverage report declarations.

Audit every accepted configuration field.

A critical defect in the previous implementation was that some configuration fields were accepted by the schema but silently ignored.

Every field must either:

1. Be implemented with observable effect, or
2. Produce an explicit unsupported-field warning or validation error.

Do not silently accept a setting that has no effect.

Fields requiring particular disposition include:

- `ignore.paths`.
- `analysis.maxFiles`.
- `analysis.maxSourceBytes`.
- `languageOverrides`.
- `provider`.
- `tests`.

Do not introduce provider execution or arbitrary commands through configuration.

Use ADR-0005 to document applied versus rejected fields.

The effective precedence should be:

```text
CLI option > config value > default
```

Where a field is not applied by the current engine, provide an explicit warning.

## 12.2 Browser IndexedDB

Test actual IndexedDB behavior using `fake-indexeddb`.

Verify:

- Opt-in default off.
- Report-only storage.
- Repository isolation.
- PR isolation.
- Base/head SHA isolation.
- Engine version isolation.
- Schema version isolation.
- Config fingerprint isolation.
- TTL.
- Report count/byte limits.
- Eviction.
- Clear.
- Disable.
- Corrupt entry.
- Unavailable/private browsing.
- Quota errors.

Never store source blobs by default.

Never allow one repository's cached report to be displayed for another repository.

---

# 13. Stage 9 — Scale, diagnostics and security

**Priority: P0/P1**

## 13.1 Graph caps

Enforce:

```text
Maximum nodes: 15,000
Maximum edges: 60,000
```

Create deterministic ordering before cap application.

Return an explicit truncation report.

Do not silently remove graph data.

Add boundary tests at:

- 15,001 nodes.
- 60,001 edges.

## 13.2 Total impact traversal cap

Add a total maximum path budget across all impact seeds, not just a per-seed cap.

Preserve:

- Cycle safety.
- Deterministic traversal.
- Confidence propagation.
- Maximum depth.
- Per-seed limits.
- Total limits.

Report the exact truncation.

Use property tests to verify that total paths never exceed the configured budget.

## 13.3 Large graph UI

At more than 5,000 visible nodes:

- Aggregate services/modules.
- Use lazy expansion.
- Virtualize large lists.
- Preserve a synchronized accessible alternative.

Add a synthetic large-graph test.

Do not assume the graph is performant merely because a small sample renders.

## 13.4 Enforce all documented boundaries

Test:

| Boundary | Expected maximum |
|---|---:|
| Compressed archive | 15 MiB |
| Archive entries | 20,000 |
| Browser selected files | 1,500 |
| Extracted snapshot text | 20 MiB |
| Individual source file | 512 KiB |
| Graph nodes | 15,000 |
| Graph edges | 60,000 |
| Impact depth | 10 |
| Visible graph nodes before aggregation | 5,000 |

Do not bypass a documented cap to improve an external repository result.

## 13.5 Parse-budget disclosure

Both parser adapters must return:

```typescript
{
  parsed,
  candidates,
  skippedByCap
}
```

Prioritize changed files before consuming the parser budget.

Use stable path order for remaining candidates.

Every omitted parse candidate must be reflected in:

- Diagnostics.
- Completeness.
- Truncations.
- Limitations.

A parseable changed file must not silently disappear because unrelated files happened to be sorted earlier.

## 13.6 Diagnostics and correlation

Introduce a run correlation ID.

Use UUID v4.

Allow the caller to supply one.

If absent, generate one for the run.

Propagate it through:

- Browser progress.
- CLI output/diagnostics.
- Action logs and errors.
- Final report metadata.

Include phase timings:

```text
download
parse_base
parse_head
graph
analysis
serialize
```

Include bounded parser counters and truncation counts.

## 13.7 Unified error taxonomy

Create a shared error envelope containing:

- Code.
- Safe message.
- Retryability.
- Correlation ID.

Do not expose:

- Tokens.
- Authorization headers.
- Source excerpts.
- Stack traces.
- Sensitive URLs.
- Internal filesystem paths unnecessarily.

Add cross-runtime error behavior tests.

## 13.8 Performance evidence

Create/update:

`docs/performance-benchmark.md`

Record actual machine/runtime details.

Include:

- Fixture analysis time.
- 10,000-file parse result.
- Graph node/edge count.
- Traversal duration.
- Report serialization time.
- Memory where measurable.
- Browser analysis duration.

A 10,000-file parse smoke benchmark was an explicit roadmap target.

Do not present a single benchmark measurement as statistical p50/p95 performance evidence.

Implement per-package coverage thresholds only when the coverage tooling and its report are genuinely working.

Target the LLD's graph/risk and parser coverage requirements.

Do not claim 100% requirement completion while these thresholds or large-scale benchmark requirements remain open.

---

# 14. Stage 10 — Security and adversarial validation

## 14.1 Malicious source fixture

Create a controlled malicious repository fixture containing:

- Prompt-injection-like instructions.
- HTML `<script>` elements.
- Event-handler attributes.
- Markdown injection.
- Deeply nested source syntax.

Verify using Chromium E2E that:

- Text is escaped.
- No scripts execute.
- No event handlers are created.
- No source-derived HTML becomes executable.
- Parser work remains bounded.
- No repository commands run.
- No AI/tool invocation occurs.

The product must remain deterministic static analysis.

## 14.2 Deep parser nesting

Add a regression involving approximately 120,000 levels of nested syntax.

The parser must terminate safely.

It must not:

- Exhaust the call stack.
- Crash the application.
- Generate an unbounded error payload.
- Return a falsely complete analysis.

Provide bounded diagnostics.

## 14.3 ZIP truncation and adversarial inputs

Fuzz and test:

- Truncated streams.
- Invalid central-directory structures.
- Traversal.
- Symlinks.
- Duplicate/case-colliding paths.
- Excessive entry counts.
- High compression ratios.
- Oversized entries.
- Invalid text encoding.

All archive boundaries must fail safely.

## 14.4 No-execution invariant

Add an end-to-end security assertion that repository source is never executed.

Do not weaken static-analysis boundaries for convenience.

---

# 15. Critical production defect — CommonJS Tree-sitter initialization

**Priority: P0 / Blocking**

During real public PR testing, a critical defect was discovered in the shipped CLI and GitHub Action bundles.

The CommonJS bundle generated by esbuild replaced `import.meta` with an empty object.

`web-tree-sitter` uses:

```typescript
import.meta.url
```

in its runtime initialization path.

The CJS bundle therefore failed to initialize Tree-sitter correctly.

Because the parser adapter converted the initialization error into an unreadable-source result, the CLI/Action could produce a misleading analysis where source files were not actually parsed.

This is a severe correctness problem.

### Required remediation

Inspect:

- `packages/parser-adapters/src/node.ts`
- `packages/parser-adapters/src/index.ts`
- `packages/parser-adapters/src/browser.ts`
- CLI build configuration.
- Action build configuration.
- esbuild settings.

Ensure the Node-side CommonJS build supplies the required `import.meta.url` semantics to the dependency.

Add ADR-0008.

Add two regression guards:

1. Real CLI subprocess analysis must report zero parser errors for a supported fixture.
2. The Action distribution smoke test must reject the broken `import_meta.url` shim.

Do not claim a successful Node build proves parser initialization works.

Run the shipped bundles against actual source fixtures.

Do not suppress the parser error or silently convert every file to an unsupported state.

A real public PR should be the final confirmation.

---

# 16. Real public PR validation

After local correctness and packaging tests pass, validate ChangeTrace against a previously unseen public repository.

Use:

Repository:

`sindresorhus/slugify`

Pull request:

`78`

The validation must use the actual immutable base/head metadata from GitHub.

Recorded controlled snapshot:

```text
Base SHA:
7c318bd1aa4b4affab29761f15a9604323fe2a3b

Head SHA:
9f31d620a761e3a6c5dcea2766c98d9044d1b9c1
```

Run the shipped CLI and shipped GitHub Action bundles.

Verify:

- Both load Tree-sitter correctly.
- Actual source files are parsed.
- No parser errors are introduced by bundle initialization.
- No fixture is substituted.
- Both reports refer to the correct immutable SHAs.
- Results are semantically equivalent after normalizing allowed nondeterministic fields.
- Markdown is byte-identical where expected.
- JSON differences are limited to justified run metadata.

The recorded target result was:

| Metric | Expected observed result |
|---|---:|
| Completeness | COMPLETE |
| Changed files | 4 |
| Parsed files | 4 |
| Changed symbols | 6 |
| Graph nodes | 438 |
| Graph edges | 434 |
| Impact paths | 1 |
| Candidate tests | 1 |
| Parser errors | 0 |
| Findings | 0 |

A zero-finding result is acceptable when the actual analyzed change produces no supported findings.

Do not create artificial findings to make the report appear more valuable.

Record output hashes and normalized comparison hashes.

### Important external-validation boundary

This test is CLI/Action evidence.

It does not establish that browser live analysis works against a real PR.

The browser live flow still requires a configured archive proxy.

Do not claim a browser live public-PR result unless it has actually been executed.

A real hosted GitHub Actions run also remains separately unverified until the participant-controlled workflow has actually been executed.

---

# 17. Documentation and architectural decision updates

Update the following:

```text
README.md
AGENTS.md
docs/implementation-audit.md
docs/implementation-plan.md
docs/implementation-status.md
docs/performance-benchmark.md
docs/remediation-plan.md
```

Add/update:

```text
docs/adr/README.md
docs/adr/0002-browser-ui-stack.md
docs/adr/0003-contract-identity.md
docs/adr/0004-migration-classification.md
docs/adr/0005-config-disposition.md
docs/adr/0007-tracked-action-bundle.md
docs/adr/0008-cjs-import-meta-define.md
```

Create:

`docs/changetrace.example.yml`

The documentation must explain the actual implemented behavior.

Do not claim a feature is complete when configuration warnings disclose that it is not applied.

Ensure the README accurately states:

- Supported languages.
- Unsupported Python behavior.
- Unsupported AsyncAPI behavior.
- Contract analysis limitations.
- Graph confidence semantics.
- Completeness semantics.
- Source retention.
- Caching.
- Browser archive proxy requirement.
- CLI capabilities.
- Action capabilities.
- Whether live public PR analysis has been verified.

Keep product limitations prominent.

Do not advertise release readiness merely because local checks pass.

---

# 18. Evidence Pack maintenance — mandatory after each coherent task

Update:

`docs/codex-evidence-pack/`

The Evidence Pack is part of the engineering deliverable.

### 18.1 Preserve prompts

Create sequential prompt records for:

- Baseline completion assessment.
- Roadmap to full completion.
- Authorization to proceed.
- Any subsequently supplied implementation-specific prompts.

Save exact participant-provided text when available.

Do not fabricate verbatim prompts.

For reconstructed or internally derived instructions, label them accordingly.

### 18.2 task notes

Create records for each major stage:

Task history files:
```text
  09-baseline-assessment-and-roadmap.md
  10-stage-0.6-toolchain-and-stage-1-baseline.md
  11-stage-2-ingestion.md
  12-stage-3-parsing-graph.md
  13-stage-4-contract-completeness.md
  14-stage-5-verification-risk-report.md
  15-stage-7-cli-action-parity.md
  16-remediation-correctness-response.md
  17-remediation-closeout.md
```

Each record must contain:

- Date.
- Starting HEAD.
- Ending HEAD.
- Relevant FR/CT IDs.
- Objective.
- Source files changed.
- Engineering decisions.
- Tests run.
- Exact results.
- Rework.
- Limitations.
- Git state.

### 18.3 Supporting ledgers

Update:

```text
02-session-timeline.md
03-decision-log.md
04-validation-ledger.md
05-requirement-and-progress-status.md
06-integrity-and-provenance.md
07-limitations-and-next-steps.md
README.md
evidence/evidence-pack.json
MANIFEST.sha256
```

Maintain history.

Append corrections rather than silently deleting inaccurate historical records.

Never claim to preserve hidden model reasoning.

Record observable technical rationale and validation evidence.

### 18.4 Evidence provenance

Use distinct labels:

- Participant-provided prompt.
- Codex/OpenCode implementation claim.
- Source inspection.
- Named automated test.
- Manual review.
- Real external PR validation.
- Hosted CI validation.
- Production deployment validation.

Do not treat a prior Evidence Pack statement as proof that source code works.

Recompute the manifest after every completed documentation task.

---

# 19. Required validation matrix

Use the Node 24 / pnpm 10.34.9 toolchain.

After a coherent implementation batch, run focused package tests.

At the final validation gate, execute:

```powershell
pnpm install --frozen-lockfile
pnpm lint
pnpm typecheck
pnpm test
pnpm test:e2e
pnpm build
pnpm verify
```

Also verify:

```powershell
pnpm build:action
node scripts/check-action-dist.mjs
git diff --check
```

Check CLI packaging:

```powershell
pnpm --filter @changetrace/cli pack
```

Use actionlint v1.7.7 for workflow validation.

Use Wrangler local dry-run mode where relevant.

Do not deploy.

## 19.1 Expected final verification

The target implementation should demonstrate:

- All workspace packages typecheck.
- All unit/integration tests pass.
- Chromium UI tests pass.
- Generated distributions are reproducible.
- The CLI subprocess works.
- Action runner tests pass.
- Browser/CLI/Action canonical fixture parity is demonstrated.
- Malicious repository input is inert.
- Cache behavior is isolated and tested.
- Report JSON/Markdown remains consistent.

Do not rerun unrelated successful checks merely because documentation changes.

If an environment-dependent check fails, distinguish an environment problem from a source defect.

---

# 20. Final acceptance and completion gates

Preserve all 65 canonical acceptance test IDs.

Do not invent new CT identifiers.

Status rules:

- Pass: exact acceptance behavior is covered and successfully reproduced.
- Partial: some explicit condition remains incomplete.
- Unverified: no direct acceptance evidence.
- Fail: direct acceptance evidence currently fails.

Partial and Unverified do not count as Pass.

## 20.1 Final acceptance requirements

The final audit must contain CT-001–CT-065.

The recorded closeout target was:

```text
62 Pass
3 Partial
0 Unverified
```

The remaining partial cases were:

- CT-048: manual screen-reader evidence.
- CT-058: controlled hosted manual-dispatch execution.
- CT-065: controlled hosted Actions/artifact and external three-surface parity evidence.

Do not falsely mark these Pass solely from local unit tests.

## 20.2 Requirements still pending

Keep these gaps visible:

- Full application of `ignore.paths`.
- Full application of analysis-specific limits.
- Language overrides.
- Complete configured test mappings.
- Dedicated p50/p95 benchmark evidence.
- Package coverage thresholds.
- Large-repository benchmark fixture.
- Manual screen-reader audit.
- Real hosted GitHub Action run.
- Final browser-live public PR verification.
- Actual deployment and release.

Some configuration settings may be accepted by the schema but only disclosed as unapplied.

These must never silently affect behavior.

## 20.3 Production-readiness definition

Full production readiness requires more than passing CT cases.

Use five closure gates:

**G1 — Acceptance**

All CT-001–CT-065 pass.

**G2 — Defects**

D-01 through D-12 are closed with regression evidence.

Zero unresolved P0/P1 defects.

**G3 — Requirements**

Every in-scope FR/NFR is implemented, tested or explicitly re-baselined with an ADR.

**G4 — External evidence**

Real public PR, hosted Action, three-surface parity, malicious-source, cache, capabilities and accessibility evidence are recorded.

**G5 — Release engineering**

The actual release gates have evidence, generated bundles match source, documents agree, and authorized deployment has been successfully smoke-tested.

All five gates must be satisfied at the same verified commit to claim full release readiness.

Do not report an aggregate percentage as a substitute for these gates.

---

# 21. Deployment restrictions

The deployment plan describes how to deploy ChangeTrace, but implementation completion does not authorize production operations.

Remain strictly within local implementation and validation.

Do not:

- Configure a real Cloudflare account.
- Deploy Pages.
- Deploy the Worker.
- Publish packages.
- Create a release.
- Publish Docker images.
- Add secrets.
- Enable billing.
- Create cloud infrastructure.
- Claim a deployed live URL.

These require explicit separate authorization.

The README must explicitly state that the live browser flow requires a separately configured archive proxy when that is still the case.

The offline synthetic sample must remain fully usable without the proxy.

---

# 22. Final response requirements

At completion, provide a detailed report with the following sections.

## A. Work completed

Summarize the major implementation workstreams:

- Ingestion.
- Parser and source graph.
- Contract analysis.
- Test discovery and coverage.
- Risk and reporting.
- Configuration.
- Browser UI.
- CLI.
- GitHub Action.
- Security.
- Performance.
- Evidence Pack.

Include exact source file paths.

## B. Defect-remediation ledger

Provide every D-01 through D-12 defect with:

- Severity.
- Original behavior.
- Fixed behavior.
- Regression test.
- Validation result.

A defect must not be closed without named evidence.

## C. Functional requirement audit

Provide FR-001–FR-034 status.

Defer P2/P3 requirements according to the LLD.

## D. Acceptance audit

Provide CT-001–CT-065, each with:

- Name.
- Status.
- Test file.
- Test name.
- Last successful command.
- External/manual limitation.

Ensure totals add to exactly 65.

## E. Separate completion metrics

Report independently:

- Requirement-weighted implementation percentage.
- Strict CT acceptance percentage.
- Defects closed/pending.
- Requirement gaps closed/pending.
- Release gates satisfied/pending.

Do not combine the metrics.

## F. Real repository validation

Include:

- Repository and PR.
- Immutable base/head SHAs.
- Changed/parsed files.
- Graph counts.
- Candidate tests.
- Parser errors.
- Findings.
- JSON/Markdown hashes.
- CLI/Action parity evidence.

State explicitly that browser live analysis and hosted Actions remain unverified if applicable.

## G. Validation results

Provide:

- Node/pnpm versions.
- Lint.
- Typecheck.
- Unit/integration tests.
- E2E.
- Build.
- Action distribution.
- CLI package.
- Workflow audit.
- Benchmark.
- Security test results.

## H. Known limitations

Do not hide:

- Unapplied configuration settings.
- Manual accessibility checks.
- Coverage thresholds.
- Large-repository testing gaps.
- Hosted GitHub Action gaps.
- Browser archive-proxy dependency.
- Missing deployment.

## I. Evidence Pack

List prompt, session, decision and validation documents.

Verify `MANIFEST.sha256`.

## J. Git state

Provide:

```powershell
git status --short --branch
git rev-parse HEAD
git diff --stat
git diff --cached --stat
```

Explicitly state whether anything was staged, committed, pushed, tagged, published or deployed.

---

# Execution instruction

Start by verifying the LLD and current working tree.

Establish the actual baseline before touching source.

Prioritize correctness defects that can produce misleading reports, especially oversized blobs, silent parser truncation, incorrect contract identity, false service counts and broken shipped parser initialization.

Then complete the ingestion, graph, contract, verification, risk and reporting workstreams.

Finish runtime parity, UI review surfaces, caching, security and evidence validation.

Run the real unseen public PR through the shipped CLI and Action bundles only after their parser initialization has been independently proven.

Maintain the Evidence Pack after every coherent stage.

Do not lower test expectations to achieve higher percentages.

Do not invent historical records, test output, benchmark measurements or external-validation results.

Do not claim deployment readiness when deployment has not been performed.

**The final objective is a coherent, deterministic and evidence-backed ChangeTrace product in which real repository changes can be analyzed consistently, every limitation is disclosed, every risk factor is explainable, and the actual shipped CLI and GitHub Action produce trustworthy results on repositories that were not built into the sample fixtures.**

## Archive notes

None.

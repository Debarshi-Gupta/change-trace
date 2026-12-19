# Prompt 08 — Continue remaining P0/P1 implementation

## Record metadata

- **Date:** 2026-12-06
- **Commit:** #7
- **Implementation environment:** Existing local ChangeTrace workspace
- **Project:** ChangeTrace
- **Repository:** [https://github.com/Debarshi-Gupta/change-trace](https://github.com/Debarshi-Gupta/change-trace)

## User prompt text

## Mission

Continue implementing ChangeTrace in the existing repository and existing Codex session.

The previous implementation has established the fundamental analysis infrastructure, including:

- Tree-sitter-based Java, TypeScript and JavaScript parsing.
- Immutable base/head repository snapshots.
- Evidence-bearing source dependency graphs.
- Bounded reverse-impact traversal.
- OpenAPI 3.0/3.1 comparison foundations.
- Java JUnit and TypeScript Vitest test discovery.
- Indexed-scope verification-gap reporting.
- Deterministic risk calculation.
- Browser, CLI and GitHub Action runtime foundations.
- Static-first reporting and downloadable reports.

However, several critical connections between these capabilities remain incomplete.

**The primary objective of this task is to connect OpenAPI contract changes to actual source-code consumers, represent those relationships in the dependency graph, propagate their impact into test discovery and risk assessment, and make the resulting report sufficiently detailed to explain every finding through source evidence.**

Also close the directly related acceptance gaps in OpenAPI comparison, graph traversal, GitHub ingestion, ZIP archive validation and Markdown reporting.

Do not rewrite existing working subsystems. Extend the existing architecture and preserve compatibility with the selected LLD.

The expected end-to-end workflow is:

```text
Immutable Base / Head Snapshots
              |
              v
       Changed File Analysis
              |
              v
       OpenAPI Comparison
              |
              v
      Changed API Operations
              |
              v
    Source Consumer Identification
              |
              v
     Evidence-Backed Graph Edges
              |
              v
       Reverse Impact Analysis
              |
              v
     Candidate Test Discovery
              |
              v
       Verification Gaps
              |
              v
       Risk Calculation
              |
              v
    Evidence-Complete Report
```

The report must be based on the actual supplied snapshots and parsed source evidence. Do not insert synthetic consumers, predefined impact paths or fabricated test associations into live analysis results.

---

## 1. Authority, workspace and implementation constraints

### 1.1 Specification authority

Read the actual `CHANGETRACE_LLD.md` before modifying anything.

Confirm:

- Specification version.
- SHA-256 hash.
- Relevant functional requirements.
- Associated acceptance tests.
- Existing report schema.
- OpenAPI compatibility requirements.
- Graph semantics and evidence requirements.
- Risk calculation rules.

The selected baseline is Version 1.0, with expected SHA-256:

`2F575E4AD54B287B91135D0F74BD48648B1B51A426457018ACD47B678A60A6B4`

Do not replace the specification or change acceptance requirements to make the implementation appear complete.

FR-014–016 cover OpenAPI parsing, compatibility and source-backed consumer mapping.

FR-019–020 cover risk assessment and reporting.

FR-010–012 cover dependency graphs, resolution and impact traversal.

FR-002–004 cover GitHub metadata, changed-file ingestion and immutable repository snapshots.

Use the precise requirement definitions in the actual LLD rather than relying exclusively on these summaries.

### 1.2 Workspace preservation

Continue in the existing local `D:\change-trace` workspace, or the actual existing workspace path.

Do not clone or recreate the project.

Start by inspecting:

```powershell
git status --short --branch
git rev-parse HEAD
git diff --stat
git diff --cached --stat
```

Identify all existing user modifications.

The expected implementation baseline for this task is the parent commit:

`00f6c86721d32f22f922176a4258522e9b69e65e`

Do not force the local repository to this revision. Verify the actual starting state and preserve any work already present.

### 1.3 Git and deployment restrictions

The following operations are strictly prohibited:

- `git add`
- `git commit`
- `git push`
- Branch creation or switching
- PR creation
- Tag or release creation
- Package publication
- Cloudflare Pages deployment
- Cloudflare Worker deployment
- Production infrastructure mutation

The user will perform Git and deployment operations manually.

You may regenerate the tracked GitHub Action distribution bundle from its source build process when required.

---

## 2. Critical implementation area A — Source-backed OpenAPI consumer mapping

**Priority: P1 / Critical**

This is the most important feature of the task.

Currently, ChangeTrace can detect changes in OpenAPI documents, but identifying a potentially affected source-code consumer is not sufficiently integrated into the analysis pipeline.

Implement source-backed consumer identification using the existing Tree-sitter parsing infrastructure.

Do not introduce a new parser, a separate heuristic-only dependency engine or compiler-based execution.

### 2.1 Extract OpenAPI operation identity

For each changed OpenAPI operation:

- Identify the HTTP method.
- Identify the route.
- Extract its `operationId`, when present.
- Retain its specification path.
- Retain base and head snapshot SHA references.
- Associate the operation identity with every applicable compatibility finding.

Normalize operation identity consistently.

For example:

```yaml
paths:
  /orders/{id}:
    get:
      operationId: getOrder
```

Expected logical operation identity:

```text
GET /orders/{id}
```

Expected operation identifier:

```text
getOrder
```

Support the HTTP methods defined by OpenAPI.

Do not treat arbitrary keys inside a path object as HTTP operations.

Handle operations whose `operationId` is missing or invalid without producing false consumer associations.

Ensure operation identity remains deterministic across the base and head comparison.

### 2.2 Identify exact source consumers

Use the already-parsed head snapshot.

A source declaration should qualify as a confirmed consumer only when the available syntax evidence establishes the following relationship:

1. A parsed source file imports the exact OpenAPI `operationId`.
2. The same parsed source file contains a `CALLS` reference matching that identifier.
3. The call is associated with a parsed declaration through its owner/qualified-name information.
4. That declaration can be resolved to a stable graph node.
5. The import and call belong to the actual head snapshot.

For example:

```typescript
import { getOrder } from "./generated/orders";

export function loadOrder() {
  return getOrder();
}
```

Given an OpenAPI operation with `operationId: getOrder`, the expected consumer is the `loadOrder` declaration.

The analysis must retain separate evidence for:

- The exact import statement.
- The exact call expression.
- The source declaration containing the call.
- The source file.
- The head snapshot SHA.
- The source line and column ranges.

Represent these as evidence records using the existing `EvidenceRef` structure.

Evidence kinds should distinguish:

```text
AST_IMPORT
AST_CALL
```

Generate stable, unique evidence IDs using the existing conventions.

Use the existing `declarationNodeId` helper from the source graph implementation rather than inventing an unrelated node identity scheme.

### 2.3 Confidence classification

Use the following confidence rules.

**CONFIRMED**

Only when the exact imported operation identifier and the matching parsed call are established within a resolvable source declaration.

**POSSIBLE**

When only source/specification path or name similarity suggests a relationship.

For heuristic matching:

- Extract meaningful tokens from the specification path and operation.
- Exclude generic HTTP and OpenAPI terms.
- Match against source paths.
- Preserve deterministic ordering.
- Create explicit heuristic evidence.
- Explain that API usage was not confirmed.

The limitation must clearly communicate:

"Possible consumer candidates are based only on source/spec path-name similarity; API usage was not confirmed."

The associated graph edge must retain that limitation.

**UNKNOWN**

When no consumer can be established.

In that situation, report:

"No consumer was confirmed in the indexed supported scope."

Do not create a fake consumer merely to ensure that every contract finding has an impacted node.

Important:

An occurrence of `getOrder()` without the corresponding import must not qualify as a confirmed generated-client consumer.

A file named `OrderClient.ts` must not qualify as a confirmed consumer solely because the specification refers to `/orders`.

A matching function name must not establish runtime API connectivity.

### 2.4 Contract report integration

Extend the existing OpenAPI finding/report representation to include:

- `consumerNodeIds`
- `consumerConfidence`
- Consumer evidence IDs
- Existing finding limitations

Ensure `consumerConfidence` uses the existing confidence schema.

Preserve backward compatibility with existing Version 1 report data.

Older report objects that do not contain `consumerConfidence` must continue to validate, defaulting the field to:

```text
UNKNOWN
```

Do not introduce an unnecessary schema-version migration merely to support this optional metadata.

---

## 3. Critical implementation area B — OpenAPI compatibility expansion

**Priority: P1 / High**

Expand the current OpenAPI comparison engine without breaking existing compatibility classifications.

The engine must operate on the actual base and head documents.

Support OpenAPI 3.0 and 3.1.

Support both YAML and JSON document representations.

### 3.1 Request schema compatibility

Add comparisons for existing request properties.

Detect:

- Request property type narrowing.
- Request enum value removal.
- Request nullability narrowing.
- Existing required-property additions.

Expected finding identifiers include:

```text
OPENAPI-REQUEST-PROPERTY-TYPE-NARROWED
OPENAPI-REQUEST-ENUM-VALUE-REMOVED
OPENAPI-REQUEST-NULLABILITY-NARROWED
OPENAPI-REQUEST-PROPERTY-REQUIRED
```

A request property changing from `string` to `integer` should produce a breaking compatibility finding when the LLD's comparison semantics establish incompatibility.

A removed previously accepted enum value must be identified.

A property that previously accepted null but no longer does must be identified.

Avoid comparing only the `required` arrays. The previous implementation already handled requiredness; extend it to compare the actual property schemas as well.

### 3.2 Response schema compatibility

Extend response comparisons to detect:

- Removed numeric HTTP response statuses.
- Response property type changes.
- Response nullability narrowing.
- Response nullability widening.
- Response property format changes.
- Existing response enum removals and additions.
- Existing response property removals and optional additions.

Expected rule IDs include:

```text
OPENAPI-RESPONSE-STATUS-REMOVED
OPENAPI-RESPONSE-PROPERTY-TYPE-CHANGED
OPENAPI-RESPONSE-NULLABILITY-NARROWED
OPENAPI-RESPONSE-NULLABILITY-WIDENED
OPENAPI-RESPONSE-PROPERTY-FORMAT-CHANGED
OPENAPI-RESPONSE-ENUM-VALUE-REMOVED
```

Apply the appropriate severity and confidence according to the LLD.

Do not automatically classify every response status removal or optional response change as a confirmed breaking change.

### 3.3 OpenAPI nullability handling

Handle both OpenAPI 3.0 and 3.1 representations.

OpenAPI 3.0 may express nullability using:

```yaml
type: string
nullable: true
```

OpenAPI 3.1 may express it using:

```yaml
type:
  - string
  - "null"
```

Implement compatible type and nullability helpers.

For schemas containing a type array, identify the non-null type only when it can be determined unambiguously.

Do not incorrectly interpret an ambiguous union as a single concrete type.

### 3.4 Reference handling

Preserve existing local `$ref` resolution.

Maintain recursion/depth boundaries.

Do not fetch external references over the network.

Unresolved or unsupported references must produce explicit limitations rather than silently being treated as compatible.

Maintain deterministic finding identifiers and evidence references for both snapshots.

### 3.5 Compatibility regression fixtures

Create focused tests covering:

1. OpenAPI 3.0 YAML.
2. OpenAPI 3.1 YAML.
3. OpenAPI 3.0 JSON.
4. OpenAPI 3.1 JSON.
5. Removed response status.
6. Request type narrowing.
7. Request enum removal.
8. Request nullability narrowing.
9. Response nullability narrowing.
10. Response nullability widening.
11. Response format changes.
12. Existing optional response property behavior.
13. Existing response enum behavior.
14. Existing operation-level authentication tightening.
15. External reference limitations.

Preserve all previously passing OpenAPI tests.

---

## 4. Critical implementation area C — Contract graph integration and reverse impact

**Priority: P0/P1**

OpenAPI consumer findings must become actual graph relationships.

A contract finding existing independently in the report is not enough.

### 4.1 Introduce API operation graph nodes

For every relevant contract finding, create an API operation node using a deterministic identity.

Expected identity convention:

```text
API_OPERATION:GET /orders/{id}
```

The graph node should include:

- Node ID.
- Node type `API_OPERATION`.
- Human-readable operation label.
- Associated specification path, when available.
- Change/confidence metadata.

Avoid generating duplicate nodes for the same operation identity.

### 4.2 Introduce CONSUMES edges

For each identified consumer, create a graph relationship:

```text
Consumer Declaration -> API Operation
```

The dependent-to-provider direction must be maintained.

Expected edge properties:

- Stable edge ID.
- Consumer declaration as `from`.
- API operation as `to`.
- Type `CONSUMES`.
- Confidence.
- Detector identifier.
- Rule version.
- Source evidence.
- Heuristic limitations, where applicable.

Use these detector identifiers:

```text
openapi-operationId-client-reference
contract-path-name-heuristic
```

An exact evidence-backed relationship uses the first detector.

A name/path-only candidate uses the second detector and remains `POSSIBLE`.

Do not silently promote heuristic relationships.

### 4.3 Head-only reverse-impact traversal

Audit the existing source graph construction carefully.

A critical distinction must be maintained:

- Base relationships provide historical/baseline context.
- Head relationships establish the current dependency structure.

Do not use stale base-only imports to establish present-day consumers.

Build the current impact traversal from:

```text
Head source graph edges
+
Contract consumer edges
```

Retain the existing union graph and its base/head evidence where required for comparison and historical context.

Use changed files and changed API operation nodes as impact seeds.

The reverse-impact traversal must include relevant possible-confidence edges according to the existing configuration.

### 4.4 Improve traversal completeness reporting

The existing traversal has bounded depth and maximum paths per seed.

Extend it so it can return both:

```typescript
{
  paths: ImpactPath[];
  truncated: boolean;
}
```

Introduce a detailed traversal function while preserving the existing `traceReverseImpact()` API for callers that expect only an array of paths.

Requirements:

- Preserve deterministic traversal ordering.
- Prevent cycles.
- Respect configured depth.
- Respect configured path limits.
- Clamp invalid limits safely.
- Detect whether unexplored relationships actually remain.
- Do not report truncation merely because a traversal reached a leaf at the configured depth.
- Set `truncated` when additional eligible incoming paths were actually excluded by a bound.

Propagate truncation into:

- `completeness.truncations`
- `diagnostics.warnings`

Use explicit messaging indicating that reverse-impact results are incomplete because a traversal bound was reached.

A bounded traversal must never be presented as a complete graph analysis.

### 4.5 Impact finding integration

For each contract finding, populate:

- Impacted consumer node IDs.
- Associated changed API operation node.
- Evidence IDs.
- Relevant impact path IDs.
- Related contract IDs.
- Associated candidate-test IDs.
- Recommended actions.
- Limitations.

Resolve source paths from declaration/file node IDs consistently.

Only attach tests that are genuinely associated with the relevant impacted consumer declarations.

Do not attach unrelated tests merely because they exist in the repository.

---

## 5. Critical implementation area D — Verification scope and test association

**Priority: P1**

The existing JUnit/Vitest discovery implementation already identifies candidate tests from changed production source paths.

Extend that mechanism to include actual contract consumers.

Construct the verification scope from:

```text
Changed source paths
+
Resolved contract consumer source paths
```

Deduplicate and sort the resulting paths deterministically.

Pass this expanded scope into the existing `discoverTests()` implementation.

Reuse existing source graph import edges and evidence.

Do not create an independent test resolver.

### 5.1 Test discovery requirements

Maintain support for the existing Java and TypeScript test conventions.

The implementation should continue to discover:

- Java `Test`, `Tests` and `IT` files.
- Vitest/Jest-style `.test` and `.spec` files.
- Existing supported `__tests__` layouts.

Preserve the association confidence rules:

- Unique direct import/reference: evidence-backed association.
- Same-module or layout convention: lower confidence.
- Filename/naming similarity alone: heuristic, not confirmed.

The report must distinguish test discovery from test execution.

ChangeTrace does not execute repository tests.

### 5.2 Verification gaps

Generate missing-test gaps for the entire verification scope, not just directly changed production source files.

If a confirmed API consumer has no matching test in the indexed snapshot, generate a verification gap for that consumer.

Use the exact scope-qualified wording:

"No matching test found in the indexed scope for [path]. This is not proof that no test exists outside the indexed snapshot."

Never claim that a repository has no tests globally.

Never claim that a test failed, passed or executed merely because a candidate association exists.

### 5.3 Required end-to-end test

Create a controlled test fixture with:

- An OpenAPI document.
- A generated-client operation identifier.
- A TypeScript source consumer.
- A source import of that operation.
- A call inside a named declaration.
- A breaking OpenAPI change.
- No matching test.

Assert that the final report includes:

1. Breaking contract finding.
2. Confirmed consumer.
3. AST import evidence.
4. AST call evidence.
5. API operation graph node.
6. CONSUMES edge.
7. Reverse-impact path.
8. Impacted node in the finding.
9. Associated verification gap.
10. Appropriate risk recommendation.

Also verify that merely matching source/specification names produces only a `POSSIBLE` relationship.

---

## 6. Critical implementation area E — Risk integration

**Priority: P1 / Critical**

Risk calculation must consume the actual integrated analysis outputs.

Previously, the risk model was too disconnected from contract consumers and unsupported changed areas.

Connect it to:

- Confirmed breaking contracts.
- Probable breaking contracts.
- Confirmed consumers.
- Probable/possible consumers.
- Deep impact paths.
- Services with verification gaps.
- Services with candidate tests.
- Configuration changes.
- Database migration changes.
- Unsupported intersecting changes.
- Parser errors on changed files.
- Insufficient evidence.
- Reverse traversal completeness.

### 6.1 Risk factor integration

Maintain the LLD's deterministic scoring rules.

The following factor identifiers should be represented:

```text
OPENAPI_CONFIRMED_BREAKING
OPENAPI_PROBABLE_BREAKING
CONFIRMED_IMPACT
PROBABLE_IMPACT
DEEP_IMPACT
VERIFICATION_GAP
CANDIDATE_WITHOUT_EXECUTION_EVIDENCE
CONFIGURATION_CHANGE
UNSUPPORTED_IMPACT_AREA
CHANGED_FILE_PARSER_ERROR
```

Apply the prescribed LLD scoring limits and caps.

Do not introduce arbitrary scoring adjustments simply to make the resulting risk index appear more convincing.

Risk must remain deterministic and explainable.

Retain the explicit caveat:

"This score is a deterministic review heuristic, not a calibrated probability of failure or release safety."

### 6.2 Confidence-aware consumer aggregation

Aggregate impacted consumers by distinct node identity.

Avoid double-counting the same consumer when it appears through multiple paths or contract findings.

Maintain separate confirmed and lower-confidence consumer sets.

Do not accidentally convert a `POSSIBLE` consumer into a confirmed one when calculating aggregate impact.

### 6.3 Insufficient evidence must override an apparently safe score

A significant issue must be handled correctly:

A repository can contain several successfully resolved source relationships while still containing substantial unsupported changed scope.

For example:

- Five changed files.
- Three supported TypeScript files.
- Two unsupported Python files.
- One successfully resolved dependency path.

The existence of the resolved path must not hide the unsupported portion of the analysis.

Unsupported intersecting areas must contribute to the risk model.

When required evidence is missing, `INSUFFICIENT_EVIDENCE` must override a misleadingly reassuring recommendation.

Use the LLD threshold and completeness rules rather than an isolated resolved path.

### 6.4 Recommendation states

Preserve the existing recommendation states:

```text
BLOCKED_PENDING_VERIFICATION
CAUTION
READY_FOR_VERIFICATION
INSUFFICIENT_EVIDENCE
```

Do not equate `READY_FOR_VERIFICATION` with safe-to-release or production readiness.

Add regression scenarios for:

- Breaking API + confirmed consumer + no candidate test.
- Possible consumer with lower confidence.
- Unsupported changed area despite successful graph resolution.
- Multiple verification gaps.
- Deterministic scores.
- Maximum risk index of 100.

---

## 7. Critical implementation area F — Markdown report and schema compatibility

**Priority: P1**

The JSON report already provides structured analysis information. Expand the Markdown export so that the exported artifact contains the important evidence needed for human review.

Modify the existing reporting implementation instead of creating a parallel renderer.

### 7.1 Required report sections

The Markdown report should include:

1. Report metadata.
2. Release recommendation.
3. Risk index and caveat.
4. Change summary.
5. Findings.
6. Contract findings.
7. Impact paths.
8. Candidate tests.
9. Verification gaps.
10. Risk factors.
11. Evidence index.
12. Limitations.

The contract section must include:

- Severity.
- Rule identifier.
- API operation.
- Schema/property.
- Finding confidence.
- Consumer confidence.
- Consumer node IDs.
- Evidence IDs.
- Limitations.

Impact paths must include:

- Seed node.
- Impacted node.
- Depth.
- Confidence.
- Edge IDs.

Candidate tests must include:

- Test path.
- Framework.
- Association.
- Confidence.
- Evidence IDs.

The verification-gap section must retain its indexed-scope limitation.

The evidence index should expose:

- Evidence ID.
- Source path.
- Line and column when available.
- Evidence kind.
- Snapshot SHA.

### 7.2 Security and information disclosure

Markdown reports may contain untrusted repository titles, paths, descriptions and identifiers.

Escape source-derived values using the existing safe escaping approach.

Do not emit raw source-code excerpts into the report.

The report should provide evidence references and source locations, not duplicate source contents.

Continue explicitly stating:

```text
Tests executed by ChangeTrace: 0
```

Candidate tests must never be represented as executed tests.

### 7.3 Backward compatibility

Add the missing `consumerConfidence` default to the Zod report schema.

Validate that existing cached Version 1 reports without the field continue to parse.

The fallback must be:

```text
UNKNOWN
```

Add a regression test using an older report object.

### 7.4 Synthetic sample

Update the sample report in:

`apps/web/src/ui/App.tsx`

Ensure that the sample includes the newly required consumer-confidence metadata.

Keep the sample clearly labelled as synthetic.

Do not treat sample graph entries as actual source-analysis evidence.

---

## 8. Implementation area G — GitHub ingestion hardening

**Priority: P0 / High**

Address directly related ingestion acceptance gaps.

### 8.1 Missing fork head validation

Inspect the existing `GitHubPublicClient.getPullRequest()` implementation.

Before accepting a pull request as analyzable, validate that:

- A valid immutable 40-character head SHA is present.
- The head repository metadata is available.
- The head repository's full name is valid.

If the head is unavailable, throw an actionable:

```text
HEAD_COMMIT_UNAVAILABLE
```

The error should explain that GitHub did not provide an accessible immutable head commit and repository.

Do not silently substitute:

- A merge commit.
- The base SHA.
- A branch name.
- An alternate commit.
- Any guessed revision.

Immutable snapshot provenance must be maintained.

### 8.2 Closed and merged PR state

Preserve both:

- Pull request state.
- Merged status.

Test the case of a closed and merged pull request.

Do not infer merged status merely from a closed state.

### 8.3 Changed-file pagination

Verify pagination over multiple pages.

Use a deterministic 205-file fixture:

- Page 1: 100 files.
- Page 2: 100 files.
- Page 3: 5 files.

Ensure that:

- All 205 entries are preserved.
- Exactly three page requests occur.
- Page 3 is actually requested.
- No entries are lost between pages.
- The result does not incorrectly indicate truncation.

Preserve the existing maximum-file cap and truncation behavior.

Do not fetch unlimited pages when the configured cap has already been reached.

---

## 9. Implementation area H — ZIP archive security and source classification

**Priority: P0 / High**

Improve the existing browser archive parser without replacing its current ZIP implementation.

### 9.1 Case-insensitive path collisions

The existing parser rejects duplicate normalized paths.

Extend this to reject paths that would collide on case-insensitive filesystems.

Compare paths using:

1. Unicode NFC normalization.
2. Lowercase normalization.
3. Collision detection against previously seen paths.

Preserve the original path spelling for informative error messages.

For example, the following must be rejected:

```text
Project/src/Order.java
project/src/order.java
```

Use the existing archive error category:

```text
ARCHIVE_PATH_REJECTED
```

### 9.2 Truncated central directory

Add a ZIP fixture containing an incomplete central directory.

The parser must reject it with an actionable archive-invalid error.

Do not allow partially parsed source files to enter analysis after malformed ZIP structure is detected.

### 9.3 Git LFS pointer files

Detect Git LFS pointer content.

An LFS pointer must not be treated as the actual Java/TypeScript source file.

Instead:

- Exclude it from parsed source files.
- Add it to the skipped-file collection.
- Explain that the LFS object has not been hydrated.

Expected reason:

```text
lfs_pointer_not_hydrated
```

Do not attempt to retrieve the external LFS object.

### 9.4 ZIP symlink validation

Add a ZIP fixture representing a symbolic link through its external attributes.

Reject it before accepting it as a normal source file.

Use the existing unsafe archive path/type error handling.

### 9.5 Compression-ratio protection

Test a highly compressible file with a controlled, restrictive maximum compression ratio.

Verify that the archive parser rejects the file with:

```text
ARCHIVE_TOO_LARGE
```

Keep the default production limits unchanged unless the LLD explicitly requires an update.

### 9.6 Entry-count enforcement

Add a small fixture with two entries and inject a maximum entry count of one.

Verify that the archive is rejected.

Use injected test limits instead of allocating thousands of unnecessary files.

### 9.7 Preserve existing protections

Do not weaken existing handling for:

- Absolute paths.
- Traversal paths.
- Invalid normalized paths.
- Oversized archives.
- Expanded-byte limits.
- Individual file-size limits.
- Unsupported file types.
- Encrypted archives.
- Malformed ZIP content.

---

## 10. Testing requirements

Implement focused tests alongside each coherent feature.

Avoid relying solely on an aggregate unit-test count.

### 10.1 Analysis-core tests

Extend:

`packages/analysis-core/src/index.test.ts`

Required scenarios:

- OpenAPI JSON 3.0.
- OpenAPI JSON 3.1.
- Request property type narrowing.
- Request enum removal.
- Request nullability narrowing.
- Response status removal.
- Response nullability narrowing and widening.
- Response format changes.
- Exact imported `operationId` consumer.
- AST import evidence.
- AST call evidence.
- Correct declaration graph node.
- Confirmed CONSUMES edge.
- Reverse-impact path.
- Possible name/path-only consumer.
- No falsely confirmed consumer.
- Contract consumer included in test-verification scope.
- Breaking contract + consumer + verification-gap risk.
- Unsupported changed scope forces insufficient evidence.
- Traversal depth and path truncation.
- No false truncation at a leaf.
- Base-only relationships do not produce current head impact paths.

### 10.2 Reporting tests

Extend:

`packages/reporting/src/index.test.ts`

Verify:

- Legacy Version 1 report parsing.
- Missing consumer confidence defaults to UNKNOWN.
- Contract section appears in Markdown.
- Consumer confidence is visible.
- Impact paths appear.
- Candidate tests appear.
- Verification gaps appear.
- Risk factors appear.
- Evidence line and column metadata appear.
- Source excerpts are not included.
- Untrusted titles and Markdown-sensitive values are escaped.

### 10.3 GitHub-client tests

Extend:

`packages/github-client/src/index.test.ts`

Verify:

- Closed + merged pull request.
- Missing immutable fork-head SHA.
- Missing head repository metadata.
- No alternate commit substitution.
- Three-page pagination.
- 205 files retained.

### 10.4 Runtime-browser archive tests

Extend:

`packages/runtime-browser/src/index.test.ts`

Verify:

- Case-colliding paths.
- Unicode-normalized path collisions.
- Truncated central directory.
- LFS pointer exclusion.
- ZIP symlink rejection.
- Compression-ratio rejection.
- Entry-count rejection.

Use controlled limits and deterministic fixtures.

### 10.5 Regression testing

Preserve all existing passing tests across:

- Parser adapters.
- Analysis core.
- Contracts.
- GitHub client.
- Browser runtime.
- Reporting.
- CLI.
- GitHub Action.
- Web application.

A new implementation must not regress the existing live analysis flow or offline sample.

---

## 11. Runtime and generated artifact integration

Ensure the implementation remains compatible with all existing execution surfaces.

### 11.1 Shared engine

All analysis logic must remain in the shared TypeScript analysis engine.

Do not duplicate OpenAPI mapping, graph traversal or risk logic inside:

- The React application.
- Browser Worker.
- CLI.
- GitHub Action.

They must consume the same canonical analysis behavior.

### 11.2 GitHub Action distribution

After modifying shared engine code:

Regenerate:

`action/dist/index.js`

Use the repository's existing build process.

Do not manually reproduce or independently edit bundled logic.

Verify:

- The Action is using the regenerated source bundle.
- Existing Node 24 runtime requirements remain intact.
- Read-only permissions remain unchanged.
- No PR comments or writes are introduced.

Do not introduce `pull_request_target`.

### 11.3 Browser runtime

Ensure that:

- Browser archive parsing uses the same updated collision and LFS handling.
- Browser analysis receives the updated report schema.
- Existing Web Worker behavior remains intact.
- Older cached reports remain compatible.
- No new hosted analysis backend is introduced.

---

## 12. Evidence Pack maintenance

The Evidence Pack is part of the implementation deliverable.

Update:

`docs/codex-evidence-pack/`

Record this task as a separate coherent implementation session.

### 12.1 Prompt preservation

Save the exact implementation prompt used for this session under:

`docs/codex-evidence-pack/prompts/`

Use the next available sequential filename and update the prompt register.

Do not replace earlier prompts or silently modify their historical content.

### 12.2 task note

Add a concise task note covering the completed work, validation, and limitations.

Include:

- Task date.
- Starting HEAD.
- Ending HEAD.
- Related functional requirements.
- Related acceptance test IDs.
- Files changed.
- Implementation summary.
- Observable engineering decisions.
- Tests executed.
- Exact test results.
- Remaining limitations.
- Final Git state.

### 12.3 Update supporting documents

Where relevant, update:

```text
02-session-timeline.md
03-decision-log.md
04-validation-ledger.md
05-requirement-and-progress-status.md
06-integrity-and-provenance.md
07-limitations-and-next-steps.md
README.md
MANIFEST.sha256
```

Record the design decisions behind:

1. Exact imported operationId matching.
2. AST-based evidence requirements.
3. Possible-confidence heuristic mapping.
4. Consumer-to-provider CONSUMES edge direction.
5. Head-only impact traversal.
6. Explicit traversal truncation.
7. Unsupported changed areas contributing to insufficient evidence.
8. Unicode-normalized, case-insensitive archive collision detection.

Preserve historical records.

Never claim to capture hidden reasoning or private model chain-of-thought. Record observable implementation reasoning, engineering decisions and evidence only.

Recalculate the Evidence Pack manifest hashes after modifications.

---

## 13. Validation strategy

Do not repeatedly execute the complete workspace test suite after every small change.

Use the following process.

### Phase 1 — Focused validation

After each coherent implementation batch, run only its affected package tests.

Examples:

```powershell
pnpm --filter @changetrace/analysis-core test
```

```powershell
pnpm --filter @changetrace/github-client test
```

```powershell
pnpm --filter @changetrace/runtime-browser test
```

```powershell
pnpm --filter @changetrace/reporting test
```

Fix any failures before moving forward.

### Phase 2 — Full workspace validation

At the end, validate the complete workspace.

Expected runtime:

- Node 24.x.
- Repository-pinned pnpm version.
- No Node engine overrides.

Run:

```powershell
pnpm lint
pnpm typecheck
pnpm test
pnpm test:e2e
pnpm build
```

Also run:

```powershell
git diff --check
```

Use Wrangler local dry-run functionality where relevant.

Do not deploy.

### Phase 3 — Action and artifact verification

Verify that:

- Action bundle regeneration succeeds.
- The generated bundle contains the latest shared-engine implementation.
- Report schemas validate.
- Markdown serialization works.
- The sample report remains valid.
- Existing CLI and Action interfaces have not been accidentally broken.

Where possible, run an Action metadata/build validation.

Do not claim actual GitHub-hosted Action parity unless such a run has genuinely been performed.

### Phase 4 — External validation boundaries

Do not fabricate results for:

- Live public GitHub PR analysis.
- Actual GitHub-hosted Action execution.
- Production deployment.
- Performance benchmarking.
- Comprehensive security fuzzing.

When the environment does not permit these checks, mark them Unverified.

---

## 14. Acceptance criteria

The primary deliverable should demonstrate that a breaking OpenAPI change can be connected to an actual source consumer.

Use a representative scenario:

**Base API**

```yaml
openapi: 3.1.0

paths:
  /orders/{id}:
    get:
      operationId: getOrder
      responses:
        "200":
          description: Successful response
```

**Head API**

The operation is modified to require authentication.

**Source consumer**

```typescript
import { getOrder } from "./generated/orders";

export function loadOrder() {
  return getOrder();
}
```

**Expected analysis**

- An appropriate OpenAPI compatibility finding.
- A confirmed source consumer.
- AST import evidence.
- AST call evidence.
- An API operation graph node.
- A confirmed CONSUMES edge.
- A reverse-impact path.
- A finding linked to the impacted declaration.
- The consumer included in test discovery.
- A verification gap where no candidate test exists.
- An appropriate risk recommendation.
- Complete Markdown evidence metadata.

The heuristic-only scenario must instead produce a Possible consumer, with an explicit limitation.

The no-consumer scenario must not produce a false consumer.

The graph scenario must prove that a dependency removed in the head snapshot is not still treated as a current impact relationship merely because it existed in the base snapshot.

The archive and GitHub tests must independently establish the relevant ingestion boundaries.

---

## 15. Scope boundaries — do not overclaim completion

This task is a substantial P0/P1 implementation slice, not a mandate to finish every remaining ChangeTrace requirement.

Keep the following gaps visible where not already implemented:

- Explicit `.changetrace.yml` provider/consumer mapping precedence.
- Parameter-specific contract comparisons.
- Remaining OpenAPI compatibility rules.
- Broader local and multi-file reference handling.
- Coverage report SHA validation.
- Complete interactive live graph experience.
- Full source diff viewer and missing-patch fallback.
- Complete evidence drawer navigation.
- Broader IndexedDB lifecycle and failure testing.
- Full CLI and Action parity.
- Comprehensive archive and parser fuzzing.
- Real public PR validation.
- Performance benchmarks.

Keep FR-033 (P2 private repository access) and FR-034 (P3 runtime evidence) deferred according to the LLD.

Do not broaden the task into AsyncAPI semantic analysis or SQL migration compatibility.

Do not execute repository-under-analysis code, scripts, tests or build tasks.

Do not introduce a hosted analysis backend, database, queue, Redis, paid LLM or other architecture change.

---

## 16. Final response requirements

When implementation is complete, provide a detailed engineering summary.

### A. Implemented functionality

Explain what was implemented, with exact source paths.

Cover:

- OpenAPI consumer mapping.
- Compatibility expansion.
- Contract graph integration.
- Head-only reverse-impact traversal.
- Test discovery integration.
- Risk calculations.
- Markdown reporting.
- Schema backward compatibility.
- GitHub ingestion.
- Archive hardening.

### B. Acceptance coverage

Report the relevant CT-001–CT-065 statuses.

For modified acceptance tests, provide:

- CT identifier.
- Test name.
- Test file.
- Status.
- Validation command.

Preserve existing statuses unless directly reverified.

Partial does not equal Pass.

### C. Validation

Include:

- Node version.
- pnpm version.
- Commands run.
- Exit codes.
- Unit-test counts.
- E2E results.
- Build results.
- Warnings.
- Checks not performed.

Do not present an earlier successful run as evidence for source code that has since changed.

### D. Risk and report behavior

Explain how contract findings, consumers, graph paths and verification gaps now contribute to the final risk report.

Explain how unsupported changes influence `INSUFFICIENT_EVIDENCE`.

### E. Remaining work

Identify actual remaining implementation gaps.

Do not describe the entire product as finished merely because the tests and build pass.

### F. Evidence Pack

List all updated prompt, session, decision, validation and status documents.

Report whether the manifest validates.

### G. Git state

Provide:

```powershell
git status --short --branch
git rev-parse HEAD
git diff --stat
```

Confirm that no files were staged, committed, pushed, deployed, published or released.

---

## Execution instruction

Start by auditing the existing workspace and selected LLD.

Then implement the source-backed OpenAPI consumer mapping and its graph/report integration first, followed by compatibility expansion, risk integration and the related ingestion hardening.

Prioritize working end-to-end behavior over documentation-only changes.

Do not stop after producing an implementation plan.

Do not rewrite existing working modules unnecessarily.

Do not sacrifice evidence provenance or confidence semantics to increase apparent feature coverage.

**The final objective is a deterministic, source-backed ChangeTrace analysis in which an API contract change can be traced to its actual source consumer, its dependency impact, its associated tests, its verification gaps and its contribution to release risk.**

## Archive notes

None.

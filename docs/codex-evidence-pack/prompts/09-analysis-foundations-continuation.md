# Prompt 09 — Continue major analysis foundations

## Record metadata

- **Date:** 2026-12-06
- **Commit:** #8
- **Implementation environment:** Existing local ChangeTrace workspace
- **Project:** ChangeTrace
- **Repository:** [https://github.com/Debarshi-Gupta/change-trace](https://github.com/Debarshi-Gupta/change-trace)

## User prompt text

## Mission

Continue implementing ChangeTrace in the existing repository and existing Codex session.

The previous implementation has established the major analysis foundations:

- Immutable GitHub base/head repository snapshots.
- Local Git-based analysis.
- Tree-sitter WASM parsing for Java, TypeScript, TSX and JavaScript.
- Evidence-bearing source dependency graphs.
- Bounded reverse-impact traversal.
- OpenAPI compatibility analysis.
- Source-backed API consumer identification.
- Java JUnit and TypeScript Vitest candidate-test discovery.
- Verification-gap reporting.
- Deterministic risk assessment.
- Versioned JSON and Markdown reports.
- Browser Worker, CLI and GitHub Action execution surfaces.
- Static-first frontend with clearly separated sample and live analysis.

However, the current implementation still has important limitations:

1. Coverage artifacts are not yet incorporated into analysis in a trustworthy, revision-aware manner.
2. Unresolved and ambiguous source relationships can disappear from the graph, making the report appear more certain than the available evidence warrants.
3. The live UI presents graph edges and source changes but does not provide a sufficiently useful evidence-inspection experience.
4. PR patch content is not yet available in a bounded, temporary review surface.
5. Coverage evidence is not yet represented consistently across JSON reports, Markdown exports, the frontend and GitHub Action.

**The primary objective of this task is to introduce trustworthy, bounded coverage evidence, improve explicit uncertainty representation in the source graph, and make actual PR evidence easier to inspect without expanding the architecture or compromising privacy.**

The intended analysis pipeline is:

```text
Immutable Base / Head Snapshots
              |
              v
       Changed File Analysis
              |
              v
       Source Parsing & Graph
              |
              v
       Contract & Consumer Analysis
              |
              v
       Candidate Test Discovery
              |
              v
       LCOV / JaCoCo Ingestion
              |
              v
      Coverage Revision Validation
              |
              v
     Changed-Line Coverage Matching
              |
              v
       Verification Evidence
              |
              v
       Risk Calculation
              |
              v
    Evidence-Complete Report
              |
              v
     Live Evidence Review UI
```

Do not rewrite existing subsystems. Extend the current implementation and preserve the LLD's architectural constraints.

---

## 1. Authority, workspace and implementation constraints

### 1.1 Specification authority

Read the actual `CHANGETRACE_LLD.md` in the current workspace before changing code.

Confirm its version, SHA-256 and relevant FR/CT requirements.

The selected specification baseline is:

- Version 1.0 (design baseline).
- SHA-256:

`2F575E4AD54B287B91135D0F74BD48648B1B51A426457018ACD47B678A60A6B4`

Use the actual specification for all implementation decisions.

Relevant functional requirements include:

- FR-010–012: Source graph, resolution and impact analysis.
- FR-017–018: Test discovery, coverage and verification evidence.
- FR-019–020: Risk assessment and reporting.
- FR-021–023: Graph, diff and findings review experience.
- FR-026: Browser analysis cache.
- FR-027–028: CLI and GitHub Action.

Do not invent acceptance IDs or redefine existing requirements.

### 1.2 Workspace preservation

Continue in the existing local ChangeTrace workspace.

The previous implementation was committed at:

`5205def707092b5dd757e70d1827212b56c2b3b1`

Start by inspecting:

```powershell
git status --short --branch
git rev-parse HEAD
git diff --stat
git diff --cached --stat
```

The expected starting state is a clean `main` branch at the parent commit.

Verify rather than assume.

Preserve existing user modifications.

Do not clone, recreate, reset or overwrite the repository.

### 1.3 Git and deployment restrictions

Do not:

- Stage changes.
- Commit changes.
- Push changes.
- Create branches.
- Create PRs.
- Create tags/releases.
- Publish packages.
- Deploy Cloudflare Pages.
- Deploy Workers.
- Mutate cloud infrastructure.

The user handles Git, deployment and publication manually.

Local builds and Wrangler dry-run validation are permitted.

---

## 2. Critical implementation area A — Bounded LCOV and JaCoCo coverage ingestion

**Priority: P1 / Critical**

Implement actual coverage-artifact ingestion in the shared analysis engine.

Support two existing coverage formats:

1. LCOV (`lcov.info`)
2. JaCoCo XML (`jacoco.xml` and `jacoco-report.xml`)

Coverage reports must be obtained exclusively from the immutable head repository snapshot.

Do not read arbitrary filesystem paths or access external coverage services.

### 2.1 Coverage report discovery

Recognize the following report names case-insensitively:

```text
lcov.info
jacoco.xml
jacoco-report.xml
```

Support files located in repository subdirectories, including:

```text
coverage/lcov.info
coverage/jacoco.xml
services/orders/coverage/lcov.info
services/billing/target/site/jacoco/jacoco.xml
```

The archive and local Git snapshot selection layers currently ignore several generated/dependency directories.

Modify the relevant selection rules so supported coverage reports can be selected even when stored under a directory normally ignored by the generic file-inventory rules.

Important:

- Do not indiscriminately include the entire `coverage/` directory.
- Do not start including arbitrary generated artifacts.
- Select only the supported coverage-report filenames.
- Preserve existing generated/vendor/build exclusion behavior for everything else.

Update both runtime selection implementations:

- `packages/runtime-browser/src/index.ts`
- `packages/runtime-node/src/local-git.ts`

Ensure browser archive analysis and local immutable Git analysis use equivalent selection rules.

### 2.2 Hard bounds

Coverage reports are untrusted repository content.

Enforce a maximum report size of:

`5 MiB per coverage report`

For LCOV parsing:

`Maximum 1,000,000 processed lines per report`

Do not allow a malformed or unusually large coverage report to consume unbounded CPU or memory.

Use the repository's existing snapshot byte limits.

Do not allocate an entire additional copy of a large report unnecessarily.

Oversized reports must not contribute risk evidence.

Preserve explicit limitations or diagnostics when an artifact cannot be processed safely.

### 2.3 Revision identification

A coverage report must declare an identifiable repository revision.

Recognize explicit revision markers representing:

- Head SHA.
- Commit SHA.
- Revision SHA.

Support the existing ChangeTrace marker conventions and equivalent explicitly named SHA metadata.

The extracted revision must be exactly 40 hexadecimal characters.

Do not infer the coverage revision from:

- Filename.
- File modification time.
- Branch name.
- Repository default branch.
- A vaguely related Git commit.
- The presence of any arbitrary 40-character string without recognizable revision context.

Compare the declared SHA against the immutable head snapshot SHA.

Use exactly three statuses:

```text
CURRENT
STALE
UNKNOWN
```

Classification:

**CURRENT**

The report declares a recognizable revision SHA that exactly equals the analyzed head SHA.

**STALE**

The report declares a recognizable revision SHA, but it differs from the analyzed head SHA.

**UNKNOWN**

No recognizable revision SHA is present.

Stale and unknown reports must remain visible in the final report, but their line hits must never contribute to risk calculations.

Do not add a configuration-declared-current shortcut unless the LLD defines an explicit supported configuration schema and its validation semantics.

### 2.4 LCOV parsing

Implement bounded parsing for the relevant LCOV records:

```text
SF:
DA:
```

Example:

```text
TN:
SF:src/orders/OrderService.ts
DA:10,1
DA:11,0
DA:12,3
end_of_record
```

Interpret:

- `SF` as the source file path.
- `DA` as the line number and execution-hit count.

A line is a coverage hit only when:

1. The report revision is `CURRENT`.
2. The source path resolves uniquely to a changed source file.
3. The line number is actually present among the added lines in the PR patch.
4. The reported execution count is numeric, finite and greater than zero.

A zero-hit line is not covered.

An unchanged line is not a changed-line coverage hit.

Do not count deleted source lines.

Do not count context lines as newly added source lines.

Deduplicate repeated hits for the same file and line.

Do not claim that a positive line hit proves the corresponding test assertions are sufficient.

### 2.5 JaCoCo XML parsing

Support the bounded JaCoCo XML subset relevant to changed-line coverage.

Recognize:

```xml
<package name="com.example.orders">
  <sourcefile name="OrderService.java">
    <line nr="10" mi="0" ci="3"/>
  </sourcefile>
</package>
```

Use:

- Package name to derive the source path.
- Source filename to identify the source file.
- `nr` as the source line number.
- `ci` as covered-instruction count.

A line qualifies only when:

- The coverage revision is `CURRENT`.
- `ci > 0`.
- Its path resolves uniquely.
- The source line is an added line in the analyzed PR patch.

The parser should safely handle:

- Multiple packages.
- Multiple source files.
- Missing or malformed attributes.
- Invalid line numbers.
- Missing revision metadata.
- Incorrect source paths.

Do not treat `mi > 0` as proof that a line was covered.

Use a bounded parser approach consistent with the existing dependencies. Do not introduce a new heavy XML processing dependency for this narrow feature without justification.

### 2.6 Changed-line extraction from PR patches

Coverage must relate to the actual PR changes, not arbitrary lines in the report.

Parse unified diff hunks from the existing `ChangedFileInput.patch`.

Example:

```diff
@@ -10,2 +10,4 @@
 existingLine();
+newLineOne();
+newLineTwo();
 existingOtherLine();
```

Build a deterministic mapping:

```text
Normalized source path -> Added line numbers
```

Only lines beginning with `+` qualify, excluding diff metadata such as `+++`.

Use hunk headers to calculate new-file line numbers.

Correctly account for:

- Context lines.
- Deleted lines.
- Multiple hunks.
- Empty hunks.
- Missing patch text.
- Files with no added source lines.

Do not invent changed line numbers when the patch is unavailable.

### 2.7 Coverage path normalization

Coverage generators may emit different path formats.

Normalize paths safely:

- Convert Windows separators to `/`.
- Remove harmless leading `./`.
- Remove harmless leading `/` where appropriate.
- Reject `..` traversal segments.
- Normalize `src`/`source`-based paths consistently.
- Preserve enough path context to avoid false file matching.

When source path matching uses suffix-based normalization, require exactly one matching changed source file.

If two source files match the same report path, do not arbitrarily choose one.

Do not associate ambiguous coverage evidence with either file.

### 2.8 Coverage evidence representation

Create a dedicated `CoverageEvidence` report structure.

Required fields:

```typescript
interface CoverageEvidence {
  id: string;
  reportPath: string;
  reportSha256: string;
  revisionSha?: string;
  revisionStatus: "CURRENT" | "STALE" | "UNKNOWN";
  changedFiles: string[];
  hitLines: number;
  evidenceIds: string[];
  limitation: string;
}
```

Use the report file's actual SHA-256 from the immutable snapshot.

Generate a deterministic coverage evidence identifier.

Generate an evidence reference with:

- Snapshot SHA.
- Report path.
- Evidence kind `COVERAGE_FILE`.

Populate `changedFiles` with only source files for which at least one added line had a matching positive hit.

Populate `hitLines` with the number of unique covered added source lines.

The evidence limitations must explain the revision status and the scope of what coverage proves.

For example:

- Stale: the revision does not match the analyzed head SHA.
- Unknown: no recognizable revision metadata was supplied.
- Current: changed lines have matching positive coverage hits, but assertion quality and test success are not established.

### 2.9 Do not overclaim verification

Coverage evidence must not be confused with tests executed by ChangeTrace.

ChangeTrace must not:

- Run repository tests.
- Claim that candidate tests passed.
- Infer assertion quality.
- Infer production safety.
- Treat coverage as a universal guarantee.

A coverage line hit provides limited execution evidence.

It does not establish that the relevant assertion verified the intended business behavior.

---

## 3. Critical implementation area B — Coverage-aware risk integration

**Priority: P1 / Critical**

Extend the existing deterministic risk model.

Do not create a separate coverage score.

Integrate verified changed-line coverage as one bounded risk factor.

### 3.1 New risk input

Extend `RiskInputs` with:

```typescript
verifiedCoverageHits?: number;
```

Use only reports whose `revisionStatus` equals:

```text
CURRENT
```

Sum their uniquely matched changed-line hit counts.

Never include:

- STALE coverage.
- UNKNOWN coverage.
- Unmatched paths.
- Ambiguous path matches.
- Unchanged source lines.
- Zero-hit lines.
- Coverage reports that exceed the processing boundary.

### 3.2 Coverage risk factor

Introduce:

```text
VERIFIED_CHANGED_LINE_COVERAGE
```

Use the bounded deduction:

```typescript
-Math.min(
  10,
  Math.max(0, verifiedCoverageHits ?? 0) * 3
)
```

The resulting interpretation is:

- Each verified changed-line hit reduces the risk index by 3 points.
- The maximum reduction is 10 points.
- Zero verified hits produce no deduction.
- Negative or invalid inputs must not reduce risk.

The final index must remain between 0 and 100.

Use the existing deterministic factor sorting rules.

Do not change unrelated risk weights.

### 3.3 Preserve recommendation precedence

Maintain the existing recommendation states:

```text
BLOCKED_PENDING_VERIFICATION
CAUTION
READY_FOR_VERIFICATION
INSUFFICIENT_EVIDENCE
```

In particular:

`INSUFFICIENT_EVIDENCE` must continue to override an otherwise reassuring numeric result.

Verified coverage must never erase unsupported changed scope.

For example:

- An unsupported Python file must continue to contribute insufficient-evidence status.
- A successfully covered TypeScript line elsewhere must not make the entire repository analysis complete.
- A stale coverage report must not improve the risk score.

### 3.4 Risk limitations

Retain the existing caveat:

"This score is a deterministic review heuristic, not a calibrated probability of failure or release safety."

The report must make clear that coverage is an additional evidence signal, not a release guarantee.

---

## 4. Critical implementation area C — Explicit UNKNOWN graph relationships

**Priority: P0 / Critical**

The current source graph has a significant information-loss problem.

When static relationship resolution cannot find exactly one target, the implementation sometimes silently skips the relationship.

That behavior makes the graph appear more complete than the available evidence warrants.

Change this behavior.

**An unresolved relationship must be represented as uncertainty, not silently omitted.**

Preserve the existing Tree-sitter graph architecture.

Do not attempt full compiler or runtime resolution.

### 4.1 Unresolved local imports

Inspect the existing import-resolution implementation in:

`packages/analysis-core/src/source-graph.ts`

When a relative/local import produces anything other than exactly one resolved target:

- Increment the unresolved-local-import counter.
- Create an explicit unresolved graph node.
- Create an unresolved graph edge.
- Attach source-location evidence.
- Set confidence to `UNKNOWN`.

Do not create an unresolved node for ordinary external packages simply because they are not present in the indexed repository.

Preserve the distinction between:

- A local repository import with no unique indexed target.
- An external dependency outside the supported source snapshot.

### 4.2 Ambiguous declarations and inheritance

When a source reference or inheritance relationship has zero or multiple matching targets:

Do not silently discard the relationship.

Create an explicit unresolved graph representation.

Store the number of matching in-snapshot candidates.

The graph must communicate whether:

- No target was found.
- Multiple candidates matched.
- A unique target could not be established.

Do not choose an arbitrary candidate.

Do not promote an ambiguous relationship to `CONFIRMED` or `PROBABLE` solely because one candidate appears more likely based on naming.

### 4.3 Unresolved and ambiguous calls

Improve the `CALL` relationship resolution.

There are two important cases.

**No enclosing callable declaration**

If the parser identifies a call but cannot associate it with an enclosing method/function/constructor, create an unresolved relation originating from the containing file node.

**Multiple or zero possible call targets**

If the current candidate-resolution logic does not identify exactly one target, create an unresolved relationship originating from the enclosing declaration when known.

Do not create an ordinary traversable CALL edge.

### 4.4 Graph node representation

Use a dedicated unresolved node:

```text
UNRESOLVED
```

Generate deterministic node IDs based on:

- Source path.
- Source line.
- Source column.
- Relationship kind.

Example:

```text
UNRESOLVED:src/orders/OrderService.ts:28:12:call
```

The label should explain the unresolved relationship type.

Set confidence to:

```text
UNKNOWN
```

### 4.5 Graph edge representation

Create a dedicated edge:

```text
UNRESOLVED
```

Required properties:

- Stable edge ID.
- Original source endpoint.
- Unresolved node endpoint.
- Confidence `UNKNOWN`.
- Detector `bounded-static-resolution`.
- Rule version `1.0`.
- Source location evidence.
- Explicit limitations.

Use evidence kinds appropriate to the relationship:

```text
AST_IMPORT
AST_DECLARATION
AST_CALL
```

The source evidence must contain:

- Snapshot SHA.
- Repository path.
- Start line.
- Start column.
- End line and column where available.
- Evidence kind.

### 4.6 Limitation messages

Use specific messages.

When no target exists:

"No unique in-snapshot target was found."

When multiple candidates exist:

"Multiple in-snapshot targets matched; destination remains unresolved."

Include the candidate count in the limitation where applicable.

Avoid generic warnings that do not explain the actual resolution problem.

### 4.7 Impact traversal isolation

The unresolved graph edges must remain visible for inspection but must not become traversable confirmed impact relationships.

Do not let the reverse-impact algorithm traverse an UNKNOWN relationship as if it were an ordinary dependency edge.

Preserve existing confidence-aware traversal behavior.

An unresolved call must not create a fabricated consumer.

An ambiguous inheritance relationship must not establish a confirmed dependent service.

The report should distinguish:

- Resolved graph relationships.
- Possible relationships.
- Unresolved relationships.

### 4.8 Reporting diagnostics

Keep the existing unresolved-local-import counter.

Ensure diagnostics and graph reporting do not contradict each other.

A report with unresolved relationships should visibly disclose that the indexed graph has incomplete source resolution.

Do not classify an unresolved relationship as a parser failure unless the parser actually failed.

A syntactically valid but unresolved source reference is a different category of limitation.

---

## 5. Critical implementation area D — Report schema and backward compatibility

**Priority: P1 / High**

Integrate coverage evidence into the canonical report contract.

Modify:

`packages/contracts/src/index.ts`

### 5.1 Add CoverageEvidenceSchema

Create a Zod schema with:

- `id`
- `reportPath`
- `reportSha256`
- optional `revisionSha`
- `revisionStatus`
- `changedFiles`
- `hitLines`
- `evidenceIds`
- `limitation`

Validation:

- SHA-256 must be exactly 64 hexadecimal characters.
- Revision SHA must be exactly 40 hexadecimal characters.
- Hit-line count must be a nonnegative integer.
- Revision status must be `CURRENT`, `STALE` or `UNKNOWN`.

Export the corresponding TypeScript type.

### 5.2 Add coverageEvidence to AnalysisReportSchema

Add:

```typescript
coverageEvidence: z.array(CoverageEvidenceSchema).default([])
```

The default is important.

Preserve compatibility with existing Version 1 JSON reports that do not contain this new property.

Do not force existing reports to undergo an unnecessary schema-version bump.

Validate:

- New reports with coverage evidence.
- Existing reports without coverage evidence.
- Empty coverage arrays.
- Invalid SHA formats.
- Invalid revision statuses.
- Negative hit-line counts.

### 5.3 Update every report producer and consumer

Audit all current `AnalysisReport` construction sites.

Update:

- Shared analysis engine.
- Browser sample.
- Reporting tests.
- Browser UI.
- GitHub Action bundle.

Do not leave the sample or old serialized-report paths broken.

The offline sample should continue to use:

```typescript
coverageEvidence: []
```

Do not insert fictional coverage evidence into the sample.

---

## 6. Critical implementation area E — Markdown coverage reporting

**Priority: P1 / High**

Extend the existing Markdown report renderer.

Modify:

`packages/reporting/src/index.ts`

Add a dedicated section:

```markdown
## Coverage evidence
```

### 6.1 Section behavior

When no supported coverage report exists, display:

"No supported LCOV or JaCoCo coverage report was found in the head snapshot."

When coverage evidence exists, display each report's:

- Revision status.
- Report path.
- Revision SHA, if available.
- Changed source files with matched hits.
- Number of matched hit lines.
- Relevant limitation.

Example:

```markdown
## Coverage evidence

- **CURRENT** — coverage/lcov.info;
  revision `...`;
  changed files with matched line hits: src/orders/OrderService.ts;
  hit lines: 2.
  Matching report revision; line hits identify changed executable
  lines only and do not establish assertion quality or test success.
```

### 6.2 Security

Continue escaping repository-derived values.

Coverage report paths are untrusted input.

Do not insert raw source contents or report contents into Markdown.

Only expose metadata and evidence references.

Preserve deterministic section ordering.

### 6.3 Regression

Add a reporting regression for coverage evidence.

Verify that:

- The coverage section appears.
- CURRENT, STALE and UNKNOWN are distinct.
- Revision metadata is rendered correctly.
- Empty coverage evidence produces the explicit fallback.
- Markdown-sensitive source paths are escaped.
- JSON serialization remains deterministic.

---

## 7. Critical implementation area F — Live graph evidence inspection

**Priority: P0/P1**

Improve the live analysis impact section in:

`apps/web/src/ui/App.tsx`

The current interface displays dependency edges but does not provide a convenient way to select one and inspect all of its provenance.

Implement a selectable edge list with a synchronized evidence panel.

### 7.1 Selectable graph edges

Replace noninteractive edge cards with native, keyboard-operable buttons.

Each edge entry should display:

- Confidence.
- Source node label.
- Target node label.
- Relationship type.
- Detector.
- Rule version.

Use:

- `selectedEdgeId` state.
- A deterministic default selection.
- Stable edge IDs as React keys.
- An `aria-pressed` state.
- Visible keyboard focus.
- A selected visual state.

Avoid custom pointer-only interactions.

A native button should allow normal Enter/Space keyboard activation.

### 7.2 Selected edge evidence panel

Introduce a dedicated evidence inspector alongside the edge list.

Show the selected edge's:

1. Source endpoint.
2. Target endpoint.
3. Relationship type.
4. Detector.
5. Rule version.
6. Confidence.
7. Evidence source path.
8. Line and column, where available.
9. Full snapshot SHA.
10. Evidence kind.
11. Relationship limitations.

When an edge has multiple evidence entries, display all available entries.

When no source evidence exists, display an explicit fallback:

"This edge has no attached source evidence."

When the graph has no edges, display:

"No graph edge is available in the indexed report."

Use an accessible live region for updates to the selected evidence.

### 7.3 Unresolved edge presentation

Ensure UNKNOWN edges remain visible in the graph review interface.

They should be distinguishable from confirmed dependency edges.

The evidence inspector should explain why they could not be resolved.

Do not allow unresolved edges to visually imply that a valid dependency target was found.

---

## 8. Critical implementation area G — Bounded ephemeral PR patch viewer

**Priority: P0/P1**

The live Changes view currently shows changed-file metadata but does not let reviewers inspect the actual supplied PR hunks.

Add a lightweight patch preview.

Do not turn it into a complete diff engine or a base/head source navigation system.

The objective is simply to let a reviewer inspect the supplied GitHub PR patch safely.

### 8.1 Patch capture

In the live browser workflow, retain supplied patch strings from the already-downloaded changed-file records.

Introduce a helper such as:

```typescript
collectVisiblePatches(
  files: readonly ChangedFileInput[]
): Record<string, string>
```

The helper must:

- Sort files deterministically by filename.
- Ignore entries without patch strings.
- Enforce the individual-file byte limit.
- Enforce the total retained-byte limit.
- Enforce a display-line limit.
- Preserve the original patch text within those limits.

Use these strict limits:

| Boundary | Limit |
|---|---:|
| Maximum patch per file | 256 KiB |
| Maximum aggregate retained patches | 1 MiB |
| Maximum displayed lines per file | 1,000 |

Calculate actual UTF-8 byte size rather than relying exclusively on JavaScript string length.

If an individual patch exceeds 256 KiB, skip it.

If retaining the patch would exceed the aggregate 1 MiB budget, skip it.

For a patch that has been retained but contains more than 1,000 lines, display only the first 1,000 lines and append an explicit truncation notice.

### 8.2 Temporary storage only

Store patch content only in component state for the current live review session.

Use a structure such as:

```typescript
Record<string, string>
```

Do not store patch content in:

- IndexedDB.
- LocalStorage.
- Browser caches.
- JSON reports.
- Markdown reports.
- GitHub Action outputs.
- Persistent application state.

Do not include patch strings in any report serialization path.

### 8.3 State lifecycle

Clear all retained patch content when:

- A new live analysis begins.
- The user switches back to the offline sample.
- The user exits the live results.
- A new analysis replaces the existing result.

Avoid retaining the previous repository's source patch text after switching analyses.

### 8.4 Changes view

Introduce:

- A selectable list of changed files.
- File path.
- Change status.
- File category.
- Patch availability.
- Addition/deletion counts.
- A selected-file patch preview.

Use a stable selected-file ID.

The default selected file may be the first deterministically ordered change.

Selecting another file should update the preview.

### 8.5 Missing patch fallback

When a PR does not provide patch text for a file, do not fabricate a diff.

Show an explicit message:

"No bounded PR patch text is available for this file."

Explain that ChangeTrace can still provide:

- File status.
- File category.
- Addition/deletion metadata.
- Graph links.
- Source evidence.

Do not display stale patch content from a previously selected file.

### 8.6 Privacy and disclosure

Display an explicit notice:

"PR patch text stays in this page's temporary memory and is excluded from report downloads and cache."

The implementation must genuinely follow this statement.

Do not expose patch strings to browser cache-writing functions.

Do not add source excerpts to downloadable reports.

### 8.7 Accessibility and styling

Use native buttons for file selection.

Support keyboard interaction.

Provide visible focus and selected states.

Ensure the patch panel:

- Has a bounded height.
- Handles long lines safely.
- Uses readable monospace formatting.
- Remains usable on narrow screens.

Respect the existing reduced-motion and responsive styling behavior.

---

## 9. Critical implementation area H — Browser, Node and Action integration

**Priority: P0/P1**

The implementation must remain consistent across all execution surfaces.

### 9.1 Browser archive runtime

Modify:

`packages/runtime-browser/src/index.ts`

Include supported coverage report paths in the selected archive-file inventory.

Ensure the coverage-specific path check occurs before generic ignored-directory classification.

Retain the existing archive security boundaries.

Do not relax:

- File-size limits.
- Expanded archive limits.
- Entry-count limits.
- Compression-ratio limits.
- Traversal validation.
- Symlink rejection.
- Binary-file filtering.

Coverage reports remain untrusted files.

### 9.2 Node local Git runtime

Modify:

`packages/runtime-node/src/local-git.ts`

Ensure local immutable Git snapshots can retrieve the same supported coverage reports.

The selection helper should recognize coverage paths independently from generic source/config selection.

The ignore helper must not discard a recognized coverage report simply because it resides in a normally ignored directory such as `coverage/`.

Preserve all existing Git object and file-size boundaries.

Do not read working-tree files instead of immutable Git blobs.

Do not execute repository scripts or coverage commands.

### 9.3 Shared analysis engine

Implement coverage parsing and risk integration inside:

`packages/analysis-core/src/index.ts`

The shared engine must receive already selected immutable snapshot file records.

Do not implement duplicate coverage parsers in the React UI, Browser Worker, CLI or Action.

### 9.4 Reporting and contracts

Keep all canonical evidence structures in the existing shared contracts package.

Ensure browser reports, CLI reports and Action reports use the same coverage schema.

### 9.5 GitHub Action bundle

Regenerate:

`action/dist/index.js`

Use the repository's existing Action build process.

Do not manually modify generated bundle logic.

Verify that the generated bundle includes:

- `CoverageEvidenceSchema`.
- Coverage ingestion.
- Revision validation.
- Risk integration.
- Updated report serialization.

Keep the existing Node 24 runtime.

Preserve read-only GitHub permissions.

Do not introduce comments, checks or repository write permissions.

---

## 10. Testing and regression strategy

Add focused tests for the new behavior wherever practical.

Do not substitute typecheck/build success for functional coverage validation.

### 10.1 Coverage ingestion tests

Create controlled LCOV and JaCoCo fixtures.

Verify:

1. CURRENT revision detection.
2. STALE revision detection.
3. UNKNOWN revision detection.
4. LCOV file selection from a nested coverage directory.
5. JaCoCo file selection from a nested target directory.
6. Positive hit count.
7. Zero-hit exclusion.
8. Added-line-only association.
9. Unchanged-line exclusion.
10. Deleted-line exclusion.
11. Multiple hunk support.
12. Multiple source-file support.
13. Duplicate line-hit deduplication.
14. Unique source-path matching.
15. Ambiguous source-path rejection.
16. Path traversal rejection.
17. Windows separator normalization.
18. Oversized report exclusion.
19. LCOV line-count boundary.
20. Malformed LCOV records.
21. Malformed JaCoCo attributes.
22. Missing JaCoCo package/source metadata.
23. Stale and unknown coverage exclusion from risk.
24. CURRENT coverage association with correct report SHA and evidence ID.

Do not introduce fixture data that falsely claims to represent real project coverage.

### 10.2 Risk tests

Verify:

- Zero verified hits: zero reduction.
- One verified hit: three-point reduction.
- Multiple verified hits: correct accumulated deduction.
- Deduction capped at ten.
- Invalid/negative inputs cannot produce a negative contribution.
- Stale reports do not lower the risk score.
- Unknown reports do not lower the risk score.
- Unsupported scope still produces `INSUFFICIENT_EVIDENCE`.
- Risk remains bounded from 0 to 100.

### 10.3 Graph uncertainty tests

Verify:

- Local import with no target generates an UNKNOWN edge.
- Local import with multiple targets generates an UNKNOWN edge.
- Reference with no unique declaration generates an UNKNOWN edge.
- Call without enclosing declaration generates an UNKNOWN edge.
- Ambiguous call generates an UNKNOWN edge.
- Evidence includes source path, line, column and snapshot SHA.
- Candidate counts are reflected in limitations.
- UNKNOWN edges are not used to manufacture reverse-impact paths.
- Existing resolved dependency edges continue to work.
- Ordinary external-package imports are not incorrectly classified as unresolved local imports.

### 10.4 Report tests

Verify:

- New coverage schema fields.
- SHA-256 format validation.
- Revision SHA format validation.
- Valid revision-status enum.
- Nonnegative hit count.
- Legacy Version 1 report without `coverageEvidence`.
- Missing coverage array defaults to empty.
- Markdown coverage section.
- Empty-evidence fallback.
- Proper stale/unknown limitations.
- Deterministic JSON output.

### 10.5 UI tests

When the E2E environment permits, add or update tests covering:

- Selecting a graph edge.
- Evidence panel updates.
- Keyboard activation of edge buttons.
- UNKNOWN relationship presentation.
- Missing evidence fallback.
- Selecting a changed file.
- Patch preview rendering.
- Missing-patch fallback.
- Patch per-file byte cap.
- Aggregate byte cap.
- Line cap.
- Clearing patch state when moving to another analysis.
- No patch content in JSON or Markdown exports.
- No patch content in cache writes.

### 10.6 Preserve previous behavior

Do not regress:

- OpenAPI consumer mapping.
- Contract graph integration.
- Test discovery.
- Risk calculations.
- Head-only impact traversal.
- Archive validation.
- Public GitHub ingestion.
- CLI behavior.
- GitHub Action behavior.
- Offline sample functionality.
- Report downloads.

---

## 11. Evidence Pack maintenance

Update:

`docs/codex-evidence-pack/`

Maintain the evidence history for this implementation session.

### 11.1 Preserve the exact prompt

Record the exact user instruction under the next sequential prompt filename.

Update:

`docs/codex-evidence-pack/prompts/README.md`

Do not rewrite previous prompts.

### 11.2 Add the task note

Create a concise task note covering the completed work, validation, and limitations.

Include:

- Date and timezone.
- Starting HEAD.
- Ending HEAD.
- Specification version and SHA.
- Functional requirements addressed.
- Acceptance requirements affected.
- Files changed.
- Coverage implementation.
- Graph uncertainty implementation.
- UI changes.
- Report-schema changes.
- Generated Action bundle changes.
- Validation commands.
- Exact validation results.
- Remaining gaps.

### 11.3 Update decisions and ledgers

Update the relevant sections of:

```text
02-session-timeline.md
03-decision-log.md
04-validation-ledger.md
05-requirement-and-progress-status.md
06-integrity-and-provenance.md
README.md
MANIFEST.sha256
```

Record these engineering decisions:

**Coverage certainty**

Only immutable head-snapshot artifacts with an explicit matching head SHA can contribute changed-line coverage evidence.

**Coverage limitations**

Stale and unknown reports remain visible, but do not contribute to risk reductions.

**Coverage semantics**

Coverage of added source lines is limited execution evidence, not proof of test assertions or release safety.

**Graph uncertainty**

Unresolved and ambiguous relationships remain explicit UNKNOWN evidence, not silently omitted relationships or invented dependencies.

**Review privacy**

PR patch text is temporary bounded browser state, excluded from cache and report downloads.

**Missing patches**

Missing patch text results in metadata-only review, not a fabricated diff.

Recalculate all relevant manifest hashes.

Never place secrets, tokens, private source excerpts or hidden reasoning into the Evidence Pack.

---

## 12. Validation strategy

Use the required Node version from the repository's engine constraints.

Expected runtime:

- Node `v24.22.1`.
- pnpm `10.34.9`.

A system installation running Node 26 is not an acceptable substitute for the repository's required runtime.

Do not override engine requirements.

### Phase 1 — Focused validation

After a coherent implementation batch, run the affected package tests.

Prioritize:

- Analysis-core.
- Contracts.
- Reporting.
- Browser runtime.
- Node runtime.
- UI/E2E where relevant.

Do not repeatedly run the entire workspace suite after every small edit.

### Phase 2 — Workspace validation

At the final gate, run:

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

Record every command's:

- Runtime version.
- Exit code.
- Relevant test counts.
- Warnings.
- Failure reason, where applicable.

If the environment prevents a test from running, report the exact blocker.

Do not claim a test passed merely because the build succeeded.

### Phase 3 — Build verification

Ensure that the following are regenerated successfully:

- Web application bundle.
- CLI bundle.
- GitHub Action bundle.
- Browser/Worker build as configured.

Run the Worker in local dry-run mode if appropriate.

Do not deploy anything.

### Phase 4 — External validation

Do not claim:

- Real public PR validation.
- GitHub-hosted Action parity.
- Production deployment.
- Real-world coverage effectiveness.
- Comprehensive fuzzing.
- Performance benchmarks.

Unless these have actually been carried out.

Keep external validation Unverified when not performed.

---

## 13. Acceptance scenarios

### Scenario A — Current LCOV evidence

Given:

- An immutable head snapshot.
- A changed TypeScript file.
- A PR patch with newly added source lines.
- An `lcov.info` report declaring the exact head SHA.
- Positive execution counts for some added lines.

Expected result:

- Coverage report discovered.
- Revision status CURRENT.
- Unique source-path association.
- Correct changed source-file listing.
- Correct unique hit-line count.
- Coverage report SHA-256.
- COVERAGE_FILE evidence.
- Bounded positive risk deduction.

### Scenario B — Stale coverage

Given an LCOV or JaCoCo report with a different revision SHA.

Expected result:

- Coverage report retained.
- Revision status STALE.
- Explicit mismatch limitation.
- No changed-line hits used for risk.
- No risk reduction.

### Scenario C — Unknown coverage

Given a coverage report without recognizable revision metadata.

Expected result:

- Revision status UNKNOWN.
- Coverage metadata remains visible.
- No changed-line hits contribute to risk.
- No risk reduction.

### Scenario D — Ambiguous source path

Given two changed source files that could both match one coverage source path.

Expected result:

- No arbitrary path selection.
- No false source association.
- No verified hit count for the ambiguous entry.

### Scenario E — Unresolved dependency

Given a local import for which no unique in-snapshot target exists.

Expected result:

- Explicit UNRESOLVED node.
- Explicit UNRESOLVED edge.
- UNKNOWN confidence.
- AST_IMPORT evidence.
- Candidate-count limitation.
- No fabricated impact path.

### Scenario F — Ambiguous call relationship

Given a parsed call expression with multiple possible targets.

Expected result:

- Explicit UNKNOWN relationship.
- AST_CALL evidence.
- Source range.
- Candidate-count limitation.
- No traversal as a confirmed dependency.

### Scenario G — Live edge review

Given a live report with multiple graph edges.

Expected result:

- Selectable edge buttons.
- Keyboard-operable controls.
- Selected edge styling.
- Evidence inspector updates.
- Source path/range/SHA displayed.
- Limitations shown.
- Missing-evidence fallback.

### Scenario H — Bounded patch preview

Given a live PR with several files and supplied patches.

Expected result:

- Selectable changed-file list.
- Patch content shown for retained patches.
- Per-file limit enforced.
- Total memory limit enforced.
- Line limit enforced.
- Missing-patch fallback.
- No patch text in reports or cache.

---

## 14. Scope boundaries

Do not use this task to rewrite the analysis architecture.

Do not implement:

- Arbitrary repository test execution.
- SQL semantic migration analysis.
- AsyncAPI semantic analysis.
- Runtime call tracing.
- Reflection or dependency-injection simulation.
- A hosted analysis backend.
- A database or job queue.
- Persistent source-code caching.
- A full base/head source navigation system.
- A complete visual graph editor.
- A new LLM-based risk model.

The following should remain visible as potential future gaps:

- Config-declared-current coverage metadata.
- Broader LCOV/JaCoCo format coverage.
- Stronger coverage source-path mapping.
- Full coverage ingestion and revision-gating acceptance tests.
- Additional unresolved graph relationship types.
- Broader graph resolution tests.
- Graph path highlighting.
- Base/head source navigation.
- Full diff rendering and sophisticated hunk navigation.
- Complete responsive and accessibility validation.
- Full browser cache failure/corruption testing.
- External CLI/Action parity.
- Real public PR validation.

Keep FR-033 (P2 private repository support) and FR-034 (P3 runtime evidence) deferred according to the LLD.

---

## 15. Final response requirements

Provide an evidence-based implementation report.

### A. Implementation summary

List exactly what was implemented:

- Coverage report selection.
- LCOV parsing.
- JaCoCo parsing.
- Revision matching.
- Changed-line coverage.
- Coverage evidence.
- Coverage-aware risk.
- Explicit UNKNOWN graph nodes and edges.
- Evidence inspector.
- PR patch preview.
- Report schema and Markdown changes.
- Browser and Node runtime integration.
- Action bundle regeneration.

Include exact source paths.

### B. Validation results

Provide:

- Node version.
- pnpm version.
- Lint result.
- Typecheck result.
- Unit-test result.
- E2E result.
- Build result.
- Worker dry-run result.
- CLI/Action validation.
- Any unverified external checks.

Clearly state that an unrun suite is not a passing suite.

### C. Acceptance audit

Preserve the previous verified acceptance statuses unless the relevant tests have actually been executed again.

The last full audit from the preceding implementation reported:

- 39 Pass.
- 14 Partial.
- 12 Unverified.

That is 39/65 = 60.0% strict acceptance coverage.

Do not upgrade acceptance statuses merely because a corresponding source implementation exists.

### D. Risk semantics

Explain exactly how matching coverage affects risk.

Distinguish:

- Current coverage.
- Stale coverage.
- Unknown coverage.
- Candidate tests.
- Executed tests.
- Verified changed-line hits.

### E. Graph uncertainty

Explain how unresolved and ambiguous relationships are represented and why they are excluded from confirmed impact traversal.

### F. UI behavior

Explain the live edge evidence inspector and temporary patch preview, including all retention boundaries.

### G. Remaining limitations

List the genuine remaining implementation and validation gaps.

Do not claim LLD completion.

### H. Evidence Pack

List all added or updated prompt, session, decision, validation and status documents.

Verify the manifest.

### I. Git state

Provide:

```powershell
git status --short --branch
git rev-parse HEAD
git diff --stat
```

Confirm that nothing was staged, committed, pushed, deployed, published or released.

---

## Execution instruction

Start with the workspace audit and selected LLD verification.

Then prioritize work in this order:

1. Coverage report selection in browser and local Git runtimes.
2. Bounded LCOV/JaCoCo parsing.
3. Revision SHA validation and changed-line association.
4. Coverage report schema and risk integration.
5. Explicit UNKNOWN graph relationships.
6. Live edge evidence inspector.
7. Ephemeral bounded PR patch viewer.
8. Markdown reporting, Action bundle and Evidence Pack updates.
9. Final validation and audit.

Do not stop after producing a plan.

Do not rewrite working modules unnecessarily.

Do not weaken source immutability or archive security.

Do not present stale/unknown coverage as current.

Do not convert uncertain graph relationships into confirmed dependencies.

**The final objective is to make ChangeTrace a more trustworthy release-review workbench: coverage must be tied to the exact analyzed revision and actual added lines, uncertainty must be explicit in the dependency graph, and reviewers must be able to inspect source evidence and supplied PR changes without exposing source content in persistent reports or caches.**

## Archive notes

None.

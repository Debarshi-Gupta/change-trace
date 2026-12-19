# Prompt 12 — Improve the existing frontend

## Record metadata

- **Date:** 2026-12-14
- **Commit:** #11
- **Implementation environment:** Existing local ChangeTrace workspace
- **Project:** ChangeTrace
- **Repository:** [https://github.com/Debarshi-Gupta/change-trace](https://github.com/Debarshi-Gupta/change-trace)

## User prompt text

# 1. Mission

Continue improving the existing ChangeTrace frontend.

The application already has substantial functionality:

- Repository and PR analysis.
- Live and sample analysis modes.
- Completeness reporting.
- Risk assessment.
- Dependency graph visualization.
- Diff viewer.
- Contract review.
- Candidate-test discovery.
- Coverage evidence.
- Evidence drawer.
- JSON and Markdown downloads.

However, several problems remain in how the application presents and connects this information.

The current review experience has four important weaknesses:

1. The impact graph can display relationships that are not part of a complete, evidence-backed impact path.
2. The graph and edge-selection interfaces expose too much repository-level information instead of focusing on the actual PR impact paths.
3. The Changes section uses a separate file-selection list and a shared patch preview, which makes it harder to associate a diff with its file.
4. The evidence section lists references without sufficiently explaining which report claims they support.

The overview also allows lengthy truncation and limitation messages to consume excessive space, reducing dashboard readability.

**The objective is to fix these UI problems while preserving the existing analysis engine, report contracts, privacy boundaries and design architecture.**

This task should be treated as a focused frontend refinement, not another implementation of the analysis engine.

Do not rewrite working backend/shared-engine functionality.

Do not introduce new dependencies unnecessarily.

Do not change the fundamental semantics of findings, graph relationships, confidence, completeness or report evidence.

The central UI principle is:

**Every displayed impact path must be backed by actual report evidence, every evidence card must explain only associations established by the report, and every changed-file preview must remain directly associated with its own file.**

---

# 2. Authority and workspace constraints

## 2.1 Specification authority

Read:

`docs/changetrace-lld.md`

The LLD is authoritative.

The current UI behavior must conform to its intended product boundaries.

In particular:

- The visual impact graph is a projection of `impactPaths`, not a full repository dependency map.
- UNKNOWN and unresolved relationships must not appear as ordinary impact edges.
- Impact paths must preserve relationship direction.
- Patch text remains temporary and bounded.
- Evidence associations must be grounded in existing `evidenceId` references.
- Source excerpts must not be inserted into reports.
- Completeness limitations must remain visible without overwhelming the summary.

Update the LLD's interface descriptions and acceptance criteria to describe the refined behavior.

Do not weaken any existing product requirements to make the current UI appear correct.

## 2.2 Workspace preservation

Continue in the existing repository and current branch.

Start with:

```powershell
git status --short --branch
git rev-parse HEAD
git diff --stat
```

Expected parent:

`9d8cc5cf4433d7a64875e805b51ba1b4162464f7`

Preserve existing work.

Do not reset, clean, clone or recreate the repository.

## 2.3 Strict scope

Primary files to update:

```text
apps/web/src/ui/DiffView.tsx
apps/web/src/ui/EvidenceDrawer.tsx
apps/web/src/ui/GraphView.tsx
apps/web/src/ui/ReportWorkspace.tsx
apps/web/src/ui/styles.css
docs/changetrace-lld.md
```

Prefer keeping the changes within these files.

Do not modify:

- Analysis-core.
- Parser adapters.
- Contracts.
- GitHub client.
- CLI.
- Action.
- Archive runtime.
- Risk engine.
- Report serialization.

Only make changes outside the listed files if an actual defect in an existing shared interface makes them unavoidable.

## 2.4 Preserve privacy and security

Do not:

- Persist PR patch text.
- Add source excerpts to JSON reports.
- Add source excerpts to Markdown reports.
- Store source code in IndexedDB.
- Execute source code.
- Introduce new network requests for evidence.
- Infer runtime behavior from static dependencies.

The UI remains an inspection layer over existing report data.

---

# 3. Workstream A — Correct and simplify the impact graph

**Priority: P0 / Critical**

File:

`apps/web/src/ui/GraphView.tsx`

The existing graph projection must be revised.

Previously, the visualization relied on broad repository graph aggregation, with individual nodes or service-level groups selected independently of whether they formed actual complete impact paths.

This can make the visual graph imply relationships that are not sufficiently established by the report.

Replace that behavior.

## 3.1 The graph must be derived from impactPaths

The visual graph must only display paths that satisfy all the following conditions:

1. The impact path contains at least one edge.
2. The path confidence is not UNKNOWN.
3. The seed node exists in the report graph.
4. The impacted node exists in the report graph.
5. Every referenced edge exists.
6. Every edge has source evidence.
7. Every edge has confidence other than UNKNOWN.
8. No edge has type `UNRESOLVED`.
9. No endpoint is an unresolved graph node.
10. Every edge is continuous and correctly directed.
11. The final traversal endpoint equals the declared impacted node.

A path that fails even one condition must be excluded from the visual graph.

Do not repair an invalid path by inventing missing edges.

Do not infer missing endpoints.

Do not silently substitute another edge with a similar relationship.

## 3.2 Validate dependency direction correctly

The canonical edge direction is:

```text
Consumer / Dependent → Provider / Dependency
```

Impact traversal begins at the changed provider and follows reverse dependencies.

Example:

```text
billing-client → orders-api
```

If `orders-api` changes, the impact path identifies `billing-client`.

Validate each ordered edge with the following traversal:

```typescript
let currentId = path.seedNodeId;

for (const edgeId of path.edgeIds) {
  const edge = edgeById.get(edgeId);

  if (!edge || edge.to !== currentId) {
    // Reject invalid path.
  }

  currentId = edge.from;
}

if (currentId !== path.impactedNodeId) {
  // Reject discontinuous path.
}
```

The actual implementation must also enforce:

- Evidence presence.
- Confidence.
- Endpoint validity.
- Unresolved relationship exclusion.

Do not reverse the report's graph edge direction merely to make the visual arrows look convenient.

## 3.3 Introduce a pure graph projection function

Keep the projection separate from rendering.

Use an interface similar to:

```typescript
interface ProjectedNode {
  id: string;
  label: string;
  type: string;
  changed: boolean;
  depth: number;
}

interface ProjectedEdge {
  id: string;
  from: string;
  to: string;
  confidence: string;
  type: string;
}

interface GraphProjection {
  nodes: ProjectedNode[];
  edges: ProjectedEdge[];
  paths: AnalysisReport["graph"]["impactPaths"];
  omittedPaths: number;
  unresolvedEdges: GraphEdge[];
}
```

Implement:

```typescript
projectGraph(
  report: AnalysisReport,
  nodeBudget?: number,
  edgeBudget?: number
): GraphProjection
```

Keep the function deterministic and independent of React rendering state.

Build efficient lookup maps:

```typescript
nodeById
edgeById
```

Avoid repeated linear graph searches inside nested loops where a lookup map is appropriate.

## 3.4 Strict visual graph budgets

Set:

```typescript
const VISIBLE_NODE_BUDGET = 40;
const VISIBLE_EDGE_BUDGET = 60;
```

The actual report graph remains unchanged.

Only the visualization is bounded.

Process eligible paths in deterministic report order.

For each path:

1. Determine the required nodes.
2. Determine newly introduced edges.
3. Calculate projected node count.
4. Calculate projected edge count.
5. Retain the path only if both budgets remain satisfied.

Paths that do not fit must be omitted from the visualization.

Maintain:

```typescript
omittedPaths = candidates.length - keptPaths.length
```

Display the number of omitted paths in the graph toolbar.

Never silently hide the fact that the display is bounded.

Do not discard information from the canonical report.

## 3.5 Project nodes from complete paths only

Create projected nodes from the retained paths.

Determine node depth from the path's reverse traversal.

The changed seed must appear at depth zero.

Dependent nodes must receive increasing depths.

If a node occurs in multiple retained paths, keep its minimum depth.

Mark a node changed when:

- The source graph explicitly marks it changed, or
- It is a changed seed in the report.

Do not display unrelated graph nodes simply because they exist in the repository graph.

## 3.6 Deterministic layout

Replace the previous circular layout with a depth-based layout.

Organize nodes into layers.

Example:

```text
Depth 0          Depth 1           Depth 2

Changed API  ←   Order service  ←  Billing client
                                  Warehouse worker
```

Use stable ID sorting within each depth layer.

Calculate positions based on:

- Depth.
- Layer index.
- A fixed horizontal distance.
- A fixed vertical spacing.

Avoid random positions or layout changes between identical reports.

## 3.7 React Flow edge rendering

Render projected edges with:

- Declared relationship type.
- Confidence.
- Direction arrows.
- Consistent visual treatment.

Use:

```typescript
MarkerType.ArrowClosed
```

Distinguish CONFIRMED from PROBABLE/POSSIBLE relationships.

Preserve the actual relationship type.

An import dependency must not be visually described as runtime data flow.

Add a directional explanation:

"Arrows show the declared dependency direction (consumer → provider); impact is traced back from the changed node to its dependents."

Support:

- Node selection.
- Edge selection.
- Canvas click to clear node selection.
- Fit-to-view.
- Zoom controls.
- Non-draggable nodes.

Forward edge selection through:

```typescript
onSelectEdge(edge.id)
```

The evidence drawer must open with the actual selected edge.

## 3.8 Honest no-path experience

When no eligible paths remain, do not render an empty or fabricated repository graph.

Show:

"No resolved impact path to draw."

Explain:

"ChangeTrace did not establish a supported dependent path in the indexed snapshots. This does not prove that no consumers exist."

When the user searches for a node and there are no matches, show a separate search-specific empty state.

Do not conflate:

- No impact path.
- No search matches.
- No graph data.
- Unsupported repository content.

## 3.9 Search

Search only nodes that belong to retained impact paths.

Perform case-insensitive matching on:

- Node label.
- Node ID.

Use an accessible search input.

Filtering must not modify the underlying report.

The graph should display only edges whose two endpoints remain visible after filtering.

## 3.10 Accessible impact-path list

Retain a keyboard-accessible alternative to canvas interaction.

Provide an ordered list of actual retained paths.

Each entry should:

- Identify the changed seed.
- Show intermediate nodes.
- Show the impacted endpoint.
- Indicate reverse-impact depth.
- Indicate path confidence.
- Indicate edge count.
- Select the impacted node when activated.

A user must be able to inspect the impact result without interacting with the React Flow canvas.

Use semantic buttons and visible selected states.

Do not rely exclusively on color.

## 3.11 Explicit unresolved relationship disclosure

Do not display UNKNOWN relationships as ordinary dependency edges.

Keep them in a separate expandable disclosure.

Show:

- Relationship count.
- Source node.
- Unresolved node/target where available.
- Relationship type.
- UNKNOWN confidence.
- Source path.
- Source line.
- Detector when source location is unavailable.
- Relationship limitations.

Use:

```text
N unresolved relationship(s) omitted from the graph
```

The detailed list should be expandable.

Do not describe unresolved relationships as confirmed impacts.

---

# 4. Workstream B — Correct evidence selection and inspection

**Priority: P0 / Critical**

File:

`apps/web/src/ui/EvidenceDrawer.tsx`

The current evidence drawer shows graph edges and source metadata, but its selection model is too broad.

It initially selects an arbitrary graph edge, and it can expose relationships unrelated to a valid report-backed impact path.

Fix this.

## 4.1 Construct efficient lookup maps

Build:

```typescript
const nodeById = new Map(...);
const edgeById = new Map(...);
```

Use the maps to validate paths.

Avoid repeatedly searching complete arrays for every edge.

## 4.2 Independently validate selectable impact edges

The drawer must use the same path semantics as GraphView.

For every impact path:

- Reject UNKNOWN path confidence.
- Reject empty edge lists.
- Verify both path endpoints exist.
- Verify all edges exist.
- Require source evidence.
- Reject UNKNOWN edges.
- Reject `UNRESOLVED` edge types.
- Reject unresolved endpoints.
- Verify dependency direction and continuity.
- Verify the final endpoint equals the declared impacted node.

Only the edge IDs from valid paths may enter `visibleEdgeIds`.

The drawer must not trust that any array called `impactPaths` is automatically valid.

## 4.3 Fallback when no valid impact path exists

Some reports may contain resolved source relationships without a complete impact path.

These relationships can still be useful for evidence inspection.

Define fallback edges using:

- Non-empty source evidence.
- Confidence other than UNKNOWN.
- Type other than UNRESOLVED.
- Type other than CONTAINS.

When at least one valid impact-path edge exists, use those path edges as the selectable set.

When no valid impact-path edge exists, use the resolved source-relationship fallback.

The fallback must be explicitly labelled:

"Resolved source relationships · not an impact path"

Do not misrepresent these relationships as downstream impacts.

## 4.4 Bound edge-list rendering

Limit the list to:

```typescript
const MAX_VISIBLE_EDGES = 20;
```

Where more relationships exist, show:

```text
showing 20 of N
```

Do not render an unlimited edge list inside the evidence drawer.

## 4.5 Correct default edge selection

The default edge must be the first eligible evidence-backed edge in a supported impact path.

Do not initialize the selection with:

```typescript
report.graph.edges[0]
```

because the first edge might be:

- UNKNOWN.
- UNRESOLVED.
- Unassociated with an impact path.
- Missing source evidence.

If no path edge exists, the first valid fallback source edge may be selected.

If neither category exists, show the explicit no-edge state.

A stale selectedEdgeId that no longer exists in the eligible list must not cause an arbitrary edge to be presented as though it was selected.

## 4.6 Node-related relationship links

When a node is selected:

Show related edge-navigation buttons only for edges that are:

- Part of validated impact paths.
- Not UNKNOWN.

Do not show unresolved relationships as ordinary neighbor navigation.

Preserve the ability to navigate between related evidence-backed findings.

## 4.7 Related findings

Connect the selected edge to findings by matching their exact evidence IDs.

Connect selected nodes to findings using:

- `impactedNodeIds`.
- `changedNodeIds`.

Do not associate findings using similar paths or names.

The association must be derived from the actual report references.

## 4.8 Evidence presentation

For the selected edge, display:

- Relationship type.
- Detector.
- Rule version.
- Confidence.
- Source evidence paths.
- Source line and column where available.
- Snapshot SHA.
- Evidence kind.
- Excerpt hash where available.
- Limitations.

If no evidence is attached, explicitly state:

"This edge has no attached source evidence. Path and snapshot identity remain disclosed; no excerpt is invented."

Keep the statement that the graph is static evidence, not a runtime dependency guarantee.

---

# 5. Workstream C — Replace the global diff preview with inline file disclosures

**Priority: P0/P1**

File:

`apps/web/src/ui/DiffView.tsx`

The existing implementation separates the changed-file list from a single global patch preview.

This is not an ideal review experience because the selected file and its diff are visually separated.

Replace this with inline expandable file sections.

## 5.1 One disclosure per changed file

Each changed file must be rendered as:

```text
┌─────────────────────────────────────────────┐
│  src/orders/OrderService.ts                 │
│  MODIFIED · SOURCE · Patch available         │
│                                 +12  -4      │
├─────────────────────────────────────────────┤
│                                             │
│  Symbol summary                              │
│                                             │
│  [Method modified] [Visibility changed]      │
│                                             │
│  @@ -20,4 +20,8 @@                           │
│  - old implementation                        │
│  + new implementation                        │
│                                             │
└─────────────────────────────────────────────┘
```

Keep the patch directly underneath its own file header.

Each file should have:

- File path.
- Status.
- Category.
- Patch availability.
- Addition/deletion counts.
- Symbol-change summary.
- Patch preview.
- Limitations.

## 5.2 One file open at a time

Replace the existing selected-file state with:

```typescript
const [expandedId, setExpandedId] = useState<string | null>(
  report.changes[0]?.id ?? null
);
```

Implement a `toggle(changeId)` callback.

Behavior:

- Clicking the closed file opens it.
- Opening another file closes the previous one.
- Clicking the expanded file collapses it.
- Only one file can be expanded at once.
- The first changed file starts expanded.
- Toggling a file resets the hunk index.

Use stable report change IDs.

Do not use array indices as keys.

## 5.3 Inline rendering

Implement a helper:

```typescript
renderFileDetails(change: FileChange)
```

It should determine:

```typescript
const path = change.newPath ?? change.oldPath ?? "";
const patch = patches[path];
```

Parse only the currently rendered file's patch.

Keep hunk information scoped to the expanded file.

Do not let one file inherit another file's hunk navigation state.

## 5.4 Preserve unified and side-by-side modes

Maintain:

```typescript
type DiffMode = "unified" | "split";
```

Unified mode must show:

- Added lines.
- Removed lines.
- Context lines.
- Hunk metadata.

Side-by-side mode must show:

- Base-side lines.
- Head-side lines.
- Correct old line numbers.
- Correct new line numbers.

Use the existing patch parser.

Do not introduce a different diff algorithm in this task.

## 5.5 Hunk navigation

When a patch contains multiple hunks, provide:

- Previous hunk.
- Next hunk.
- Current hunk index.
- Total hunks.

Disable navigation at boundaries.

Reset hunk selection when another file is expanded.

Keep navigation accessible with meaningful button labels.

## 5.6 Symbol summary

Display `change.symbolChanges` inside the corresponding expanded file.

Each symbol should show:

- Change kind.
- Name.
- Confidence.

Preserve the actual symbol-change confidence.

Do not infer a symbol change when no symbol mapping was resolved.

When there are no symbol changes, show a neutral explanation such as:

"no symbol summary"

## 5.7 Missing patch behavior

When `patches[path]` is unavailable, display the fallback inside the expanded file:

"No bounded PR patch text is available for this file. ChangeTrace still provides the file status, category, line counts, graph links, and source evidence."

Do not show an unrelated or stale patch.

Do not create a synthetic diff.

Preserve any report-level file limitations.

## 5.8 Preserve patch security limits

Keep the existing retention rules:

| Limit | Maximum |
|---|---:|
| Per-file patch | 256 KiB |
| Total retained patch text | 1 MiB |
| Displayed lines | 1,000 |

Do not move patch text into:

- JSON reports.
- Markdown reports.
- IndexedDB.
- LocalStorage.
- Persistent caches.

Keep the disclaimer:

"PR patch text stays in this page's temporary memory and is excluded from report downloads and cache. Preview is capped at 256 KiB per file, 1 MiB total and 1,000 lines. Code is never executed."

The code is displayed as text, never interpreted or executed.

---

# 6. Workstream D — Evidence references as traceable evidence cards

**Priority: P1 / High**

Files:

- `apps/web/src/ui/ReportWorkspace.tsx`
- `apps/web/src/ui/EvidenceDrawer.tsx`

Replace the basic evidence table with a more meaningful evidence-reference experience.

The reviewer should be able to answer:

- What does this evidence support?
- Which finding uses it?
- Which graph relationship uses it?
- Which contract uses it?
- Which candidate test uses it?
- Which snapshot contains it?
- What is its exact evidence ID?

## 6.1 Build an evidence-association index

Implement:

```typescript
buildEvidenceAssociations(
  report: AnalysisReport
): Map<string, string[]>
```

The map is indexed by exact `evidenceId`.

Build associations using only existing report references.

Include:

### Graph relationships

For each graph edge:

- Resolve the source node label.
- Resolve the target node label.
- Associate each attached evidence ID with the edge type, direction, confidence and detector.

Example:

```text
IMPORTS: BillingClient → OrdersAPI · CONFIRMED · ast-import-resolver
```

### Findings

For each finding:

Associate its `evidenceIds` with:

```text
Finding: <finding title> — <finding explanation>
```

### Contracts

For each contract:

Associate its `evidenceIds` with:

- Rule ID.
- Operation.
- Schema detail.
- Confidence.

### Candidate tests

For each candidate test:

Associate its evidence IDs with:

- Test path.
- Association kind.
- Confidence.

Do not create a new association based on matching file paths or symbols.

The evidence ID itself is the authority.

## 6.2 EvidenceCard component

Create a reusable component:

```typescript
EvidenceCard({
  item,
  associations
})
```

Each card should contain the following sections.

**Evidence heading**

- Evidence kind.
- Source path.
- Line and column when available.

**Evidence claim**

Show:

"Supports"

followed by all actual report associations.

When no association exists, show:

"This reference has no linked finding, test, contract, or graph edge in the report."

Do not invent a relationship just to prevent an unlinked card.

**Metadata**

Show:

- Abbreviated snapshot SHA.
- Whether an excerpt hash was retained.
- Whether source text was omitted.

**Expandable reference details**

Provide an expandable section containing:

- Full evidence ID.
- Full snapshot SHA.
- Excerpt hash when available.

This section should remain compact by default.

## 6.3 Copy controls

Create a reusable:

```typescript
CopyValue
```

component.

It must:

- Display the full value.
- Provide a copy button.
- Use `navigator.clipboard.writeText`.
- Show temporary success feedback.
- Show a clear failure state when clipboard access is unavailable.

Expected states:

```text
Copy
Copied
Copy unavailable
```

Use real clipboard behavior.

Do not claim a value was copied before the browser operation succeeds.

Preserve the complete underlying identifier.

Do not silently truncate the copied value.

## 6.4 Evidence privacy

Do not include source-code excerpts.

Evidence cards must only expose:

- Source path.
- Line/column.
- Evidence kind.
- Snapshot identity.
- Hash metadata.
- Explicitly associated report claims.

Do not use an excerpt hash to reconstruct or imply source text.

Do not claim that an evidence reference establishes a conclusion beyond what its associated report record states.

## 6.5 Evidence screen layout

Replace the previous table-style evidence presentation with cards.

The screen should include:

Title:

"What supports this analysis"

Description:

"Each reference identifies the snapshot and source location behind a report claim. Source excerpts are not included in the report."

Use a responsive card grid.

Make long paths, IDs and hashes wrap without causing horizontal overflow.

Keep the empty state:

"No evidence references were emitted for this report."

---

# 7. Workstream E — Improve overview completeness and readability

**Priority: P1**

File:

`apps/web/src/ui/ReportWorkspace.tsx`

The overview currently has excessive content within its analysis-coverage card.

Long limitation and truncation text can dominate the dashboard.

Improve the information hierarchy without hiding important details.

## 7.1 Overview metrics

Keep the important summary metrics:

- Changed files.
- Changed symbols.
- Impact paths.
- Evidence references.
- Unsupported files.
- Parsed files.

Replace the previous raw graph-edge count with the evidence-reference count.

Graph-edge count belongs to the graph inspection area.

The overview should emphasize:

- The analyzed change.
- The actual downstream impact paths.
- The amount of supporting evidence.
- The remaining analysis gaps.

## 7.2 Compact coverage card

Use a dedicated:

```text
coverage-card
```

Display:

- Completeness state.
- Changed-file count.
- Unsupported-file count.
- Ignored-file count.
- Parser-error count.

Keep the metadata compact and prevent overflow.

Use wrapping for long paths and messages.

Avoid a fixed content width that breaks the card at narrow viewports.

## 7.3 Scope-note summary

Show a bounded preview:

- First truncation, when available.
- First two limitations.
- Maximum 150 characters per displayed preview.

Normalize whitespace before shortening.

Do not modify the underlying report strings.

When the card has no limitations or truncations, display:

"No additional coverage limits were reported."

## 7.4 Expandable full coverage details

When limitations or truncations exist, add a native expandable disclosure.

Title:

"Full coverage details (N)"

Inside, show separate groups:

**Truncations**

List every truncation.

**Limitations**

List every limitation.

The summary must not replace or discard the full report information.

A user must still be able to inspect every relevant restriction.

## 7.5 Completeness banner

The global banner currently shows too many long messages simultaneously.

Improve it by showing:

- At most two truncation messages.
- If no truncations exist, at most two limitations.
- At most two diagnostic warnings.

Normalize whitespace and compact each message to 180 characters.

Retain the complete underlying report metadata.

Do not replace the underlying messages with shortened values.

Keep the status-specific messaging:

**COMPLETE**

"The supported evidence set is complete."

**PARTIAL**

"A disclosed limit applies to this report."

**INSUFFICIENT**

"Evidence is insufficient for a reliable supported conclusion."

Preserve the not-executed disclosure.

Do not suppress a significant limitation simply because the preview is short.

---

# 8. Workstream F — ReportWorkspace integration

**Priority: P1**

File:

`apps/web/src/ui/ReportWorkspace.tsx`

Integrate the improved components without introducing another state-management layer.

## 8.1 State initialization

Initialize the selected edge using the first edge satisfying:

- Confidence is not UNKNOWN.
- Type is not UNRESOLVED.
- The edge appears in at least one report impact path.

Do not simply select the first edge in the complete graph.

The evidence drawer must choose a safe fallback when no valid path edge exists.

## 8.2 Graph integration

Pass the existing callbacks:

```typescript
onSelectNode
onSelectEdge
```

into GraphView.

When an edge is clicked, select the exact edge and open the appropriate impact view.

The selected edge must remain synchronized with EvidenceDrawer.

## 8.3 Evidence associations

Compute the evidence association map using:

```typescript
useMemo
```

Key it on the report object.

Avoid rebuilding the complete association map on unrelated UI state updates.

Pass the association for each evidence card.

## 8.4 Preserve existing report tabs

Retain:

```text
overview
findings
impact
changes
contracts
tests
evidence
report
```

Do not remove existing review functionality.

Ensure tab navigation, sample/live mode labels and JSON/Markdown downloads continue working.

## 8.5 Preserve test and execution disclaimers

The UI must continue communicating:

- ChangeTrace did not execute tests.
- ChangeTrace did not execute repository code.
- Candidate tests are not test results.
- Coverage evidence is revision-specific.
- The graph is a static impact estimate.
- Missing graph paths do not prove the absence of consumers.

Do not weaken these statements during visual refinement.

---

# 9. Workstream G — Responsive layout and CSS correctness

**Priority: P1**

File:

`apps/web/src/ui/styles.css`

The UI improvements must work on desktop and mobile.

Add scoped styling rather than broad global overrides.

## 9.1 Coverage cards

Use:

- `min-width: 0`.
- `overflow: hidden`.
- `overflow-wrap: anywhere`.
- `word-break: break-word`.

Ensure full limitations do not expand the overall dashboard width.

Keep expandable coverage details readable.

## 9.2 Graph

Add styling for:

- Direction note.
- Graph toolbar.
- Graph canvas.
- Accessible path list.
- Unresolved relationship disclosure.
- Empty graph state.

Maintain a reasonable graph canvas height.

Desktop target:

```text
470px
```

Mobile target:

```text
330px
```

Do not allow React Flow's intrinsic width to overflow its parent panel.

## 9.3 Inline diff

Style:

- File disclosure header.
- Expanded file border.
- Inline preview.
- Symbol summary.
- Hunk navigation.
- Missing-patch fallback.
- Unified patch.
- Split patch.

Use bounded preview heights:

- Unified: 560px.
- Split: 520px.

Keep long lines scrollable inside their own region.

Do not create page-level horizontal scrolling merely because a patch contains long source lines.

## 9.4 Evidence cards

Style:

- Card border and background.
- Evidence-kind label.
- Source location.
- Associated claims.
- Metadata.
- Expandable raw details.
- Copy values and buttons.

Ensure long SHAs and file paths wrap safely.

Use a single-column layout on narrow screens.

## 9.5 Responsive breakpoints

Preserve the existing responsive design.

At widths below 700px:

- Reduce graph canvas height.
- Reduce patch padding and typography slightly.
- Stack evidence card headings.
- Left-align source paths.
- Stack copy metadata rows.

At intermediate widths:

- Permit grid children to shrink.
- Keep graph, diff and evidence panels within their container.
- Ensure side-by-side diffs transition to stacked content when appropriate.

Do not remove functionality on mobile.

## 9.6 Avoid unnecessary redesign

The objective is to fix the actual usability defects.

Do not redesign the landing page.

Do not replace the entire stylesheet.

Do not introduce a new design system.

Preserve the existing typography, dark visual theme, component language and spacing conventions.

---

# 10. LLD specification updates

File:

`docs/changetrace-lld.md`

The implementation and authoritative UI specification must agree.

Update the corresponding interface sections around §14.

## 10.1 Results overview

Specify:

- Compact analysis-coverage state.
- Short coverage summaries.
- Expandable complete truncation/limitation details.
- Responsive text wrapping.
- Partial-analysis warning strip.

## 10.2 Dependency/impact graph

Specify that the graph is a projection of `impactPaths`.

A path can be rendered only when:

1. Its ordered edges form a continuous reverse traversal.
2. Its endpoints exist.
3. Every edge has evidence.
4. Every edge has confidence other than UNKNOWN.
5. No edge or endpoint is unresolved.

Preserve supported confidence values, including POSSIBLE.

Do not upgrade their confidence.

Specify:

```text
40 visible nodes
60 visible edges
```

The report graph remains unchanged.

Omitted paths must be counted.

Unresolved relationships remain outside the graph canvas in an expandable uncertainty summary.

## 10.3 Diff viewer

Specify:

- One disclosure row per changed file.
- First row expanded initially.
- Only one row open at a time.
- Patch rendered immediately underneath its own header.
- Inline symbol summary.
- Hunk navigation.
- Unified and side-by-side modes.
- Missing-patch explanation.
- Existing per-file, aggregate and line limits.

## 10.4 Evidence references

Specify that associations are derived only from exact evidence IDs in:

- Graph-edge evidence.
- Finding evidence.
- Contract evidence.
- Candidate-test evidence.

Specify that evidence cards show:

- What the reference supports.
- Source path and range.
- Evidence kind.
- Snapshot identity.
- Full SHA and evidence ID in expandable copyable details.

An unlinked reference must be labelled unlinked.

No source excerpts may be introduced.

## 10.5 LLD acceptance criteria

Update the handoff acceptance criteria with these UI conditions:

1. Overview coverage text fits desktop and narrow cards.
2. Complete limitations remain accessible.
3. Graph contains only complete report-backed paths.
4. UNKNOWN relationships remain outside the graph canvas.
5. An honest empty state is shown when no eligible path exists.
6. Per-file disclosures render patch text underneath the corresponding file.
7. Exactly one diff disclosure can be expanded.
8. First changed file opens by default.
9. Evidence cards use exact report IDs.
10. Full evidence IDs and snapshot SHAs are available through copy controls.
11. Unlinked evidence remains explicitly unlinked.
12. No source excerpts are added to the report.

Do not modify the functional requirement count or acceptance-test ID range unnecessarily.

Preserve all pre-existing CT identifiers.

---

# 11. Validation and verification

This is a UI implementation task, but visual correctness must be checked rather than inferred from compilation.

## 11.1 Code validation

Use Node 24 and the repository-pinned pnpm version.

Run the appropriate checks:

```powershell
pnpm lint
pnpm typecheck
```

Run the relevant frontend tests if available.

Run the complete build:

```powershell
pnpm build
```

Do not suppress existing lint or type errors.

## 11.2 Graph validation

Inspect reports covering:

- A confirmed one-edge impact path.
- A multi-edge reverse-impact path.
- Multiple paths sharing edges.
- UNKNOWN path confidence.
- An unresolved edge.
- A missing graph endpoint.
- An edge without source evidence.
- Invalid edge direction.
- No valid impact paths.
- More than 40 required nodes.
- More than 60 required edges.

Verify that no invalid path enters the canvas.

Verify that omitted-path counts are correct.

Verify that resolved fallback relationships are not labelled as impact paths.

## 11.3 Evidence validation

Check:

- Finding association.
- Contract association.
- Graph-edge association.
- Candidate-test association.
- Unlinked evidence.
- Multiple claims associated with one evidence ID.
- Unknown or missing graph labels.
- Copying complete IDs.
- Clipboard access failure.

Confirm that no source excerpt is rendered.

Confirm that no claim is synthesized for an unlinked reference.

## 11.4 Diff validation

Test:

- Zero changed files.
- One changed file.
- Multiple changed files.
- First file initially expanded.
- Opening another file closes the first.
- Clicking an expanded file collapses it.
- Multiple hunks.
- No hunks.
- Missing patch text.
- Unified mode.
- Split mode.
- Long paths.
- Long source lines.
- Symbol summary.
- Per-file limitations.

Confirm that the patch memory limits remain intact.

## 11.5 Overview validation

Test:

- COMPLETE report without limitations.
- PARTIAL report with many limitations.
- INSUFFICIENT report with many truncations.
- Very long warning messages.
- Very long paths.
- No findings.
- Many unsupported files.
- Narrow viewport.

Confirm that the overview remains readable and complete metadata remains accessible.

## 11.6 Browser testing

Where Playwright is available, verify:

- Selecting an impact path.
- Selecting a graph edge.
- Evidence drawer synchronization.
- Searching path nodes.
- Navigating the keyboard path list.
- Expanding/collapsing file disclosures.
- Changing diff mode.
- Navigating hunks.
- Expanding completeness details.
- Copying evidence IDs and SHAs.
- Mobile responsiveness.

Do not claim these scenarios passed unless the relevant browser test or manual inspection was actually performed.

---

# 12. Scope boundaries

Do not use this task to implement new analysis-engine capabilities.

The following remain outside scope:

- New language parsers.
- New graph edge types.
- New contract rules.
- New risk factors.
- Changes to coverage calculations.
- Changes to the report schema.
- Changes to GitHub ingestion.
- Changes to CLI or Action behavior.
- New database or server infrastructure.
- LLM-based explanations.
- Runtime dependency tracing.
- Source-code execution.

Do not remove repository-level graph relationships from the canonical report merely because the visual canvas shows a bounded subset.

Do not confuse visual display limits with analysis completeness.

Do not silently discard unresolved relationship metadata.

Do not persist temporary patch content.

---

# 13. Final response requirements

At completion, provide a focused UI engineering report.

## A. Components updated

List:

- DiffView.
- EvidenceDrawer.
- GraphView.
- ReportWorkspace.
- styles.css.
- LLD.

Include a short summary of each.

## B. Graph correctness

Explain:

- Complete-path validation.
- Correct edge-direction validation.
- Evidence requirement.
- UNKNOWN/UNRESOLVED exclusion.
- 40-node/60-edge projection.
- Omitted-path accounting.
- Deterministic depth layout.
- Unresolved relationship disclosure.

## C. Diff viewer

Explain:

- Accordion behavior.
- One open file at a time.
- Default expanded file.
- Inline rendering.
- Symbol summary.
- Hunk navigation.
- Missing patch fallback.
- Preserved memory limits.

## D. Evidence experience

Explain:

- Evidence association mapping.
- Evidence-card content.
- Copy ID/SHA behavior.
- Unlinked reference treatment.
- Source-excerpt privacy.

## E. Overview improvements

Explain:

- Summary-metric changes.
- Compact coverage card.
- Full-details disclosure.
- Bounded completeness-banner messages.

## F. Validation

Include exact:

- Node version.
- pnpm version.
- Lint result.
- Typecheck result.
- Relevant tests.
- Browser/E2E results.
- Build result.

Clearly distinguish checks that were run from checks that were not run.

## G. Specification

List the LLD sections and acceptance criteria updated.

## H. Remaining limitations

Report any unresolved layout, accessibility, interaction or browser-validation issues.

Do not claim full frontend acceptance based solely on a successful build.

## I. Git state

Provide:

```powershell
git status --short --branch
git rev-parse HEAD
git diff --stat
```

Confirm that no staging, commit, push, publication or deployment occurred.

---

# Execution instruction

Begin by inspecting the existing frontend and the corresponding LLD sections.

Implement the graph projection first, because the current graph can communicate relationships that are not valid complete impact paths.

Next fix evidence selection so it follows the same path-validation semantics.

Then restructure the DiffView into inline file disclosures.

Follow with evidence cards, copyable reference metadata and the compact coverage summary.

Update the LLD to match the resulting UI behavior.

Preserve all existing report and runtime contracts.

Do not turn this into a broader application redesign.

**The final objective is a trustworthy and focused release-review experience: the graph should visualize only supported impact paths, evidence should explain exactly what it supports, the diff should stay attached to its changed file, and completeness information should remain readable without losing important limitations.**

## Archive notes

None.

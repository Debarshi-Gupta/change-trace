# Prompt 15 — Fix the outstanding UI test failure

## Record metadata

- **Date:** 2026-12-14
- **Commit:** #14
- **Implementation environment:** Existing local ChangeTrace workspace
- **Project:** ChangeTrace
- **Repository:** [https://github.com/Debarshi-Gupta/change-trace](https://github.com/Debarshi-Gupta/change-trace)

## User prompt text

# 1. Mission

Investigate and fix the outstanding UI test failure affecting the GitHub Actions CI pipeline.

The immediate objective is to ensure that the existing frontend tests correctly validate the graph-projection behavior introduced in Commit #11.

The application previously used broad graph aggregation for large repositories.

That behavior was subsequently replaced with a stricter evidence-backed impact graph.

The visual graph now displays only relationships that belong to complete, valid impact paths.

However, the existing test suite still contains fixtures and assertions based on the older aggregation model.

Consequently, the tests no longer represent the actual expected behavior of the application.

**Fix the obsolete test assumptions without reverting the new graph-projection architecture or weakening its evidence-validation requirements.**

This is a focused test-correction task.

Do not redesign the graph component.

Do not change the report schema.

Do not modify analysis-core.

Do not introduce synthetic production behavior merely to make tests pass.

The objective is to make the existing UI surface tests accurately validate the current graph-projection contract.

---

# 2. Repository and execution constraints

Continue in the existing repository and current branch.

Expected starting revision:

`db71bed99faa1d4b32b3df96671470d219a6cf39`

Start with:

```powershell
git status --short --branch
git rev-parse HEAD
git diff --stat
```

Inspect:

- `.github/workflows/ci.yml`.
- The latest available CI failure.
- `apps/web/src/ui/ui-surfaces.test.tsx`.
- `apps/web/src/ui/GraphView.tsx`.
- The current `projectGraph()` implementation.
- Related graph-projection tests.
- The previous Commit #11 graph-refinement changes.

Preserve existing user modifications.

Do not reset or recreate the repository.

Do not modify the CI workflow merely to hide a failing test.

The existing test requirements must remain enforced.

---

# 3. Root-cause investigation

**Priority: Critical**

Inspect the bounded graph projection tests in:

`apps/web/src/ui/ui-surfaces.test.tsx`

Locate:

```typescript
describe("bounded graph projection", () => {
```

Inspect the fixture helper:

```typescript
function graphReport(count: number): AnalysisReport
```

The current helper constructs:

- A large collection of FILE graph nodes.
- Confirmed IMPORTS graph edges.
- A changed seed node.
- An AnalysisReport derived from an existing sample scenario.

However, the fixture currently has two important incompatibilities with the new projection semantics.

## 3.1 Empty edge evidence

The fixture previously created edges using:

```typescript
evidence: []
```

The updated graph projection rejects edges that do not have supporting source evidence.

A confirmed-looking edge without an evidence reference must not enter the visual impact graph.

Do not relax this requirement.

## 3.2 Empty impact paths

The fixture previously returned:

```typescript
impactPaths: []
```

The new graph projection is based on actual, validated impact paths.

A collection of graph edges does not automatically constitute a valid impact path.

Therefore, the old fixture cannot test the intended projection behavior.

## 3.3 Outdated aggregation expectations

The existing tests still expect:

- Aggregation into service groups above 5,000 nodes.
- Exactly three service groups.
- An aggregation flag.
- An `omitted` count representing excluded source nodes.

These assertions describe the previous visualization design.

The newer implementation instead:

1. Validates complete impact paths.
2. Requires evidence-backed edges.
3. Projects actual path nodes.
4. Applies deterministic node and edge display budgets.
5. Counts omitted impact paths.

Update the tests to reflect this new behavior.

Do not reintroduce service aggregation solely to satisfy obsolete expectations.

---

# 4. Fix the graph-report fixture

**Priority: Critical**

Update the existing `graphReport(count)` helper.

It must produce a realistic report fixture containing:

- A changed seed node.
- Multiple dependent nodes.
- Confirmed IMPORTS edges.
- Source evidence for every edge.
- A complete impact path for every eligible edge.

## 4.1 Generate graph nodes

Keep the existing deterministic node generation.

Use:

```typescript
const nodes = Array.from(
  { length: count },
  (_, index) => ({
    id: `FILE:services/svc-${index % 3}/f${index}.ts`,
    type: "FILE",
    label: `f${index}.ts`,
    path: `services/svc-${index % 3}/f${index}.ts`,
    changed: index === 0
  })
);
```

The first node must remain the changed seed.

Its ID is:

```text
FILE:services/svc-0/f0.ts
```

Use the remaining nodes to represent dependents.

Maintain deterministic ordering.

## 4.2 Generate edges with actual evidence

Construct the existing bounded edge set:

```typescript
const edges = nodes.slice(1, 40).map((node, index) => ({
  id: `e${index}`,
  from: node.id,
  to: nodes[0]!.id,
  type: "IMPORTS",
  confidence: "CONFIRMED" as const,
  detector: "test",
  ruleVersion: "1",
  evidence: [
    {
      evidenceId: `ev${index}`,
      snapshotSha: "a".repeat(40),
      path: node.path,
      evidenceKind: "AST_IMPORT" as const
    }
  ]
}));
```

Requirements:

- Each edge must have a unique ID.
- Each evidence reference must have a unique evidence ID.
- The snapshot SHA must be a valid 40-character hexadecimal SHA.
- The path must correspond to the dependent source node.
- The evidence kind must be `AST_IMPORT`.
- The edge confidence remains `CONFIRMED`.

These are synthetic test fixtures, not production evidence.

Their purpose is to satisfy the actual graph evidence contract.

Do not weaken the production requirement that visualized edges have real report evidence.

## 4.3 Generate complete impact paths

Construct one path for each edge:

```typescript
const impactPaths = edges.map((edge, index) => ({
  id: `p${index}`,
  seedNodeId: nodes[0]!.id,
  impactedNodeId: nodes[index + 1]!.id,
  edgeIds: [edge.id],
  depth: 1,
  confidence: "CONFIRMED" as const
}));
```

Maintain the correct dependency direction:

```text
Dependent → Changed Provider
```

The impact path starts from the changed provider and traces back to the dependent.

Each path must:

- Reference a valid seed.
- Reference a valid impacted node.
- Reference an existing edge.
- Have the correct depth.
- Have CONFIRMED confidence.
- Have evidence available through its referenced edge.

## 4.4 Return the complete fixture

Update the helper to return:

```typescript
return {
  ...scenario.report,
  graph: {
    nodes,
    edges,
    impactPaths
  }
};
```

Do not insert additional sample relationships or fabricated findings.

Keep the existing sample report metadata and all unrelated report sections intact.

---

# 5. Replace the obsolete large-graph aggregation test

**Priority: High**

Replace the previous test:

```text
aggregates above 5,000 nodes into deterministic service groups
```

with:

```text
projects only evidence-backed impact paths from large source graphs
```

Use:

```typescript
const projection = projectGraph(graphReport(5_001));
```

The test should validate the new bounded evidence-backed projection.

## 5.1 Expected node count

The fixture has:

- One changed seed.
- Thirty-nine dependent nodes with valid impact paths.
- Thousands of additional graph nodes without corresponding retained impact paths.

Expected:

```typescript
expect(projection.nodes).toHaveLength(40);
```

## 5.2 Expected edge count

There are 39 valid evidence-backed edges.

Expected:

```typescript
expect(projection.edges).toHaveLength(39);
```

## 5.3 Expected impact path count

Expected:

```typescript
expect(projection.paths).toHaveLength(39);
```

## 5.4 Changed seed validation

Ensure the changed node remains marked:

```typescript
expect(projection.nodes[0]!.changed).toBe(true);
```

## 5.5 Unrelated source exclusion

The 5,001-node report must not cause unrelated nodes to appear in the projected graph.

For example:

```typescript
expect(
  projection.nodes.some(
    (node) =>
      node.id === "FILE:services/svc-2/f5000.ts"
  )
).toBe(false);
```

This is important.

A large repository graph must not automatically translate into a large visual impact graph.

Only retained evidence-backed impact paths should contribute nodes and edges.

Do not make the implementation aggregate unrelated nodes into service groups to satisfy this test.

---

# 6. Replace the obsolete graph-cap test

**Priority: High**

Replace the earlier test:

```text
caps the visible list below the aggregation threshold and discloses the omission
```

with:

```text
caps retained evidence paths by node and edge display budgets
```

Use:

```typescript
const projection = projectGraph(
  graphReport(620),
  8,
  5
);
```

This test must verify the new node/edge/path projection behavior.

## 6.1 Node count

The changed seed plus five retained dependent nodes should produce:

```typescript
expect(projection.nodes).toHaveLength(6);
```

## 6.2 Edge count

The edge budget is five:

```typescript
expect(projection.edges).toHaveLength(5);
```

## 6.3 Retained path count

The graph should retain five complete impact paths:

```typescript
expect(projection.paths).toHaveLength(5);
```

## 6.4 Omitted path count

The fixture contains 39 eligible paths.

Five are retained.

The number omitted must be:

```typescript
expect(projection.omittedPaths).toBe(34);
```

This count must represent omitted eligible impact paths, not the difference between total repository nodes and rendered nodes.

## 6.5 Changed seed validation

Preserve:

```typescript
expect(projection.nodes[0]!.changed).toBe(true);
```

The changed seed must always remain identifiable in the projected view.

## 6.6 Do not alter projection behavior to satisfy the fixture

The implementation in `GraphView.tsx` is authoritative for the current projection semantics.

Update the tests to accurately represent valid report data.

Do not:

- Increase the visual budget.
- Disable evidence checks.
- Reintroduce aggregation.
- Treat edges as paths without an `impactPaths` entry.
- Count unrelated nodes as omitted impact paths.

---

# 7. Preserve the existing graph correctness guarantees

The changed tests must not weaken Commit #11's existing behavior.

Ensure the new fixtures are compatible with the following guarantees:

1. Paths with UNKNOWN confidence are excluded.
2. UNRESOLVED edges are excluded.
3. Edges with missing evidence are excluded.
4. Missing path endpoints are excluded.
5. Broken edge continuity is excluded.
6. Incorrect reverse traversal direction is excluded.
7. Only valid impact paths contribute projected nodes.
8. Projection ordering is deterministic.
9. Node and edge budgets are respected.
10. Omitted path counts are accurate.
11. The underlying AnalysisReport remains unchanged.

The test fixture should satisfy the valid path requirements rather than bypassing them.

Preserve the distinction between the complete canonical report graph and its bounded frontend visualization.

---

# 8. Validation strategy

## 8.1 Focused frontend tests

Run the relevant UI surface test file first.

Use the repository's existing test runner.

Example:

```powershell
pnpm --filter @changetrace/web test -- ui-surfaces.test.tsx
```

If the repository uses a different invocation for targeted Vitest execution, inspect its package scripts and use the supported command.

Verify:

- The new fixture builds a valid AnalysisReport.
- Evidence references validate.
- All generated path references resolve.
- The large-graph projection test passes.
- The node/edge budget test passes.
- Existing UI surface tests remain unaffected.

Do not use `skip`, `todo` or weakened assertions to hide failures.

## 8.2 Workspace verification

After the focused test passes, execute the appropriate existing checks:

```powershell
pnpm lint
pnpm typecheck
pnpm test
```

Run E2E and build checks if the full GitHub Actions workflow requires them and the environment permits.

Do not remove existing CI stages.

Do not bypass test execution.

## 8.3 GitHub Actions verification

The purpose of the change is to correct the UI test suite so that the configured GitHub CI pipeline can pass again.

Ensure the test changes are compatible with the actual `main` branch workflow.

However:

- A successful local test is not a successful hosted GitHub Actions run.
- Do not claim a hosted CI result without a corresponding run.
- Preserve the exact distinction in the final validation report.

---

# 9. Scope restrictions

This is exclusively a test-fixture and regression-test alignment task.

Do not modify:

- `GraphView.tsx`.
- `EvidenceDrawer.tsx`.
- `DiffView.tsx`.
- `ReportWorkspace.tsx`.
- `styles.css`.
- `analysis-core`.
- Contracts.
- Reporting.
- Parser adapters.
- CLI.
- GitHub Action.
- CI configuration.

The task should be completed within:

`apps/web/src/ui/ui-surfaces.test.tsx`

If a genuine defect is discovered in `projectGraph()`, stop and document the defect separately rather than silently expanding this test-only change into an implementation rewrite.

Do not introduce new dependencies.

Do not modify package versions or the lockfile.

Do not modify the LLD.

---

# 10. Final response requirements

Provide a short engineering report.

## A. Root cause

Explain why the old graph projection tests no longer matched the current implementation.

## B. Test fixture changes

Explain:

- Evidence-backed edges.
- AST_IMPORT evidence.
- Valid impact paths.
- Changed seed.
- Deterministic node IDs.

## C. Updated regression tests

List both updated tests and their expected assertions.

## D. Validation

Include:

- Node version.
- pnpm version.
- Targeted test result.
- Full test result.
- Lint.
- Typecheck.
- E2E/build status where applicable.
- Hosted CI status, if available.

## E. Scope confirmation

Confirm that the correction did not weaken or rewrite the graph projection implementation.

## F. Git state

Provide:

```powershell
git status --short --branch
git rev-parse HEAD
git diff --stat
```

Confirm no changes were staged, committed, pushed, deployed or published.

---

# Execution instruction

Inspect the failed tests and current graph-projection implementation.

Identify the discrepancy between the old service-aggregation assumptions and the newer evidence-backed impact-path semantics.

Update the graph fixture so every eligible edge has valid source evidence and every eligible relationship has a complete impact path.

Replace the old aggregation assertions with assertions for bounded evidence-backed paths.

Run the focused UI test and the applicable workspace validation.

Do not modify production graph behavior merely to make outdated tests pass.

**The final objective is to restore CI compatibility by making the frontend test suite validate the actual ChangeTrace architecture: a graph visualization built only from complete, evidence-backed impact paths, with deterministic node/edge budgets and explicit accounting for omitted paths.**

## Archive notes

None.

# Prompt 20 — Fix responsive-layout defects

## Record metadata

- **Date:** 2026-12-14
- **Commit:** #19
- **Implementation environment:** Existing local ChangeTrace workspace
- **Project:** ChangeTrace
- **Repository:** [https://github.com/Debarshi-Gupta/change-trace](https://github.com/Debarshi-Gupta/change-trace)

## User prompt text

# 1. Mission

Fix the remaining responsive-layout defects in the ChangeTrace frontend.

The application contains several information-dense review surfaces:

- Impact graph.
- Dependency-edge inspector.
- Evidence drawer.
- Inline diff viewer.
- Report previews.
- Contract findings.
- Completeness and diagnostic messages.
- Report navigation tabs.
- Mobile top navigation.

These components display content that can be substantially wider than a typical mobile viewport.

Examples include:

- Long file paths.
- Full SHA-1 identifiers.
- Evidence IDs.
- Graph node IDs.
- Edge relationship metadata.
- Long diagnostic messages.
- Source-code lines.
- JSON and Markdown previews.

Although individual components already have responsive layouts, nested flex/grid containers and unbreakable text can still force the document wider than the viewport.

The resulting experience includes:

- Unwanted horizontal scrolling.
- Content extending beyond cards.
- Evidence metadata being clipped.
- Oversized navigation rows.
- Diff previews forcing page-level horizontal overflow.
- Graph nodes exceeding their containing panel.

**The objective is to implement a consistent application-wide text-wrapping and width-containment strategy, then strengthen the mobile E2E test to verify actual document-level overflow.**

Do not merely hide scrollbars.

Do not remove report information.

Do not truncate evidence identifiers or source paths to conceal layout problems.

Do not redesign the application's component hierarchy.

Fix the underlying width and wrapping constraints while retaining existing review functionality.

---

# 2. Repository and workspace constraints

Continue in the existing repository.

Expected starting HEAD:

`6d19e7df3ee8628eeb9e2cede74ecb4b449a71a7`

Inspect:

```powershell
git status --short --branch
git rev-parse HEAD
git diff --stat
```

Primary files:

```text
apps/web/src/ui/styles.css
apps/web/e2e/ui.spec.ts
```

Preserve existing modifications.

Do not alter:

- Report contracts.
- Analysis-core.
- Dependency graph logic.
- Diff parsing.
- Evidence associations.
- React routing.
- Analysis engine.
- CLI.
- GitHub Action.
- Package dependencies.
- Lockfile.

Use the existing CSS architecture and Playwright setup.

Do not introduce new UI dependencies.

---

# 3. Workstream A — Establish correct root-level width constraints

**Priority: P0 / Critical**

File:

`apps/web/src/ui/styles.css`

The application must be able to shrink to the width of its containing viewport.

Nested flex/grid elements often retain an intrinsic minimum width based on their content.

Long strings such as hashes, identifiers and source paths can therefore force their parent containers beyond the intended width.

Introduce explicit root-level width constraints.

## 3.1 Root elements

Add:

```css
html,
body,
#root {
  width: 100%;
  max-width: 100%;
  min-width: 0;
}
```

This ensures that:

- The document does not inherit an unnecessary minimum width.
- The body remains within the available width.
- React's root container can shrink appropriately.

Avoid assigning a fixed desktop-oriented minimum width to the body.

## 3.2 Horizontal overflow

Add:

```css
body {
  min-width: 0;
  overflow-x: clip;
}
```

The intention is to prevent accidental page-level horizontal overflow.

However, this must be combined with actual content-width corrections.

Do not rely on `overflow-x: clip` as the sole solution.

The children themselves must fit within their parent containers.

Preserve intentional bounded scrolling within the appropriate code or patch-preview panels where required.

---

# 4. Workstream B — Correct nested flex and grid minimum widths

**Priority: P0 / Critical**

Apply:

```css
:where(
  .shell,
  .results-shell,
  .content-grid,
  .content-grid>*,
  .side-stack,
  .graph-panel,
  .evidence-panel,
  .patch-inline,
  .patch-file-entry,
  .edge-list,
  .edge-button,
  .evidence-location,
  .evidence-raw,
  .direction-panel
) {
  min-width: 0;
}
```

These elements participate in the application's nested flex/grid review layout.

The default intrinsic minimum width can prevent them from shrinking.

Set `min-width: 0` where necessary.

## 4.1 Preserve component layout

Do not:

- Remove the grid layout.
- Collapse all desktop columns.
- Fix the problem by applying arbitrary fixed widths.
- Change the desktop sidebar structure unnecessarily.
- Hide evidence fields.

The intention is to permit existing responsive layouts to shrink naturally.

## 4.2 Use targeted grouping

Use the CSS `:where()` selector to keep specificity low.

Do not add a large number of overlapping high-specificity overrides.

Preserve existing component-specific styles wherever possible.

---

# 5. Workstream C — Introduce consistent long-text wrapping

**Priority: P0 / Critical**

Long unbroken strings are a major source of horizontal overflow.

Introduce a general wrapping policy for text-bearing elements.

Add:

```css
:where(
  p,
  h1,
  h2,
  h3,
  h4,
  li,
  span,
  strong,
  small,
  code,
  a,
  button,
  label,
  summary,
  td,
  th
) {
  overflow-wrap: anywhere;
}
```

This should allow content to wrap when it exceeds its containing block.

Examples include:

```text
apps/service-management/src/very/long/package/path/OrderService.ts
```

```text
evidence:sha256:very-long-identifier-without-natural-breaks
```

```text
c6e6d7958c752bddddce3aad60c21e0ed544806f
```

## 5.1 Preserve readable text

Do not force aggressive `word-break: break-all` across the entire application.

Use `overflow-wrap: anywhere` as the general policy.

Apply stronger breaking only to fields such as:

- Full SHA values.
- Hashes.
- Machine-generated identifiers.
- Extremely long code tokens.

Normal explanatory prose should still wrap at natural word boundaries whenever possible.

## 5.2 Flexible controls

Some controls previously assumed their content would always fit on one line.

Update:

```css
.outline-button,
.progress-box button,
.limits-table th,
.not-executed {
  white-space: normal;
}
```

Buttons and status messages should wrap rather than force their parent container wider.

Preserve button interaction and click-target usability.

Do not cause text to overlap icons.

---

# 6. Workstream D — Responsive report navigation

**Priority: P1**

The report workspace has multiple navigation tabs.

On narrow screens, tab labels and their combined width can exceed the available horizontal space.

Update:

```css
.report-tabs {
  flex-wrap: wrap;
  overflow: visible;
}

.report-tabs button {
  white-space: normal;
}
```

The navigation must retain all existing tabs:

```text
Overview
Findings
Impact graph
Changes
Contracts
Tests
Evidence
Report
```

The layout should:

- Wrap onto additional rows when necessary.
- Keep all tabs accessible.
- Retain their selected state.
- Avoid page-level horizontal overflow.
- Preserve keyboard interaction.

Do not hide tabs to fit the viewport.

Do not reduce their text into ambiguous abbreviations merely to fit one row.

Do not force the report tabs into a horizontal scroll-only interface.

---

# 7. Workstream E — Fix evidence-location and metadata overflow

**Priority: P1**

Evidence references contain potentially long paths, hashes and identifiers.

Improve their layout.

## 7.1 Evidence location layout

Use:

```css
.evidence-location {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 6px;
}
```

The source location should use one responsive column on narrow layouts.

Allow its children to shrink:

```css
.evidence-location>* {
  min-width: 0;
  max-width: 100%;
  overflow-wrap: anywhere;
}
```

## 7.2 SHA and identifier wrapping

Apply:

```css
.evidence-location code {
  white-space: normal;
  word-break: break-all;
}
```

Full snapshot SHAs must remain visible.

Do not truncate the actual identifier because it is too long.

Retain copy functionality and full underlying values.

The text should be allowed to break across lines.

## 7.3 Graph edge labels

Apply:

```css
.edge-button strong,
.edge-button small {
  min-width: 0;
  overflow-wrap: anywhere;
}
```

This prevents long source and target identifiers from forcing edge cards beyond their panel.

Preserve:

- Confidence badges.
- Relationship types.
- Detector labels.
- Source metadata.

Do not remove graph information solely for layout convenience.

## 7.4 Flexible metadata rows

Apply:

```css
.evidence-pair,
.sha-row,
.result-context {
  min-width: 0;
  flex-wrap: wrap;
}
```

These rows should reorganize naturally when there is insufficient horizontal space.

Avoid overlapping copy buttons and metadata.

---

# 8. Workstream F — Prevent report and diff preview overflow

**Priority: P0 / Critical**

Report previews and patch lines are especially sensitive because they can contain long unbroken strings.

Update:

```css
.report-preview,
.patch-inline .report-preview {
  max-width: 100%;
  overflow-x: hidden;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
  word-break: normal;
}
```

This enables multiline wrapping of report-preview text.

Preserve the text content.

Do not modify report serialization or downloadable Markdown/JSON.

The correction applies only to on-screen preview rendering.

## 8.1 Patch-line wrapping

Add:

```css
.patch-line {
  overflow-wrap: anywhere;
  word-break: break-word;
}
```

Ensure patch lines remain inside the inline patch container.

Long source code should not push the entire report page horizontally.

Preserve:

- Addition/deletion styling.
- Hunk metadata.
- File-level disclosure behavior.
- Unified/split modes.
- Hunk navigation.
- Missing-patch fallback.

Do not truncate the source line in the underlying report.

## 8.2 Preserve side-by-side behavior

On desktop, preserve the existing split diff layout.

On narrow screens, allow its existing responsive rule to collapse the layout into one column.

Do not force the desktop two-column layout to remain in place at 375px.

Do not remove the user's ability to switch between Unified and Side-by-side modes.

The layout should adapt to the available width while retaining both modes.

---

# 9. Workstream G — Fix graph-node text overflow

**Priority: P1**

React Flow nodes can contain long identifiers and source paths.

These values can force nodes to become wider than their intended size.

Add:

```css
.react-flow__node {
  min-width: 0;
  overflow-wrap: anywhere;
  word-break: break-word;
}
```

This ensures:

- Long node identifiers wrap.
- Node text remains visible.
- Node dimensions respect the available layout.
- The graph remains within the viewport.

Retain:

- Node selection.
- Edge selection.
- Confidence indicators.
- Existing graph direction.
- Bounded visual projection.
- Evidence associations.
- Accessible path list.

Do not change the graph projection budget of 40 nodes and 60 edges.

Do not modify `projectGraph()`.

This is a display-level correction.

---

# 10. Workstream H — Constrain the application root

**Priority: P1**

Apply:

```css
#root {
  overflow-wrap: anywhere;
  word-break: normal;
}
```

This is a final containment safeguard for content that has not been assigned a more specific wrapping rule.

Do not use `word-break: break-all` at the root.

Keep stronger breaking restricted to identifiers and source metadata.

Avoid horizontal overflow caused by:

- Long repository names.
- Report IDs.
- Deep-link URLs.
- Diagnostic paths.
- Evidence IDs.
- Sample scenario titles.

---

# 11. Workstream I — Responsive header behavior

**Priority: P1**

The mobile topbar currently has limited available horizontal space.

At viewport widths below 700px, allow the header to wrap.

Add:

```css
@media (max-width: 700px) {
  .topbar {
    height: auto;
    min-height: 64px;
    flex-wrap: wrap;
    gap: 10px;
    padding: 10px 0;
  }

  .info-nav,
  .top-actions {
    min-width: 0;
    flex-wrap: wrap;
  }
}
```

The header must preserve:

- ChangeTrace trademark wordmark.
- Navigation controls.
- Creator attribution.
- Relevant action buttons.

Do not hide important navigation items.

Do not cause the footer or content width to affect the header.

At narrow widths, items should wrap onto additional lines.

Maintain accessible spacing between interactive controls.

---

# 12. Workstream J — Strengthen responsive E2E validation

**Priority: P0 / Critical**

File:

`apps/web/e2e/ui.spec.ts`

Update:

```typescript
test(
  "responsive sample keeps graph, diff and drawer within a mobile viewport (WP-8.11)",
  async ({ page }) => {
    // ...
  }
);
```

The objective is to verify the complete document width, not just the dimensions of individual UI components.

## 12.1 Use a realistic mobile viewport

Keep:

```typescript
await page.setViewportSize({
  width: 375,
  height: 812
});
```

This represents a narrow mobile device.

Navigate to:

```typescript
await page.goto("/sample/orders-contract");
```

## 12.2 Verify the body minimum width

Replace the previous assertion:

```typescript
await expect(page.locator("body"))
  .toHaveCSS("min-width", "360px");
```

with:

```typescript
await expect(page.locator("body"))
  .toHaveCSS("min-width", "0px");
```

The application body must be permitted to shrink to the viewport width.

Do not enforce a 360px minimum width.

## 12.3 Verify the Impact graph

Open:

```typescript
await page.getByRole("button", {
  name: "Impact graph"
}).click();
```

Retrieve:

```typescript
const canvas = await page
  .locator(".graph-canvas")
  .boundingBox();
```

Keep the existing dimension assertions:

```typescript
expect(canvas?.width).toBeLessThanOrEqual(375);
expect(canvas?.height).toBe(330);
```

Additionally assert:

```typescript
expect(
  await page.evaluate(
    () => document.documentElement.scrollWidth
  )
).toBeLessThanOrEqual(375);
```

This verifies that the entire document remains within the viewport after graph rendering.

It is not sufficient for the canvas itself to fit if another component causes overflow elsewhere.

## 12.4 Verify the Changes view

Navigate:

```typescript
await page.getByRole("button", {
  name: "Changes"
}).click();
```

Switch to side-by-side mode:

```typescript
await page.getByRole("button", {
  name: "Side by side"
}).click();
```

Inspect:

```typescript
const columns = await page
  .locator(".split-diff")
  .evaluate((element) =>
    getComputedStyle(element).gridTemplateColumns
  );
```

Preserve:

```typescript
expect(columns.split(" ")).toHaveLength(1);
```

The split-diff component must collapse into a single responsive column at the mobile breakpoint.

After switching modes, verify again:

```typescript
expect(
  await page.evaluate(
    () => document.documentElement.scrollWidth
  )
).toBeLessThanOrEqual(375);
```

This establishes that the diff mode does not create page-level horizontal overflow.

## 12.5 Keep both document-width assertions

Do not remove either assertion.

The two checks exercise different rendered states:

1. Impact graph.
2. Side-by-side diff.

The test must prove that both remain within the mobile viewport.

Do not replace these assertions with a simple body-width check.

The browser document's actual scroll width is the important measurement.

---

# 13. Workstream K — Preserve accessibility and previous responsive behavior

**Priority: High**

The responsive changes must not create new accessibility regressions.

The existing WP-8.10 test must continue checking for serious and critical axe violations.

Preserve the existing E2E coverage for:

- Landing page.
- Capabilities page.
- Report workspace.

Do not:

- Remove interactive controls.
- Introduce horizontal-scroll-only navigation.
- Hide evidence metadata.
- Reduce keyboard accessibility.
- Use color as the only visual signal.
- Add content that overlaps existing controls.
- Obscure the global creator-attribution footer.

Allow long text to wrap while retaining appropriate semantics.

Interactive buttons must retain usable dimensions.

Report content must remain understandable at narrow widths.

---

# 14. CSS implementation quality requirements

The CSS changes should remain small, centralized and understandable.

Use:

- `min-width: 0`.
- `max-width: 100%`.
- `overflow-wrap: anywhere`.
- Targeted `word-break`.
- Flex wrapping.
- Responsive grid layout.
- Bounded component-level scrolling.

Avoid:

- Global `word-break: break-all`.
- Fixed widths that conflict with responsive layout.
- Excessive `!important`.
- Duplicate competing media queries.
- Hiding all overflow indiscriminately.
- Text truncation as a substitute for wrapping.
- Removing useful report information.

Keep new global selectors limited to actual shared layout requirements.

Group related rules logically.

Do not alter existing design tokens or typography merely to fix width overflow.

---

# 15. Validation requirements

## 15.1 Mobile E2E validation

Run the WP-8.11 scenario at 375 × 812.

Verify:

- Body minimum width is zero.
- Impact graph canvas width does not exceed 375px.
- Impact graph height remains 330px.
- Document scroll width does not exceed 375px after graph rendering.
- Split diff has one column.
- Document scroll width does not exceed 375px after switching diff mode.

## 15.2 Other responsive widths

Where practical, repeat the test using:

- 320px.
- 375px.
- 390px.
- 768px.
- 1024px.

Check that:

- Long evidence identifiers wrap.
- Paths remain visible.
- The navigation tabs remain accessible.
- No page-level horizontal overflow appears.
- Desktop graph layout remains intact.
- Desktop side-by-side diff remains available.

Do not claim a breakpoint has been validated unless it has actually been tested.

## 15.3 Workspace validation

Run the repository's normal checks:

```powershell
pnpm lint
pnpm typecheck
pnpm test
pnpm test:e2e
pnpm build
```

Use the pinned Node 24 and pnpm version.

Do not remove any previous CI stages.

Do not suppress warnings or test failures.

If an environment restriction prevents a check, record it explicitly.

## 15.4 Visual inspection

Inspect the mobile interface at 375px width.

Pay particular attention to:

- Report tabs.
- Evidence card metadata.
- Long SHA values.
- Graph edge cards.
- Graph nodes.
- Inline patch text.
- Split diff.
- Report JSON/Markdown preview.
- Topbar.
- Creator signature footer.

A passing scroll-width test does not automatically prove that all text is readable.

Check that content is neither clipped nor overlapped.

---

# 16. Scope boundaries

This task is a CSS and E2E refinement.

Do not:

- Modify application functionality.
- Change report schemas.
- Modify graph projection.
- Modify evidence mapping.
- Change analysis limits.
- Rewrite the diff parser.
- Change API behavior.
- Introduce new dependencies.
- Change browser routing.
- Alter archive or CLI behavior.
- Modify the GitHub Action.
- Change the deployment architecture.

Keep the changes within:

```text
apps/web/src/ui/styles.css
apps/web/e2e/ui.spec.ts
```

Do not change the canonical report content to make it shorter.

Do not drop identifiers or evidence to achieve responsive rendering.

---

# 17. Final response requirements

At completion provide an implementation summary.

## A. Root cause

Explain why long text and nested layouts were causing horizontal overflow.

## B. CSS corrections

Summarize:

- Root width constraints.
- Nested `min-width: 0`.
- General text wrapping.
- Flexible report tabs.
- Evidence metadata.
- Patch preview.
- Graph nodes.
- Mobile header.

## C. E2E correction

Show:

- Mobile viewport.
- Body minimum width assertion.
- Graph canvas width/height.
- First document scroll-width assertion.
- Split-diff one-column assertion.
- Second document scroll-width assertion.

## D. Validation

Report:

- Node/pnpm versions.
- Focused WP-8.11 result.
- Full E2E result.
- Lint.
- Typecheck.
- Unit tests.
- Build.
- Other viewport checks, if performed.

## E. Remaining limitations

Identify any untested responsive breakpoints or accessibility concerns.

## F. Git state

Provide:

```powershell
git status --short --branch
git rev-parse HEAD
git diff --stat
```

Confirm that no files were staged, committed, pushed, deployed or published.

---

# Execution instruction

Inspect the existing global styles, nested review layouts and responsive E2E test.

Implement root width constraints and targeted minimum-width corrections first.

Then address text wrapping for paths, evidence hashes, report previews, patch lines and graph nodes.

Make the report tabs and mobile topbar wrap naturally.

Finally, update WP-8.11 to verify actual document scroll width after both graph and diff rendering.

Preserve all existing report content, navigation and accessibility behavior.

Do not use hidden overflow as the sole fix.

**The final objective is a genuinely responsive ChangeTrace review experience in which long source paths, hashes, graph identifiers and report content remain readable within mobile viewports, without horizontal document overflow or loss of evidence.**

## Archive notes

None.

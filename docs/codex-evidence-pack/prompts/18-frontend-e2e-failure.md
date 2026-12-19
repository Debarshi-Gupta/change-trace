# Prompt 18 — Correct the frontend E2E failure

## Record metadata

- **Date:** 2026-12-14
- **Commit:** #17
- **Implementation environment:** Existing local ChangeTrace workspace
- **Project:** ChangeTrace
- **Repository:** [https://github.com/Debarshi-Gupta/change-trace](https://github.com/Debarshi-Gupta/change-trace)

## User prompt text

# 1. Mission

Investigate and correct the outstanding GitHub Actions CI failure associated with the frontend end-to-end tests.

The ChangeTrace frontend has recently been updated to display changed files through inline expandable disclosures.

Each changed file has its own header and patch preview.

The intended behavior is:

- The first changed file starts expanded.
- Only one file can be expanded at a time.
- Clicking an expanded file collapses it.
- Clicking a collapsed file expands it.
- The patch remains associated with its corresponding file.
- The expanded state is exposed through the appropriate accessibility attributes.

However, the existing Playwright E2E test does not correctly account for the initial expanded state.

The test currently clicks the first file header before checking its patch contents.

Because that file is already expanded, the click collapses it, causing the subsequent visibility assertion to fail.

**The objective is to correct the E2E test so that it accurately verifies the initial disclosure state, collapse behavior and reopening behavior.**

Do not change the production UI component merely to accommodate an incorrect test assumption.

Do not remove existing diff-viewer coverage.

Do not weaken the Playwright assertions.

The correction must verify the actual interactive behavior of the application.

---

# 2. Repository and execution constraints

Continue in the existing ChangeTrace repository.

Expected starting HEAD:

`ae0cb39b78907a3939ab84a9394adbfacc7c4081`

Inspect:

```powershell
git status --short --branch
git rev-parse HEAD
git diff --stat
```

Review:

- `.github/workflows/ci.yml`.
- `apps/web/e2e/ui.spec.ts`.
- `apps/web/src/ui/DiffView.tsx`.
- The current inline file-disclosure implementation.
- Existing Playwright test configuration.
- The preceding Commit #11 UI-refinement changes.

Preserve all existing work.

Keep the change narrowly scoped to:

`apps/web/e2e/ui.spec.ts`

Do not modify:

- `DiffView.tsx`.
- `GraphView.tsx`.
- `EvidenceDrawer.tsx`.
- `ReportWorkspace.tsx`.
- `styles.css`.
- Analysis-core.
- Report contracts.
- Package manifests.
- Lockfile.
- GitHub Actions workflow.
- Playwright dependency versions.

Do not introduce new dependencies.

---

# 3. Root-cause investigation

**Priority: Critical**

Locate the test:

```typescript
test("diff viewer toggles unified and side-by-side with hunk navigation (WP-8.6)", async ({ page }) => {
  // ...
});
```

The test already performs:

1. Navigation to `/sample/orders-contract`.
2. Opening the Changes tab.
3. Verification of the unified patch.
4. Switching to side-by-side mode.
5. Verification of the side-by-side patch.
6. Hunk-navigation boundary assertions.
7. Selection of `contracts/orders.yaml`.
8. Verification that the removed `customerId` property is visible.

The outdated portion is:

```typescript
await page
  .getByRole("button", { name: /contracts\/orders\.yaml/ })
  .first()
  .click();

await expect(
  page.getByText(/customerId/).first()
).toBeVisible();
```

This assumes that the selected file is initially collapsed.

However, the application initializes the first changed file in the expanded state.

Clicking the header therefore collapses the file.

The correct behavior is to assert the initial expanded state before interacting with the header.

Do not infer that the production component is broken simply because the previous test failed.

---

# 4. Update the Playwright test

**Priority: Critical**

Modify the existing test in:

`apps/web/e2e/ui.spec.ts`

## 4.1 Preserve the test setup

Keep:

```typescript
await page.goto("/sample/orders-contract");

await page.getByRole("button", { name: "Changes" }).click();
```

Preserve the existing assertions:

```typescript
await expect(
  page.getByRole("region", {
    name: /Unified patch for contracts\/orders\.yaml/
  })
).toBeVisible();
```

Then switch to side-by-side:

```typescript
await page.getByRole("button", {
  name: "Side by side"
}).click();
```

Preserve:

```typescript
await expect(
  page.getByRole("region", {
    name: /Side-by-side patch for contracts\/orders\.yaml/
  })
).toBeVisible();

await expect(
  page.getByText(/Active hunk/)
).toBeVisible();

await expect(
  page.getByLabel("Previous hunk")
).toBeDisabled();

await expect(
  page.getByLabel("Next hunk")
).toBeDisabled();
```

The existing hunk-navigation behavior must remain covered.

## 4.2 Create stable locators

Replace the previous immediate click with:

```typescript
const contractFile = page
  .getByRole("button", {
    name: /contracts\/orders\.yaml/
  })
  .first();

const removedProperty = page
  .getByText(/customerId/)
  .first();
```

Keep these locators within the test so they can be reused for all disclosure-state assertions.

Avoid duplicating complex selectors.

Do not use arbitrary CSS selectors when the accessible role and label are available.

## 4.3 Verify the default expanded state

Before interacting with the disclosure, assert:

```typescript
await expect(contractFile)
  .toHaveAttribute("aria-expanded", "true");

await expect(removedProperty).toBeVisible();
```

This verifies two things:

1. The first changed-file disclosure starts expanded.
2. Its corresponding patch content is actually rendered.

The test must not assume that the file needs to be clicked before it can be inspected.

## 4.4 Verify collapse behavior

Click the already-expanded header:

```typescript
await contractFile.click();
```

Then assert:

```typescript
await expect(contractFile)
  .toHaveAttribute("aria-expanded", "false");

await expect(removedProperty).toBeHidden();
```

This establishes that:

- The disclosure changes state.
- `aria-expanded` reflects the new state.
- The associated patch content is hidden.

Do not settle for checking only the visual disappearance of the content.

The accessibility state must also be correct.

## 4.5 Verify reopening behavior

Click the header again:

```typescript
await contractFile.click();
```

Then assert:

```typescript
await expect(contractFile)
  .toHaveAttribute("aria-expanded", "true");

await expect(removedProperty).toBeVisible();
```

This ensures that the disclosure is reversible and that the associated patch content is rendered again.

The expected state sequence is:

```text
Initial
  |
  v
aria-expanded = true
customerId visible
  |
  | Click
  v
aria-expanded = false
customerId hidden
  |
  | Click
  v
aria-expanded = true
customerId visible
```

The test must validate all three states.

---

# 5. Preserve existing diff-viewer functionality

The correction is not intended to change the production diff viewer.

Preserve validation of:

- Unified patch rendering.
- Side-by-side patch rendering.
- Active hunk metadata.
- Previous-hunk disabled state at the first hunk.
- Next-hunk disabled state when only one hunk exists.
- Per-file disclosure behavior.
- Patch association with `contracts/orders.yaml`.
- Correct visibility of the removed `customerId` property.

Do not remove the test's WP-8.6 association.

Do not split the scenario into unrelated tests unless an actual isolation issue requires it.

The objective is to improve the current test's accuracy without reducing its functional coverage.

---

# 6. Accessibility requirements

The disclosure is an accessible interactive control.

The E2E test must verify:

- The file header is identifiable through its button role.
- The file's expanded/collapsed state is represented by `aria-expanded`.
- The content visibility follows the disclosure state.
- The same accessible control can be activated repeatedly.

Do not substitute:

- `locator().evaluate()`.
- Direct DOM attribute modification.
- Forced clicks.
- Manual JavaScript state changes.

Use normal Playwright interaction.

The test must exercise the same behavior a real user receives.

---

# 7. Validation strategy

## 7.1 Focused E2E validation

Run the specific test using the existing web package scripts.

The intended scenario is:

```text
Diff viewer toggles unified and side-by-side with hunk navigation (WP-8.6)
```

Use the repository's configured Playwright browser and web-server setup.

Do not mock the disclosure state.

Do not stub the component.

Do not use a simplified test-only component.

The test should run against the actual application.

## 7.2 Complete E2E suite

After the targeted test passes, execute:

```powershell
pnpm test:e2e
```

Verify that existing scenarios continue to pass, including:

- Route loading.
- Sample/report navigation.
- Capabilities disclosure.
- Findings filters.
- Graph/accessibility synchronization.
- JSON and Markdown downloads.
- Evidence inspection.

## 7.3 Workspace validation

Run the applicable checks:

```powershell
pnpm lint
pnpm typecheck
pnpm test
pnpm build
```

Preserve the existing CI pipeline.

Do not remove Playwright's Chromium installation step.

Do not add `continue-on-error`.

Do not skip the modified E2E test.

Do not change runner configuration as part of this test-only correction.

## 7.4 GitHub Actions verification

After the change is reviewed and pushed through the participant's normal Git process, inspect the resulting GitHub Actions run.

The successful CI run should demonstrate that:

- Ubuntu 24.04 runner provisioning succeeds.
- pnpm and Node initialization succeed.
- The workspace installs successfully.
- Lint and typecheck pass.
- Unit tests pass.
- Chromium dependencies install.
- All Playwright E2E tests pass.
- Production build succeeds.
- Action distribution checks pass.

A successful local test is not equivalent to a successful hosted workflow.

Record the actual hosted run separately.

---

# 8. Scope boundaries

Do not modify production UI code.

Do not rewrite the accordion implementation.

Do not change default expanded state.

Do not change the behavior of other file disclosures.

Do not introduce new CSS.

Do not modify application routing.

Do not modify report contents.

Do not modify CI YAML.

Do not change Playwright or browser versions.

Do not introduce new tests outside the existing UI E2E file unless required by a separately identified defect.

Keep the entire change in:

`apps/web/e2e/ui.spec.ts`

---

# 9. Final response requirements

Provide an engineering report containing:

## A. Root cause

Explain why the old test clicked a disclosure that was already expanded.

## B. Test correction

Show:

- Stable `contractFile` locator.
- Stable `removedProperty` locator.
- Initial expanded-state assertion.
- Collapse assertion.
- Reopening assertion.

## C. Preserved coverage

Confirm that the unified/split diff and hunk-navigation assertions remain intact.

## D. Validation

Report:

- Node version.
- pnpm version.
- Focused E2E result.
- Full E2E result.
- Unit tests.
- Lint.
- Typecheck.
- Build.
- Hosted workflow result.

## E. Scope confirmation

Confirm that the production diff viewer was not modified.

## F. Git state

Provide:

```powershell
git status --short --branch
git rev-parse HEAD
git diff --stat
```

Confirm no changes were staged, committed, pushed, deployed or published by the implementation session.

---

# Execution instruction

Inspect the current diff-viewer implementation and the failing Playwright assertion.

Confirm that the first changed-file disclosure starts expanded.

Replace the previous blind click-and-visibility assertion with explicit checks for:

1. Initial expanded state.
2. Collapse and hidden content.
3. Reopening and visible content.

Retain all existing unified, side-by-side and hunk-navigation assertions.

Run the focused E2E scenario and the full validation pipeline.

Do not modify production components to accommodate an outdated test assumption.

**The final objective is to make ChangeTrace's Playwright suite verify the actual accessible disclosure lifecycle of the inline diff viewer, restoring reliable GitHub CI without weakening application behavior or test coverage.**

## Archive notes

None.

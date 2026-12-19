# Prompt 19 — Fix browser autocomplete behavior

## Record metadata

- **Date:** 2026-12-14
- **Commit:** #18
- **Implementation environment:** Existing local ChangeTrace workspace
- **Project:** ChangeTrace
- **Repository:** [https://github.com/Debarshi-Gupta/change-trace](https://github.com/Debarshi-Gupta/change-trace)

## User prompt text

# 1. Mission

Fix the browser autocomplete behavior of the public GitHub PR analysis form.

The ChangeTrace landing page contains two user inputs:

1. Repository or pull-request URL.
2. Pull-request number.

These inputs are controlled by React state and are used to initiate live public repository analysis.

Currently:

- The repository URL field explicitly enables browser URL autocomplete.
- The pull-request number field does not explicitly specify an autocomplete policy.

This can allow browser-managed suggestions or previously entered values to interfere with the intended input experience.

The application should provide a predictable, explicit autocomplete policy for both fields.

**The objective is to disable browser autocomplete on both inputs and add regression assertions that verify this behavior.**

This is a narrowly scoped frontend fix.

Do not change the analysis workflow, input validation, repository URL normalization, PR metadata retrieval or form submission behavior.

# 2. Workspace constraints

Continue in the existing repository.

Expected starting HEAD:

`e14f7559185b828bc58acaf4b3eca6db0b061943`

Inspect:

```powershell
git status --short --branch
git rev-parse HEAD
git diff --stat
```

Primary files:

```text
apps/web/src/ui/App.tsx
apps/web/src/ui/App.test.tsx
```

Preserve existing user modifications.

Do not change:

- Analysis-core.
- GitHub client.
- Browser runtime.
- Node runtime.
- CLI.
- GitHub Action.
- Report contracts.
- Deployment configuration.
- Package manifests.
- Lockfile.

Use the existing React and Vitest implementations.

Do not introduce additional dependencies.

# 3. Workstream A — Disable autocomplete on the repository URL input

**Priority: High**

File:

`apps/web/src/ui/App.tsx`

Locate the landing-page repository URL input.

Existing implementation:

```tsx
<label htmlFor="repo-url">
  Repository or pull request URL
</label>

<div className="input-wrap">
  <Github size={16} />
  <input
    id="repo-url"
    value={repo}
    onChange={(event) => setRepo(event.target.value)}
    placeholder="https://github.com/owner/repository"
    autoComplete="url"
  />
</div>
```

Replace:

```tsx
autoComplete="url"
```

with:

```tsx
autoComplete="off"
```

Expected implementation:

```tsx
<input
  id="repo-url"
  value={repo}
  onChange={(event) => setRepo(event.target.value)}
  placeholder="https://github.com/owner/repository"
  autoComplete="off"
/>
```

Preserve:

- Input ID.
- Label association.
- Controlled value.
- `onChange` behavior.
- Existing placeholder.
- GitHub icon.
- Layout and styling.

Do not alter the repository parsing or validation logic.

The field should no longer explicitly request browser URL autocomplete.

# 4. Workstream B — Explicitly disable autocomplete on the PR number input

**Priority: High**

In the same file, locate:

```tsx
<label htmlFor="pr-number">
  Pull request number
</label>

<div className="input-wrap">
  <GitPullRequest size={16} />
  <input
    id="pr-number"
    value={pr}
    onChange={(event) => setPr(event.target.value)}
    onKeyDown={(event) => {
      if (event.key === "Enter") void analyze();
    }}
    placeholder="e.g. 142"
    inputMode="numeric"
  />
</div>
```

Add:

```tsx
autoComplete="off"
```

Expected implementation:

```tsx
<input
  id="pr-number"
  value={pr}
  onChange={(event) => setPr(event.target.value)}
  onKeyDown={(event) => {
    if (event.key === "Enter") void analyze();
  }}
  placeholder="e.g. 142"
  inputMode="numeric"
  autoComplete="off"
/>
```

Preserve:

- Controlled PR state.
- Numeric input mode.
- Keyboard Enter behavior.
- Existing placeholder.
- Existing form submission flow.
- Label association.

Do not convert the input to an uncontrolled field.

Do not add a new input-validation mechanism.

# 5. Workstream C — Strengthen frontend regression coverage

**Priority: High**

File:

`apps/web/src/ui/App.test.tsx`

Locate:

```typescript
describe("ChangeTrace sample experience", () => {
  it("renders the public PR form and offline sample choice", () => {
    // ...
  });
});
```

The existing test checks that the repository URL input exists:

```typescript
expect(
  screen.getByLabelText("Repository or pull request URL")
).toBeTruthy();
```

Replace this weak existence assertion with an explicit attribute assertion.

## 5.1 Repository URL assertion

Use:

```typescript
expect(
  screen
    .getByLabelText("Repository or pull request URL")
    .getAttribute("autocomplete")
).toBe("off");
```

This ensures the rendered input has the intended browser autocomplete configuration.

## 5.2 PR number assertion

Add:

```typescript
expect(
  screen
    .getByLabelText("Pull request number")
    .getAttribute("autocomplete")
).toBe("off");
```

Both inputs must be covered in the same existing landing-page test.

Do not simply assert that the input element exists.

The important regression requirement is the actual rendered attribute value.

## 5.3 Preserve existing sample assertions

Retain:

```typescript
expect(
  screen.getByRole("button", {
    name: /e x p l o r e s a m p l e/i
  })
).toBeTruthy();
```

Also retain:

```typescript
expect(
  screen.getByText(/S o u r c e i s i n s p e c t e d l o c a l l y/i)
).toBeTruthy();
```

The test must continue validating:

- Public PR input availability.
- Offline sample navigation.
- Local source-inspection messaging.
- Repository-code non-execution messaging.

Do not sacrifice existing coverage to accommodate the new assertions.

# 6. Workstream D — Preserve input and analysis behavior

The change must remain limited to HTML autocomplete configuration.

Verify that the following behaviors are unchanged:

**Repository input**

- Accepts repository URLs.
- Maintains the controlled React value.
- Updates state on typing.

**PR number input**

- Maintains the controlled React value.
- Updates state on typing.
- Retains numeric input mode.
- Initiates analysis when Enter is pressed.

**Analysis action**

- Existing Analyze button continues working.
- Busy-state disabling remains unchanged.
- Existing validation messages remain unchanged.
- Missing archive-proxy errors remain unchanged.
- Cancellation remains unchanged.

**Sample navigation**

- Offline sample selection continues working independently of live input configuration.

Do not use browser autocomplete settings as a substitute for proper input validation or URL normalization.

# 7. Workstream E — Environment and test isolation

Preserve the existing Vitest environment handling.

The test suite previously introduced:

```typescript
vi.stubEnv("VITE_ARCHIVE_PROXY_URL", "");
```

for the unconfigured-proxy scenario and:

```typescript
vi.unstubAllEnvs();
```

during cleanup.

Do not remove or weaken those safeguards.

The autocomplete assertions must not interfere with the environment configuration tests.

Keep the existing React Testing Library cleanup behavior.

# 8. Validation requirements

Use the repository's pinned Node and pnpm versions.

Run the focused web test suite:

```powershell
pnpm --filter @changetrace/web test
```

Then run:

```powershell
pnpm lint
pnpm typecheck
```

Run the production build when appropriate:

```powershell
pnpm build
```

Verify:

1. Repository input has `autocomplete="off"`.
2. PR input has `autocomplete="off"`.
3. Both assertions pass.
4. Existing offline sample assertions pass.
5. Existing archive-proxy behavior remains unaffected.
6. No new TypeScript or lint errors appear.

Do not suppress test failures.

Do not skip the modified test.

Do not change Playwright or Vitest dependencies.

A passing unit test proves the rendered attribute, not necessarily that every browser ignores or honors autocomplete identically.

# 9. Generated-artifact and repository hygiene

Do not include local Wrangler temporary output as part of this UI change.

Inspect the repository for:

```text
apps/archive-worker/.wrangler/tmp/
```

Wrangler may generate middleware-loader files containing:

- Temporary bundle identifiers.
- Absolute local workspace paths.
- Local pnpm-store paths.
- Version-specific dependency locations.

These are generated build artifacts, not application source code.

Do not:

- Manually create middleware-loader files.
- Copy Wrangler temporary output into the source tree.
- Add random bundle directories.
- Commit absolute local dependency paths.
- Treat generated middleware wrappers as Worker functionality.

If a local Wrangler invocation creates temporary files, ensure they remain excluded from the intended source changes.

Check the actual Git diff before completing the task.

# 10. Scope boundaries

Keep the intended functional change limited to:

```text
apps/web/src/ui/App.tsx
apps/web/src/ui/App.test.tsx
```

Do not modify:

- CSS.
- Branding.
- Global navigation.
- Footer.
- Archive Worker.
- Worker configuration.
- Analysis engine.
- GitHub client.
- Report contracts.
- CLI.
- GitHub Action.
- CI workflow.

Do not introduce new browser settings beyond the two intended autocomplete attributes.

Do not add a backend or browser-storage behavior.

Do not introduce any tracking or analytics.

# 11. Final response requirements

Provide an implementation summary.

## A. UI changes

Explain:

- Repository URL autocomplete disabled.
- Pull-request number autocomplete disabled.

## B. Test changes

Show the two explicit attribute assertions.

Confirm that existing sample assertions remain.

## C. Validation

Report:

- Node version.
- pnpm version.
- Web test result.
- Lint.
- Typecheck.
- Build, if run.

Clearly identify checks that were not executed.

## D. Scope

Confirm whether the application behavior outside the two input attributes remained unchanged.

## E. Repository hygiene

Confirm that no temporary Wrangler bundle artifacts or absolute-path files were included in the intended UI change.

## F. Git state

Provide:

```powershell
git status --short --branch
git rev-parse HEAD
git diff --stat
```

Confirm that no staging, commit, push, deployment or publication was performed.

# Execution instruction

Inspect the existing landing-page form and its current test.

Set `autoComplete="off"` on both the repository URL and pull-request number inputs.

Strengthen the existing frontend test to assert both exact attribute values.

Preserve all other form behavior and existing sample/proxy assertions.

Run the focused test and applicable validation.

Review the final Git diff for accidental generated Wrangler files.

Do not turn this into a broader UI redesign.

**The final objective is to make the public PR form's autocomplete behavior explicit and consistently disabled, with regression tests that verify both fields and without affecting any existing ChangeTrace functionality.**

## Archive notes

None.

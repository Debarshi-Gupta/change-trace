# Prompt 16 — Resolve test-reliability issues

## Record metadata

- **Date:** 2026-12-14
- **Commit:** #15
- **Implementation environment:** Existing local ChangeTrace workspace
- **Project:** ChangeTrace
- **Repository:** [https://github.com/Debarshi-Gupta/change-trace](https://github.com/Debarshi-Gupta/change-trace)

## User prompt text

# 1. Mission

Investigate and resolve test-reliability issues affecting ChangeTrace's GitHub CI pipeline.

The recent implementation has introduced several improvements to the frontend and local Git runtime.

The application now supports:

- Offline precomputed sample reports.
- Public GitHub PR analysis.
- Explicit archive-proxy configuration.
- Immutable local Git snapshot analysis.
- Configuration overrides.
- Additional ignore patterns.
- Optional parsed-facts caching.
- Cache-corruption recovery.

However, some tests rely on assumptions about the execution environment that are not explicitly controlled.

Two areas require correction:

1. The frontend test for an unconfigured archive proxy must not depend on whichever environment variables happen to be present in the machine or CI runner.
2. Local Git integration tests must use sufficiently generous, explicitly bounded snapshot-selection limits when analyzing the actual checked-out repository.

**The objective is to make these tests deterministic, reliable and representative of their intended scenarios without changing production application behavior or weakening repository-security boundaries.**

This is a test-only correction.

Do not rewrite production application code.

Do not change repository-analysis limits.

Do not modify the GitHub Actions workflow unless investigation reveals an independent workflow defect.

---

# 2. Workspace and toolchain constraints

Continue in the existing repository.

Expected parent HEAD:

`9e50ea6c696731537edae13b28579ee9f91ec034`

Inspect:

```powershell
git status --short --branch
git rev-parse HEAD
git diff --stat
```

Preserve existing user modifications.

Use the repository-pinned environment:

- Node.js 24.x.
- pnpm 10.34.9.

Do not modify:

- `package.json`.
- `pnpm-lock.yaml`.
- Production file-selection limits.
- Analysis-engine limits.
- Archive limits.
- GitHub Actions permissions.
- Existing test assertions unrelated to the identified issues.

Keep this task limited to:

```text
apps/web/src/ui/App.test.tsx
packages/runtime-node/src/local-git.test.ts
```

---

# 3. Workstream A — Make the archive-proxy UI test environment-independent

**Priority: High**

File:

`apps/web/src/ui/App.test.tsx`

## 3.1 Inspect the existing test

Locate:

```typescript
it(
  "maps an unconfigured archive proxy to actionable copy without substituting the sample",
  async () => {
    // ...
  }
);
```

The intended scenario is:

1. Render the application.
2. Enter a valid public GitHub repository URL.
3. Enter a pull-request number.
4. Attempt live analysis.
5. Verify that the application recognizes the missing archive-proxy configuration.
6. Verify that the error is actionable.
7. Verify that the offline sample is not substituted for live analysis.

The problem is that the scenario assumes the archive-proxy environment variable is empty.

That assumption must be established explicitly by the test.

## 3.2 Import Vitest environment-stubbing support

Update the Vitest imports.

Existing:

```typescript
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it
} from "vitest";
```

Required:

```typescript
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi
} from "vitest";
```

Do not introduce another environment-mocking library.

Use Vitest's native `vi.stubEnv()` and `vi.unstubAllEnvs()`.

## 3.3 Explicitly clear the archive-proxy variable

At the beginning of the unconfigured-proxy test, before rendering the application, add:

```typescript
vi.stubEnv("VITE_ARCHIVE_PROXY_URL", "");
```

This ensures that:

- A developer's local `.env` cannot accidentally configure the test.
- CI environment variables cannot silently change the test scenario.
- The test explicitly exercises the unconfigured-proxy path.
- The outcome is deterministic across machines.

Do not modify the application's environment configuration.

Do not change the default production archive-proxy value.

Only the test environment should be changed.

## 3.4 Restore environment variables after each test

The test suite already performs Testing Library cleanup.

Update the lifecycle hook from:

```typescript
afterEach(cleanup);
```

to:

```typescript
afterEach(() => {
  cleanup();
  vi.unstubAllEnvs();
});
```

This is important because environment stubs must not leak into later tests.

Maintain the existing `beforeEach()` history reset.

Ensure that:

- React components are cleaned up.
- Environment variables are restored.
- One test's proxy configuration cannot influence another test.

Do not replace the existing cleanup behavior.

## 3.5 Preserve all original test assertions

The unconfigured-proxy test must continue verifying:

- An actionable alert appears.
- The message contains `"no archive Worker configured"`.
- The message explains that the sample will not be used as a substitute.
- The capabilities link points to `/capabilities`.
- No `"LIVE ANALYSIS"` result is shown.

Do not remove assertions to make the test pass.

Do not replace the missing-proxy error with a sample report.

Do not mock successful live analysis.

The actual objective is to verify correct failure behavior when the Worker URL is unavailable.

---

# 4. Workstream B — Establish appropriate bounds for local Git integration tests

**Priority: High**

File:

`packages/runtime-node/src/local-git.test.ts`

The existing tests call:

```typescript
analyzeLocalGitComparison(process.cwd(), "HEAD", "HEAD", ...)
```

This means the tests analyze the actual committed Git checkout.

They are not operating against a tiny synthetic repository fixture.

A 100-file cap is unnecessarily restrictive for validating the behavior of the complete checked-out repository.

The test limits must be increased and centralized while preserving explicit resource bounds.

## 4.1 Introduce shared test constants

Near the existing test helpers, add:

```typescript
const CHECKOUT_TEST_MAX_FILES = 10_000;

const CHECKOUT_TEST_MAX_BYTES = 32 * 1024 * 1024;
```

These constants represent the maximum limits for tests that analyze the actual repository checkout.

Use them consistently.

Do not repeat numeric literals throughout the test file.

Do not alter production defaults or the LLD's browser limits.

## 4.2 Apply the constants to immutable local Git analysis

Locate:

```typescript
it(
  "analyzes immutable local commits through the shared report contract",
  async () => {
    // ...
  }
);
```

Replace:

```typescript
{
  maxFiles: 100,
  maxBytes: 32 * 1024 * 1024
}
```

with:

```typescript
{
  maxFiles: CHECKOUT_TEST_MAX_FILES,
  maxBytes: CHECKOUT_TEST_MAX_BYTES
}
```

Preserve assertions verifying:

- Repository host is `local`.
- Visibility is `local`.
- Base SHA is a valid 40-character hexadecimal SHA.
- Head SHA equals base SHA when both revisions are HEAD.
- Changes are empty when analyzing the same revision.
- The report explicitly states that uncommitted working-tree changes are excluded.

This test must continue to verify immutable Git-object behavior.

Do not switch it to working-tree file analysis.

## 4.3 Apply the constants to explicit configuration override testing

Locate:

```typescript
it(
  "applies an explicit config override and discloses its provenance",
  async () => {
    // ...
  }
);
```

Replace the repeated limits with:

```typescript
maxFiles: CHECKOUT_TEST_MAX_FILES,
maxBytes: CHECKOUT_TEST_MAX_BYTES,
```

Preserve the explicit configuration:

```yaml
version: 1
services:
  packages:
    roots: [packages]
```

The test must continue to assert that:

```typescript
expect(
  result.report.graph.nodes.map((node) => node.id)
).toContain("SERVICE:packages");
```

It must also preserve the provenance warning explaining that:

- Configuration was supplied through `--config`.
- The analyzed snapshot's `.changetrace.yml` was not authoritative.
- Service/module boundaries used the explicit override.

The test must not pass simply because a precomputed sample graph contains a service node.

It must exercise actual local Git analysis.

## 4.4 Apply the constants to ignore-pattern testing

Locate:

```typescript
it(
  "honors additional ignore patterns and records why files were excluded",
  async () => {
    // ...
  }
);
```

Use:

```typescript
{
  maxFiles: CHECKOUT_TEST_MAX_FILES,
  maxBytes: CHECKOUT_TEST_MAX_BYTES,
  ignorePatterns: [
    "**/*.ts",
    "**/*.tsx"
  ]
}
```

Preserve the existing assertions:

1. Some files are skipped with reason `ignored_by_cli_pattern`.
2. Completeness limitations disclose that reason.
3. No changes are reported when comparing the same immutable revision.

The larger selection budget should ensure that supported TypeScript files are actually encountered by the test before the additional ignore pattern is validated.

Do not remove the ignore-pattern behavior or weaken its assertions.

## 4.5 Apply the constants to parsed-facts cache testing

Locate:

```typescript
it(
  "reuses an opt-in parse cache and recovers from a corrupt entry",
  async () => {
    // ...
  }
);
```

Use:

```typescript
{
  maxFiles: CHECKOUT_TEST_MAX_FILES,
  maxBytes: CHECKOUT_TEST_MAX_BYTES,
  cacheDir
}
```

for both the initial analysis and subsequent analysis.

Preserve the following workflow:

**First analysis**

- Run local Git analysis.
- Supply a temporary cache directory.
- Verify that exactly one parsed-facts cache entry is created.

**Cache inspection**

Read the cached JSON array.

Compare its number of parsed facts against the supported source files selected from the head snapshot.

Preserve the supported extension filter:

```typescript
/\.(?:ts|tsx|js|jsx|mjs|cjs|java)$/i
```

**Corrupt cache simulation**

Overwrite the cached file with:

```text
{not-json
```

**Second analysis**

- Run the same immutable revisions.
- Use the same cache directory.
- Verify that analysis recovers from the corrupt entry.
- Verify that the cached file is replaced with valid JSON.

The second run must not return stale or partially parsed data from the corrupt entry.

Do not make cache corruption a reason to fail the entire analysis when the implementation is expected to recover.

## 4.6 Increase only the cache-test timeout

The complete repository analysis and parse-cache recovery scenario is more expensive than a small isolated fixture.

Set the explicit timeout on the cache test to:

```typescript
}, 30_000);
```

This is a test-specific timeout.

Do not increase every test timeout globally.

Do not disable timeout failures.

Do not use an unlimited timeout.

The 30-second limit must provide a reasonable allowance for the full checked-out repository while still detecting genuine hangs or pathological cache behavior.

---

# 5. Workstream C — Preserve local Git analysis correctness

**Priority: Critical regression protection**

The changes are test-only, but verify that the underlying local-Git contract remains unchanged.

The tests must continue establishing:

## 5.1 Immutable revision behavior

Given:

```text
HEAD → HEAD
```

Expected:

- Base SHA and head SHA match.
- No PR changes are reported.
- Only immutable Git objects are analyzed.
- Uncommitted working-tree modifications are excluded.

## 5.2 Explicit configuration provenance

Given an explicitly supplied configuration:

- The configuration is applied.
- Its source is identified as `--config`.
- The report explains why snapshot configuration was not authoritative.
- Expected service/module nodes are derived from actual configuration processing.

## 5.3 Ignore-pattern behavior

Given:

```text
**/*.ts
**/*.tsx
```

Expected:

- Matching files are skipped.
- The skip reason is retained.
- Completeness limitations identify the exclusion.
- The report does not falsely claim the files were fully analyzed.

## 5.4 Cache integrity

Given a valid initial parse cache:

- Reuse is permitted.

Given malformed cached JSON:

- The entry must be rejected.
- Parsing must recover safely.
- The cache must be rewritten in a valid format.
- Report SHA identities remain correct.

Do not change cache versioning or isolation semantics in this task.

## 5.5 Resource boundaries

The new integration-test constants are:

```text
Maximum files: 10,000
Maximum bytes: 32 MiB
```

These apply only to the tests running against the actual checkout.

They must not be copied into:

- Production defaults.
- Browser archive limits.
- GitHub Action defaults.
- User-facing documented resource limits.

A large test budget is not permission to remove production resource protection.

---

# 6. Testing strategy

## 6.1 Focused UI test

Run:

```powershell
pnpm --filter @changetrace/web test
```

If the package script supports a direct file filter, use it to run:

`apps/web/src/ui/App.test.tsx`

Verify:

- Existing sample-experience tests still pass.
- Invalid live inputs still produce the expected validation message.
- The unconfigured-proxy test executes with an explicitly empty environment variable.
- Environment stubs are restored after the test.

## 6.2 Focused local Git runtime test

Run the existing runtime-node test suite using the repository's supported package script.

Verify:

- Immutable local commits.
- Invalid revisions.
- Cancellation.
- Explicit configuration overrides.
- Ignore patterns.
- Oversized-blob handling.
- Corrupt-cache recovery.

Pay particular attention to the test timeout and cleanup of temporary directories.

## 6.3 Workspace validation

After focused tests pass, run the relevant checks:

```powershell
pnpm lint
pnpm typecheck
pnpm test
```

Do not suppress failures.

Do not skip tests.

Do not change assertions merely to reduce test duration.

Run E2E/build validation when required by the available CI environment.

## 6.4 Test-environment isolation

Confirm that:

```typescript
vi.unstubAllEnvs();
```

restores the original environment after each UI test.

Ensure that the modified test does not affect:

- Other App tests.
- Sample routes.
- Live-analysis configuration.
- Other test files.

The environment stub must exist only for the duration of the relevant test.

---

# 7. Scope boundaries

This task is a test-suite stabilization change.

Do not modify:

- `apps/web/src/ui/App.tsx`.
- Browser runtime implementation.
- Node runtime implementation.
- Analysis-core.
- Report contracts.
- CLI.
- GitHub Action.
- CI YAML.
- Package manifests.
- Lockfile.
- Deployment configuration.
- User-facing resource-limit documentation.

Do not change production behavior to accommodate a test fixture.

Do not add new dependencies.

Do not alter the test framework.

Keep the implementation limited to:

```text
apps/web/src/ui/App.test.tsx
packages/runtime-node/src/local-git.test.ts
```

---

# 8. Final validation and reporting

Provide an evidence-based summary.

## A. Test-environment correction

Explain:

- Why `VITE_ARCHIVE_PROXY_URL` must be explicitly stubbed.
- Why `vi.unstubAllEnvs()` is necessary.
- How this prevents environment leakage across tests.

## B. Local Git test limits

Explain:

- Why a 100-file limit was inappropriate for full-checkout tests.
- Why 10,000 files were selected.
- Why the 32 MiB bound remains.
- Why only the cache test receives a 30-second timeout.

Clearly state that these are test-harness limits, not production defaults.

## C. Test results

Provide:

- Node version.
- pnpm version.
- UI test result.
- Local Git test result.
- Full unit-test result.
- Lint.
- Typecheck.
- E2E/build result where performed.

Distinguish tests actually executed from tests not run.

## D. Scope confirmation

Confirm whether changes were restricted to the two test files.

Explicitly state whether production implementation or CI configuration was modified.

## E. Git state

Provide:

```powershell
git status --short --branch
git rev-parse HEAD
git diff --stat
```

Confirm no staging, committing, pushing, deployment or publication occurred.

---

# Execution instruction

Start by inspecting the existing UI and local-Git tests.

Make the archive-proxy UI scenario fully deterministic through explicit Vitest environment stubbing and cleanup.

Then introduce shared, bounded local-checkout test limits and apply them consistently to the existing local Git integration scenarios.

Extend only the parse-cache recovery test timeout to 30 seconds.

Preserve all existing behavioral assertions.

Run the focused tests before workspace-wide checks.

Do not modify production logic to compensate for the old test limits.

**The final objective is a deterministic and reliable CI test suite in which frontend environment assumptions are explicitly controlled, local Git tests examine a sufficiently complete checkout, and genuine resource and cache-integrity protections remain enforced.**

## Archive notes

None.

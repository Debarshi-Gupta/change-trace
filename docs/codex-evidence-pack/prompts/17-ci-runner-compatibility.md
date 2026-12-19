# Prompt 17 — Resolve remaining CI runner compatibility

## Record metadata

- **Date:** 2026-12-14
- **Commit:** #16
- **Implementation environment:** Existing local ChangeTrace workspace
- **Project:** ChangeTrace
- **Repository:** [https://github.com/Debarshi-Gupta/change-trace](https://github.com/Debarshi-Gupta/change-trace)

## User prompt text

# 1. Mission

Investigate and resolve the remaining GitHub Actions CI failure associated with the operating-system environment used for ChangeTrace's browser E2E tests.

A previous correction already addressed the pnpm initialization problem.

The workflow now:

1. Installs pnpm using `pnpm/action-setup@v4`.
2. Configures Node.js using `actions/setup-node@v4`.
3. Verifies the Node and pnpm versions.
4. Installs dependencies with a frozen lockfile.
5. Runs lint and typecheck.
6. Runs unit tests.
7. Installs Chromium through Playwright.
8. Runs browser E2E tests.
9. Builds the workspace.
10. Verifies the tracked GitHub Action bundle.

However, the workflow still uses the moving runner alias:

```yaml
runs-on: ubuntu-latest
```

The repository uses Playwright 1.53.2, whose browser system-dependency installation is incompatible with Ubuntu 26.04.

The E2E setup invokes:

```bash
pnpm --filter @changetrace/web exec playwright install --with-deps chromium --only-shell
```

This requires a compatible Linux environment for Playwright's system-dependency installation.

**The objective is to pin the CI runner to Ubuntu 24.04, preserving the existing application dependencies, runtime versions and verification stages.**

Do not upgrade Playwright simply to compensate for an operating-system image change.

Do not remove `--with-deps`.

Do not disable browser E2E tests.

Do not weaken the CI pipeline.

---

# 2. Repository and workspace inspection

Continue in the existing ChangeTrace repository.

Expected starting HEAD:

`6df31036cb30a7eb83885b0afc910c5a589b4643`

Inspect:

```powershell
git status --short --branch
git rev-parse HEAD
git diff --stat
```

Read the complete workflow:

`.github/workflows/ci.yml`

Inspect:

- Previous CI initialization correction.
- Current runner selection.
- Playwright dependency version.
- Chromium installation command.
- Existing test and build stages.
- GitHub Actions permissions.
- Existing toolchain version guards.

Preserve all user changes.

Do not modify unrelated application files.

---

# 3. Root-cause analysis — Ubuntu runner incompatibility

**Priority: Critical**

## 3.1 Existing runner configuration

The workflow currently contains:

```yaml
jobs:
  verify:
    runs-on: ubuntu-latest
```

This allows GitHub's `ubuntu-latest` runner alias to select its current default Ubuntu image.

A moving alias is not necessarily compatible with all pinned browser-testing dependencies.

The current ChangeTrace frontend uses:

```text
Playwright 1.53.2
```

The workflow installs browser system dependencies through:

```bash
pnpm --filter @changetrace/web exec playwright install --with-deps chromium --only-shell
```

The observed compatibility issue is that Playwright 1.53.2 cannot install its required system dependencies on Ubuntu 26.04.

Do not confuse this with:

- A missing pnpm executable.
- A broken dependency lockfile.
- A Node.js version mismatch.
- A broken React build.
- A source-code compilation error.
- A failing application E2E assertion.

The correction must target the operating-system runner.

## 3.2 Keep the diagnosis narrow

Do not make speculative changes to:

- Playwright.
- Chromium.
- Node.js.
- pnpm.
- npm.
- Vite.
- React.
- Playwright configuration.
- The E2E test suite.

The known issue is runner compatibility.

Use the smallest change that resolves that incompatibility.

---

# 4. Update the GitHub Actions runner

**Priority: Critical**

File:

`.github/workflows/ci.yml`

## 4.1 Replace the moving runner alias

Replace:

```yaml
runs-on: ubuntu-latest
```

with:

```yaml
# Playwright 1.53.2 cannot install system dependencies on Ubuntu 26.04.
runs-on: ubuntu-24.04
```

The runner declaration must remain inside the existing verification job:

```yaml
jobs:
  verify:
    # Playwright 1.53.2 cannot install system dependencies on Ubuntu 26.04.
    runs-on: ubuntu-24.04
```

Keep the explanation directly above the runner declaration.

Do not place this comment elsewhere where it might become disconnected from the decision.

## 4.2 Do not change the existing workflow trigger

Preserve:

```yaml
on:
  push:
  pull_request:
```

Do not add:

- Workflow dispatch.
- Scheduled workflows.
- Additional deployment triggers.
- Release triggers.

This correction is only about the CI runner.

## 4.3 Preserve least-privilege permissions

Keep:

```yaml
permissions:
  contents: read
```

Do not add write permissions.

Do not grant:

- Pull-request comment permissions.
- Repository-content write permissions.
- Deployment permissions.
- Release permissions.

The CI verification workflow should remain read-only.

---

# 5. Preserve the previously corrected toolchain initialization

**Priority: High**

The previous Commit #16 preparation work already resolved the pnpm setup-order problem.

Do not regress it.

Keep the existing order:

### Step 1 — Checkout

```yaml
- uses: actions/checkout@v4
```

### Step 2 — Workflow lint

Retain the existing actionlint installation and validation.

Version:

```text
1.7.7
```

### Step 3 — Install pnpm

```yaml
- uses: pnpm/action-setup@v4
  with:
    version: 10.34.9
```

### Step 4 — Configure Node.js

```yaml
- uses: actions/setup-node@v4
  with:
    node-version: 24
    cache: pnpm
```

pnpm must already be available before setup-node initializes the pnpm cache.

### Step 5 — Version verification

Preserve:

```yaml
- name: Verify Node and pnpm versions
  run: |
    node --version
    pnpm --version
    node -e 'if (Number(process.versions.node.split(".")[0]) !== 24) process.exit(1)'
    if [ "$(pnpm --version)" != "10.34.9" ]; then echo "Expected pnpm 10.34.9" >&2; exit 1; fi
```

Do not move environment verification after dependency installation.

Do not weaken the version checks.

---

# 6. Preserve the complete existing CI pipeline

**Priority: Critical**

The runner correction must not remove any existing verification stage.

Keep the commands in their existing order:

```yaml
- run: pnpm install --frozen-lockfile

- run: pnpm lint

- run: pnpm typecheck

- run: pnpm test

- run: pnpm --filter @changetrace/web exec playwright install --with-deps chromium --only-shell

- run: pnpm test:e2e

- run: pnpm build

- name: Verify tracked Action bundle
  run: node scripts/check-action-dist.mjs
```

The expected pipeline is:

```text
Ubuntu 24.04 Runner
        |
        v
Checkout
        |
        v
actionlint
        |
        v
Install pnpm 10.34.9
        |
        v
Configure Node.js 24
        |
        v
Verify Toolchain
        |
        v
Frozen Dependency Install
        |
        v
Lint
        |
        v
Typecheck
        |
        v
Unit Tests
        |
        v
Playwright Chromium Installation
        |
        v
Browser E2E Tests
        |
        v
Production Build
        |
        v
GitHub Action Bundle Verification
```

Do not:

- Skip Playwright.
- Remove Chromium dependency installation.
- Replace E2E tests with unit tests.
- Make the build conditional on earlier test failure.
- Add `continue-on-error`.
- Suppress package-manager failures.
- Use `|| true`.
- Introduce a no-test success path.

The workflow must still fail when a required validation stage fails.

---

# 7. Why Ubuntu 24.04 is the appropriate correction

Use a fixed supported runner release to avoid unexpectedly inheriting operating-system incompatibilities through `ubuntu-latest`.

The decision is based on the compatibility requirements of the existing pinned Playwright release.

The desired properties are:

1. Compatible system package ecosystem.
2. Reliable installation of Playwright's required Chromium dependencies.
3. Stable CI behavior.
4. No unnecessary application dependency upgrades.
5. Reproducible CI setup.
6. Minimal changes to the existing workflow.

Do not claim that Ubuntu 24.04 guarantees indefinite compatibility.

Document that the runner pin is a compatibility decision tied to the current Playwright version.

When Playwright is deliberately upgraded in a future change:

- Review Playwright's system requirements.
- Validate Chromium installation on the selected runner.
- Run the browser E2E suite.
- Reconsider the runner pin only after successful compatibility verification.

Do not automatically migrate back to `ubuntu-latest`.

---

# 8. Validation requirements

The validation must establish that the workflow is configured correctly without pretending that local checks prove hosted runner compatibility.

## 8.1 Static workflow verification

Inspect the updated workflow.

Confirm:

```yaml
runs-on: ubuntu-24.04
```

Verify:

- The old `ubuntu-latest` declaration is removed from the verification job.
- The explanatory compatibility comment is present.
- Read-only permissions remain.
- Node 24 remains.
- pnpm 10.34.9 remains.
- pnpm setup precedes setup-node.
- Version checks remain.
- Frozen installation remains.
- All downstream validation stages remain.

## 8.2 Actionlint

Use the repository's existing actionlint v1.7.7 validation.

If actionlint is available locally, execute it.

If unavailable, report that it was not run.

Do not install another workflow validator or modify CI requirements unnecessarily.

## 8.3 YAML validation

Validate:

- YAML syntax.
- `runs-on` placement.
- Job indentation.
- Step ordering.
- Comment placement.

Do not introduce YAML syntax errors.

In particular, ensure that the comment remains under the correct job indentation and that `runs-on` is a scalar value.

## 8.4 Diff validation

Run:

```powershell
git diff --check
```

Review:

```powershell
git diff -- .github/workflows/ci.yml
```

The intended source diff should be minimal.

Do not change unrelated workflow configuration.

## 8.5 Hosted verification

A local YAML check cannot establish that Playwright can install Ubuntu system dependencies on the hosted runner.

The authoritative verification is a new GitHub Actions run using:

```text
ubuntu-24.04
```

The hosted run should demonstrate:

1. Runner provisioning succeeds.
2. actionlint succeeds.
3. pnpm initialization succeeds.
4. Node/pnpm version guards succeed.
5. Frozen installation succeeds.
6. Lint succeeds.
7. Typecheck succeeds.
8. Unit tests succeed.
9. Chromium and system dependency installation succeed.
10. Playwright E2E succeeds.
11. Production build succeeds.
12. Action distribution verification succeeds.

Do not claim the workflow passed until a real hosted run completes successfully.

A CI run that fails at a later stage must be reported as a partial result, not a complete success.

---

# 9. Scope restrictions

This is a workflow runner compatibility correction.

Do not modify:

- Application source code.
- UI components.
- Analysis engine.
- Parser adapters.
- Report schemas.
- CLI.
- GitHub Action source.
- Playwright version.
- Chromium version.
- Node version.
- pnpm version.
- Lockfile.
- Unit tests.
- E2E tests.
- Deployment configuration.

Do not introduce a new runner matrix.

Do not add Windows or macOS runners.

Do not add additional CI jobs.

Do not change package scripts.

Do not modify the deployment workflow.

Keep the task restricted to:

`.github/workflows/ci.yml`

---

# 10. Final response requirements

Provide an engineering summary with the following sections.

## A. Root cause

Explain the incompatibility between:

- Ubuntu 26.04.
- Playwright 1.53.2.
- The `playwright install --with-deps chromium --only-shell` command.

Distinguish it from the previous pnpm initialization defect.

## B. Code change

Show the exact runner change:

```diff
- runs-on: ubuntu-latest
+ # Playwright 1.53.2 cannot install system dependencies on Ubuntu 26.04.
+ runs-on: ubuntu-24.04
```

## C. Preserved CI behavior

Confirm that:

- Node 24 remains.
- pnpm 10.34.9 remains.
- Toolchain guards remain.
- actionlint remains.
- Dependency installation remains.
- Lint remains.
- Typecheck remains.
- Unit tests remain.
- Chromium installation remains.
- E2E remains.
- Build remains.
- Action bundle verification remains.

## D. Validation

Report:

- YAML validation.
- actionlint result.
- `git diff --check`.
- Hosted GitHub Actions result.
- Any unverified stages.

Clearly separate local static validation from hosted execution.

## E. Git state

Provide:

```powershell
git status --short --branch
git rev-parse HEAD
git diff --stat
```

Confirm that no files were staged, committed, pushed, tagged, published or deployed.

---

# Execution instruction

Inspect the current GitHub Actions workflow and the Playwright browser-installation command.

Confirm that the workflow currently uses a moving Ubuntu runner alias and that the project pins Playwright 1.53.2.

Replace only the runner declaration with `ubuntu-24.04`.

Add a short explanatory comment identifying the Playwright/Ubuntu 26.04 compatibility issue.

Preserve the corrected pnpm initialization order, Node 24 version guard, read-only permissions and complete downstream CI pipeline.

Perform the available static workflow checks and report the actual validation status.

Do not claim a successful hosted run without a new GitHub Actions execution.

**The final objective is to eliminate the known Playwright operating-system compatibility problem with the smallest maintainable workflow change, while retaining every existing ChangeTrace CI verification requirement and its pinned development toolchain.**

## Archive notes

None.

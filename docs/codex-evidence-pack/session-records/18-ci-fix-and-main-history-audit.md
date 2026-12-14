# Session Record 18 — GitHub CI pnpm setup and complete main-history evidence (14 December 2026)

## Session metadata and scope

- **Agent/model attribution:** Codex; GPT 6 Luna / High, participant-specified for evidence-pack reporting and not independently verified by model telemetry.
- **Objective:** Correct the observed GitHub Actions setup failure and expand the evidence pack to describe all committed changes from repository initialization through current `main` HEAD.
- **Authoritative code reference at start:** branch `main`, HEAD `87d2c880146ef9cb30e185b0c93b3697bbee3993` (`Commit #11: Fixed UI Bugs`), also displayed as the local `origin/main` tracking ref.
- **Initial working tree:** one untracked `.pnpm-store/` cache. It was not read into the evidence pack, changed, or added to its manifest.
- **Git/release boundary:** changes remain local and unstaged. No commit, push, PR, deployment, release, tag, or publication was performed.

## Inputs and observed evidence

1. The user supplied the hosted job URL [run 49272482164 / job 151594040740](https://github.com/Debarshi-Gupta/change-trace/actions/runs/49272482164/job/151594040740).
2. The job annotation stated: `Unable to locate executable file: pnpm. Please verify either the file path exists or the file can be found within a directory specified by the PATH environment variable. Also check the file mode to verify it is executable.`
3. The workflow ordered `actions/setup-node@v4` with `cache: pnpm` before `corepack enable`. The setup-node action failed before Corepack, installation, lint, typecheck, tests, E2E, build, or tracked Action-bundle verification ran.
4. The job also displayed a warning that `actions/checkout@v4` and `actions/setup-node@v4` target the Node 20 action runtime and were being forced to Node 24. This was a warning, not the reported failure. Their versions were left unchanged in this scoped fix.
5. `git log` was inspected from the root commit through `87d2c88`. All 12 commits and patch-level summaries are indexed in [`09-commit-history-and-task-reconstruction.md`](../09-commit-history-and-task-reconstruction.md).

## Implementation and observable decisions

### CI workflow

- Added `pnpm/action-setup@v4` with the exact repository package-manager version `10.34.9` before `actions/setup-node@v4`, so the pnpm CLI exists when setup-node configures its pnpm cache.
- Retained Node 24 and `cache: pnpm`.
- Removed the later `corepack enable` step because pnpm is installed directly by the setup action.
- Added a visible Node/pnpm version step that prints both versions and fails if Node's major is not 24 or pnpm is not exactly 10.34.9.
- Kept the existing permission block, actionlint download/check, frozen-lockfile install, lint, typecheck, unit tests, Playwright installation, E2E, build, and tracked Action-bundle verification steps unchanged.
- Did not address the Node 20 deprecation warning in this change; it is recorded as a follow-up maintenance item rather than combined with the root-cause fix.

### Evidence provenance

- Preserved the three user messages associated with this task verbatim in prompt records 13–15, and recorded the participant-specified GPT 6 Luna attribution with its telemetry qualification.
- Reviewed Git patches and associated related prompts only where supported by the existing prompt text and session records.
- Added retrospective task briefs for commits with missing commit-level prompt linkage. Each is explicitly labeled reconstructed, derived from commit evidence, and not a verbatim prompt or hidden reasoning transcript.
- Kept Git facts (hash, date, subject, changed paths) distinct from interpretation (purpose, rationale, estimated effort).

## Files changed in this session

- `.github/workflows/ci.yml`
- `docs/codex-evidence-pack/09-commit-history-and-task-reconstruction.md`
- `docs/codex-evidence-pack/prompts/13-ci-fix-and-evidence-history.md`
- `docs/codex-evidence-pack/prompts/14-full-main-history-scope.md`
- `docs/codex-evidence-pack/prompts/15-execute-ci-and-history-plan.md`
- Prompt register, evidence-pack README, project context, session timeline, decision log, validation ledger, requirement/progress status, integrity/provenance, limitations, evidence JSON, and manifest.

## Validation and current status

- **Workflow static review:** confirmed pnpm setup precedes setup-node's pnpm cache and the version check precedes installation. `git diff --check` was run and passed.
- **actionlint:** not installed in the current environment (`Get-Command actionlint` returned no executable); no download was attempted.
- **Package scripts/tests/builds:** not run, as directed by the user and repository instructions.
- **Hosted CI:** the supplied URL is the pre-fix failure. No post-fix hosted workflow has run; status is **awaiting GitHub execution**.
- **Final repository state:** current branch remains `main` at `87d2c880146ef9cb30e185b0c93b3697bbee3993`; edits are local and unstaged; `.pnpm-store/` remains untracked and excluded from the manifest.

## Remaining follow-up

1. Push the reviewed workflow/evidence changes through the participant's normal Git process to trigger hosted CI; then record the new run URL and result.
2. Review the Node 20 action-runtime deprecation warning separately and update/pin action revisions in a dedicated maintenance change after confirming compatible versions.


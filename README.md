<div align="center">

# ChangeTrace™

### See what your pull request might affect.

Trace changes through code, contracts, and candidate tests with evidence you can inspect.

[![Live app](https://img.shields.io/badge/Live%20app-Open%20ChangeTrace-798bf2)](https://changetrace-3ws.pages.dev/)
[![CI](https://github.com/Debarshi-Gupta/change-trace/actions/workflows/ci.yml/badge.svg)](https://github.com/Debarshi-Gupta/change-trace/actions/workflows/ci.yml)
[![Languages](https://img.shields.io/badge/Analysis-Java%20%7C%20TypeScript%20%7C%20JavaScript-43c8ad)](https://changetrace-3ws.pages.dev/capabilities)
[![License](https://img.shields.io/badge/License-Custom%20noncommercial-f2b35e)](license.md)

[Live demonstration](#changetrace-live-run-demonstration) · [Features offered](#features-offered) · [How it works](#how-it-works) · [Get started locally](#get-started-locally)

</div>

## ChangeTrace Live Run Demonstration

See a public pull request move from its GitHub URL to an evidence-backed review workspace.

[![Watch the ChangeTrace live demonstration](docs/media/changetrace/demo-poster.jpg)](https://github.com/user-attachments/assets/9c8c32a1-f470-457e-927f-ffd4590df57a)

**[Watch or download the full demonstration · MP4 · 3:26](https://github.com/user-attachments/assets/9c8c32a1-f470-457e-927f-ffd4590df57a)**

<details>
<summary>Inline player for compatible Markdown viewers</summary>

<video controls preload="none" width="100%" src="https://github.com/user-attachments/assets/9c8c32a1-f470-457e-927f-ffd4590df57a"></video>

[Open the MP4 directly](docs/media/changetrace/live-demonstration.mp4)

</details>

### Run your own analysis

1. Open [ChangeTrace](https://changetrace-3ws.pages.dev/).
2. Enter the GitHub repository URL, such as [spring-petclinic/spring-petclinic-rest](https://github.com/spring-petclinic/spring-petclinic-rest), and pull request number **356**.
3. Click **Analyze public PR**. ChangeTrace resolves the PR’s base and head commits and analyzes the supported evidence in your browser.
4. Click **Overview** to see the review summary, impact counts, review heuristic, and analysis coverage.
5. Click **Findings** to filter review findings and inspect their severity, confidence, and supporting evidence.
6. Click **Impact graph** to explore supported dependency paths from changed code to potentially affected components.
7. Click **Changes** to inspect changed files and available patches in unified or side-by-side view.
8. Click **Contracts** to review detected OpenAPI compatibility changes and their evidence.
9. Click **Tests** to see ranked candidate tests, revision-matched coverage evidence when available, and verification gaps.
10. Click **Evidence** to inspect the snapshot references and locations supporting report claims.
11. Click **Report** to preview the report and download it as JSON or Markdown.

The example uses a public PR. Results depend on its snapshots and the supported scope. The review score is a deterministic heuristic, and candidate tests remain unexecuted.

## Features Offered

From the first PR input to the final review report, ChangeTrace brings the evidence behind a change into a focused workspace.

- **Live public PR analysis** — Start with a GitHub repository and PR number. ChangeTrace resolves the actual base and head SHAs, including fork heads, and analyzes the corresponding snapshots.
- **Syntax-aware source analysis** — Explore Java, TypeScript, TSX, and JavaScript declarations, imports, and selected references using versioned Tree-sitter grammars.
- **Interactive impact graph** — Follow supported reverse-dependency paths through files, selected symbols, and service boundaries. Search nodes and inspect paths through the graph or keyboard-accessible list.
- **Traceable evidence** — Inspect the detector, rule version, confidence, snapshot SHA, and source location behind supported graph edges and findings.
- **Service and module mapping** — See how manifests, project conventions, and declared mappings connect source files to services and modules.
- **Change explorer** — Browse changed files and symbol summaries, switch between unified and side-by-side patches, and move between hunks when patch text is available.
- **OpenAPI compatibility review** — Compare supported OpenAPI 3.0/3.1 documents for changes such as removed response properties, required request properties, and narrowed request constraints.
- **Consumer mapping** — Connect contract changes to potential consumers using declared mappings, generated clients, endpoint literals, dependencies, and cautious name or path matches.
- **Actionable findings** — Filter by severity, confidence, category, or search terms. Inspect explanations, affected nodes, evidence, suggested actions, and limitations.
- **Ranked candidate tests** — Find tests associated through direct imports or naming and path conventions. Review why each candidate was selected and where verification evidence is missing.
- **Coverage evidence** — Inspect LCOV and JaCoCo reports against the analyzed head revision. Stale or unverified reports remain explicitly identified.
- **Review heuristic** — See a deterministic review score, recommendation, and contributing factors to help prioritize investigation. The score does not predict failure probability or approve a release.
- **Transparent analysis coverage** — See unsupported files, parser errors, unresolved links, and truncation limits. Confidence labels distinguish direct evidence from inferred or unknown relationships.
- **Migration and event classification** — Identify bounded migration classifications and AsyncAPI documents for follow-up. Database semantics and event compatibility remain outside the current analysis scope.
- **Portable reports** — Preview and download versioned JSON and Markdown with commit SHAs, findings, evidence references, and limitations. Reports omit source excerpts.
- **Browser workspace** — Follow analysis progress, cancel a run, and explore responsive report views. An optional browser-local report cache can be enabled, cleared, or disabled.
- **Local-first inspection** — The browser analyzes snapshots in a Web Worker. The CLI and Action analyze in their own environments, and analyzed repository code and tests are never executed.
- **Ready-to-explore samples** — Open clearly labelled precomputed scenarios to tour the workspace. Live analyses always use the requested PR snapshots.
- **CLI and GitHub Action** — Analyze public PRs from the command line or a workflow, compare local Git commits with the CLI, and use configurable finding thresholds in automation.
- **Declarative configuration** — Describe service roots, API specs, consumer mappings, impact depth, and current coverage reports in a validated `.changetrace.yml` file.
- **One shared engine** — The browser, CLI, and GitHub Action use the same TypeScript analysis core and versioned report contracts for consistent results.

### Live screenshots

**Home** · Launch an analysis or explore a sample.

![ChangeTrace home page with public PR analysis form](docs/media/changetrace/home.png)

**Overview** · See the review summary and analysis coverage.

![ChangeTrace live report overview with review summary and coverage](docs/media/changetrace/overview.png)

**Changes** · Inspect a tightened OpenAPI request pattern in the PR patch.

![ChangeTrace Changes tab showing an OpenAPI patch](docs/media/changetrace/changes.png)

**About** · Explore the principles and shared engine behind the workspace.

![ChangeTrace About page describing evidence and the shared engine](docs/media/changetrace/about.png)

## How it works

```mermaid
flowchart LR
  PR[Public pull request] --> META[Resolve PR metadata and SHAs]
  META --> SNAP[Read base and head snapshots]
  SNAP --> ENGINE[Shared TypeScript engine]
  ENGINE --> PARSE[Bounded syntax and contract analysis]
  PARSE --> GRAPH[Evidence-linked impact paths]
  GRAPH --> REPORT[Review workspace and reports]
  CLI[CLI] --> ENGINE
  ACTION[GitHub Action] --> ENGINE
```

The browser runs analysis in a Web Worker. A narrow archive Worker streams public GitHub snapshots to the browser. The CLI and GitHub Action use the same analysis engine in the local environment or runner. Reports carry paths, ranges, hashes, detector information, and confidence without source excerpts.

## Capabilities and boundaries

| Area | Current scope |
| --- | --- |
| Languages | Java, TypeScript, TSX, and JavaScript syntax via versioned Tree-sitter grammars. |
| Relationships | Unique local imports and selected inheritance and call links. Runtime dispatch, dependency injection, reflection, and full compiler resolution remain outside scope. |
| Contracts | Bounded OpenAPI 3.0/3.1 comparison with local references. AsyncAPI documents are classified; event compatibility remains deferred. |
| Migrations | Database migration changes are classified. Dialect semantics and data loss are not established. |
| Evidence | Findings and graph edges retain provenance and confidence. Unsupported or unresolved evidence is disclosed, and UNKNOWN remains distinct from LOW. |
| Execution | Analyzed repository code, builds, scripts, migrations, and tests are never executed. Candidate tests are suggestions for review. |

The browser accepts up to **100 changed files** and bounds archives to **15 MiB compressed**, **20,000 entries**, **1,500 selected files**, and **20 MiB of extracted text**. Limits can stop a run or appear in the report. The CLI and Action support larger bounded inputs, subject to GitHub’s 3,000-file limit for PR file metadata. See the [capability matrix](https://changetrace-3ws.pages.dev/capabilities) and [design specification](docs/changetrace-lld.md) for details.

The [sample workspace](https://changetrace-3ws.pages.dev/sample) contains precomputed synthetic scenarios. Live analysis uses actual base and head snapshots and never substitutes a sample.

## Get started locally

Use Node.js **>=24 <25**, pnpm **10.34.9**, and Git for local repository comparison.

```sh
corepack enable
pnpm install --frozen-lockfile
pnpm --filter @changetrace/web dev
```

Open the Vite URL printed in the terminal. The local sample works without an archive Worker. Live browser analysis requires `VITE_ARCHIVE_PROXY_URL` to point to a compatible archive Worker. See the [deployment guide](docs/deployment-guide.md) for the documented configuration.

### CLI

Build the CLI, then inspect its capabilities or analyze a public PR.

```sh
pnpm --filter @changetrace/cli build
node packages/cli/dist/changetrace.cjs capabilities
node packages/cli/dist/changetrace.cjs analyze --repo https://github.com/spring-petclinic/spring-petclinic-rest --pr 356 --format json,md --out ./changetrace-report
```

To compare commits in a local Git repository, use immutable revisions without checking out or running its code.

```sh
node packages/cli/dist/changetrace.cjs analyze --local . --base origin/main --head HEAD --format json,md --out ./changetrace-local-report
node packages/cli/dist/changetrace.cjs config validate --file docs/changetrace.example.yml
```

The output prefix receives `.json` and `.md` extensions. Choose a new prefix when reports already exist. The [example configuration](docs/changetrace.example.yml) and [schema](docs/changetrace.schema.json) show the declarative settings.

### GitHub Action

The [Action metadata](action/action.yml) documents inputs and outputs. Add this step to a pull-request workflow to use the released [v0.1.0](https://github.com/Debarshi-Gupta/change-trace/releases/tag/v0.1.0) revision.

```yaml
name: ChangeTrace Pull Request Analysis

on:
  pull_request:
    branches:
      - main

permissions:
  contents: read
  pull-requests: read

jobs:
  analyze:
    runs-on: ubuntu-latest
    steps:
      - name: Analyze pull request
        uses: Debarshi-Gupta/change-trace/action@a7f977fc79df6dc1c834c09116cded0e3ed6e293
        with:
          repository: ${{ github.repository }}
          pull-number: ${{ github.event.pull_request.number }}
          format: json,md
          fail-on: never
```

The Action writes report files and a step summary. Set `fail-on` to `high` or `critical` if your workflow should fail at that finding threshold.

## Development and project status

```sh
pnpm lint
pnpm typecheck
pnpm test
pnpm test:e2e
pnpm build
pnpm verify
```

`pnpm verify` runs lint, type checking, unit tests, and the Action distribution freshness check. Browser E2E runs separately.

The [acceptance audit](docs/implementation-audit.md) records **65 of 65** strict cases passing, including developer-reported manual completion of screen-reader validation and three-runtime parity. The [validation ledger](docs/codex-evidence-pack/04-validation-ledger.md) distinguishes earlier automated evidence. The [implementation status](docs/implementation-status.md) explains the scoring and its limits.

## Project resources

- [Low-level design](docs/changetrace-lld.md) and [implementation plan](docs/implementation-plan.md)
- [Architecture decision records](docs/adr/) and [evidence pack](docs/codex-evidence-pack/README.md)
- [Deployment guide](docs/deployment-guide.md) and [performance evidence](docs/performance-benchmark.md)

## License and attribution

ChangeTrace’s original project materials use the custom terms in [license.md](license.md). **Commercial use requires prior explicit written approval from Debarshi Gupta.** Third-party components retain their own licenses.

<div align="center">

**ChangeTrace™ · Independent software · By Debarshi Gupta**

[Open ChangeTrace](https://changetrace-3ws.pages.dev/) · [Explore a sample](https://changetrace-3ws.pages.dev/sample/orders-contract)

</div>

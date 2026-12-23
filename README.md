<div align="center">

# ChangeTrace™

### Follow the evidence from a pull request to the code and contracts it may affect.

[![CI](https://github.com/Debarshi-Gupta/change-trace/actions/workflows/ci.yml/badge.svg)](https://github.com/Debarshi-Gupta/change-trace/actions/workflows/ci.yml)
[![Live demo](https://img.shields.io/badge/demo-live-7b8cf0)](https://changetrace-3ws.pages.dev/)
[![Languages](https://img.shields.io/badge/analysis-Java%20%7C%20TypeScript%20%7C%20JavaScript-43c8ad)](docs/changetrace-lld.md)
[![License](https://img.shields.io/badge/license-custom%20noncommercial-f2b35e)](license.md)

**[Open ChangeTrace](https://changetrace-3ws.pages.dev/) · [Explore the sample report](https://changetrace-3ws.pages.dev/sample/orders-contract) · [Deployment guide](docs/deployment-guide.md) · [Source specification](docs/changetrace-lld.md)**

</div>

> **Try the sample first:** [Open the precomputed contract-change report](https://changetrace-3ws.pages.dev/sample/orders-contract). It is synthetic demonstration data, clearly labelled in the app. It is not a live scan. From the home page, enter a public GitHub repository and pull-request number to start a live analysis.

---

## Navigate

[What it does](#what-it-does) · [How it works](#how-it-works) · [Supported languages](#supported-languages) · [Run locally](#run-locally) · [CLI and Action](#cli-and-github-action) · [Deployment](#deployment) · [Project status](#project-status) · [Contributing](#contributing)

## What it does

ChangeTrace is a deterministic pull-request impact workbench. It compares the actual base and head snapshots, traces supported dependencies, spots a bounded set of API contract changes, and points reviewers to evidence and candidate tests.

| Start with… | Then inspect… | Take away… |
|---|---|---|
| A public GitHub PR, or the clearly labelled sample | Findings, impact paths, changed files, contracts, candidate tests, source evidence and declared limits | A versioned JSON or Markdown review report tied to immutable SHAs |

<details>
<summary><strong>What makes a result trustworthy?</strong></summary>

- Relationships include detector, rule version, confidence and source evidence.
- Reports keep completeness, risk recommendation and insufficient evidence as separate signals.
- Unsupported files, parser errors, unresolved links and bounded-analysis limits are disclosed.
- Candidate tests are suggestions to inspect. ChangeTrace never runs tests or repository code.
- The release-review score is a deterministic heuristic, not a probability of failure or a release approval.

</details>

## How it works

```mermaid
flowchart LR
  PR[Public pull request] --> GH[GitHub metadata and immutable SHAs]
  GH --> ZIP[Constrained archive Worker]
  ZIP --> BROWSER[Browser Web Worker]
  BROWSER --> PARSE[Bounded syntax parsing]
  PARSE --> GRAPH[Evidence-linked impact graph]
  PARSE --> CONTRACT[OpenAPI subset checks]
  GRAPH --> REPORT[Review report: JSON / Markdown]
  CONTRACT --> REPORT
  CLI[Local or public-PR CLI] --> ENGINE[Shared TypeScript analysis engine]
  ACTION[GitHub Action] --> ENGINE
  BROWSER --> ENGINE
```

The deployed Worker is a narrow GitHub archive streaming proxy. Analysis remains in the browser for the web app, or in the user's own CLI/Action runner. There is no hosted analysis API, database, source retention service, or LLM dependency.

<details>
<summary><strong>Choose a route through ChangeTrace</strong></summary>

1. **See the interface:** open the [sample report](https://changetrace-3ws.pages.dev/sample/orders-contract), then switch between Overview, Findings, Impact graph, Changes, Contracts, Tests, Evidence and Report.
2. **Analyze a live PR:** open the [home page](https://changetrace-3ws.pages.dev/), provide a public GitHub PR URL (or repository URL and PR number), and select **Analyze public PR**.
3. **Work locally or in CI:** use the CLI for local base/head commits or public PRs; install the GitHub Action in a repository workflow. See [CLI and Action](#cli-and-github-action).

</details>

## Supported languages

The current syntax-aware source analysis supports:

- **Java**
- **TypeScript and TSX**
- **JavaScript**

The parser uses bounded Tree-sitter grammars. This does not provide complete compiler type resolution, framework dependency-injection or reflection semantics, or runtime call graphs. Other languages and file types may be reported as unsupported or ignored; they are not silently treated as analyzed. OpenAPI support is a bounded 3.0/3.1 subset. AsyncAPI semantics and database-migration compatibility are disclosed as deferred/limited areas.

## Run locally

Requirements: Node.js `>=24 <25`, pnpm `10.34.9` (pinned in the workspace), and Git for local repository analysis.

```sh
corepack enable
pnpm install --frozen-lockfile
pnpm --filter @changetrace/web dev
```

The Vite URL printed in the terminal opens the local app. The offline sample works without the archive proxy. To use live browser PR analysis locally, set `VITE_ARCHIVE_PROXY_URL` to a compatible archive Worker before starting/building the web app. The production endpoint and deployment instructions are in the [deployment guide](docs/deployment-guide.md).

Workspace checks and build commands:

```sh
pnpm lint
pnpm typecheck
pnpm test
pnpm test:e2e
pnpm build
pnpm verify
```

`pnpm verify` includes lint, typecheck, unit tests and the Action distribution freshness check; `pnpm test:e2e` runs the browser suite separately.

## CLI and GitHub Action

Build the CLI and inspect its capability report:

```sh
pnpm --filter @changetrace/cli build
node packages/cli/dist/changetrace.cjs capabilities
```

Analyze a public PR:

```sh
node packages/cli/dist/changetrace.cjs analyze \
  --repo https://github.com/owner/repo --pr 142 \
  --format json,md --out ./changetrace-report
```

Analyze two local Git commits without changing the worktree or running repository commands:

```sh
node packages/cli/dist/changetrace.cjs analyze \
  --local . --base origin/main --head HEAD \
  --format json,md --out ./changetrace-local-report
```

The [Action metadata](action/action.yml) documents the inputs and outputs. The example below is intentionally a template: pin `uses:` to the full commit SHA of a ChangeTrace Action revision you have reviewed and made available to your workflow.

```yaml
name: Pull request impact review
on:
  pull_request:
    types: [opened, synchronize, reopened, ready_for_review]
permissions:
  contents: read
  pull-requests: read
jobs:
  changetrace:
    runs-on: ubuntu-24.04
    timeout-minutes: 20
    steps:
      - name: Analyze pull request
        uses: Debarshi-Gupta/change-trace/action@a7f977fc79df6dc1c834c09116cded0e3ed6e293
        with:
          repository: ${{ github.repository }}
          pull-number: ${{ github.event.pull_request.number }}
          format: json,md
          fail-on: never
```

The GitHub Action is published as [v0.1.0](https://github.com/Debarshi-Gupta/change-trace/releases/tag/v0.1.0). The example pins the reviewed release commit by full SHA. A hosted smoke run succeeded for `spring-projects/spring-petclinic#2759`; the run includes JSON/Markdown artifacts and a step summary. Same-PR browser and CLI reports match, but independent readback and normalized comparison of the Action JSON remain pending. The `action` package remains private and is not published to npm. Do not use `pull_request_target` for untrusted pull-request code.

## Deployment

### Current hosted services

| Component | Live address | Role |
|---|---|---|
| Cloudflare Pages | [changetrace-3ws.pages.dev](https://changetrace-3ws.pages.dev/) (project name: `changetrace`) | Static web app |
| Archive Worker | [changetrace-archive.debarshigupta47.workers.dev/health](https://changetrace-archive.debarshigupta47.workers.dev/health) | Restricted public GitHub archive proxy; health returns `status: ok` |
| Sample report | [orders-contract](https://changetrace-3ws.pages.dev/sample/orders-contract) | Synthetic precomputed demo, not live analysis |

The production site and Worker health endpoint were checked on **15 December 2026**; the current Pages JavaScript bundle references the Worker URL above. This is a read-only endpoint check, not a full live-PR end-to-end verification. Deployments are performed manually with Wrangler; the repository's deployment workflows are not a configured automatic release pipeline.

See **[Free deployment guide](docs/deployment-guide.md)** for account prerequisites, exact Windows PowerShell commands, build variables, project/domain naming, CORS, smoke checks, rollback and provider limits. The expected setup uses Cloudflare's free services without a payment method, subject to provider plan changes and account-specific terms. No custom domain or hosted analysis backend is required.

## Project status

| Area | Current evidence-backed status |
|---|---|
| LLD acceptance | 63/65 strict Pass (96.9%); two cases Partial (manual screen-reader evidence and hosted Action/live-browser report parity) |
| Weighted implementation estimate | ≈87.8% complete / ≈12.2% pending under the fixed A–I rubric in the implementation plan; a separate measure from strict CT acceptance |
| Local verification | 18 Dec `pnpm verify` passed (291 tests / 11 packages), `pnpm build` passed, and Chromium E2E exited cleanly with 14/14 passing on Node 24.24.0. |
| Hosted GitHub CI | Commit #26 (`d285a545d217ae33d01b16267acdb21b8c13abe9`) and the Action workflow lint fix (`a7f977fc79df6dc1c834c09116cded0e3ed6e293`) passed hosted CI; run URLs are in the evidence-pack validation ledger. |
| Web deployment | Pages and Worker are live; endpoint checks on 15 Dec 2026 were read-only and limited. On 18 Dec, deployed-browser reports matched normalized CLI reports for three public PRs. Manual deployment and the full production checklist remain pending. |
| Release and packages | GitHub Action `v0.1.0` is published and the example pins reviewed commit `a7f977fc79df6dc1c834c09116cded0e3ed6e293`. The hosted Action run succeeded; same-PR normalized Action report parity remains pending. The npm/CLI package remains private and unpublished. |

See the [implementation status](docs/implementation-status.md), [acceptance audit](docs/implementation-audit.md), and [evidence pack](docs/codex-evidence-pack/README.md) for detail and evidence qualifications. The figures above are not a 100% or production-readiness claim.

## Contributing

Start with the [LLD](docs/changetrace-lld.md), [implementation plan](docs/implementation-plan.md), and [architecture decision records](docs/adr/). Keep analysis bounded and deterministic; preserve provenance and confidence; never execute the repository being analyzed. For setup, testing, and deployment procedures, follow the [deployment guide](docs/deployment-guide.md) and the workspace commands above.

## License and attribution

ChangeTrace's original project materials are offered under the custom terms in [`license.md`](license.md). **Commercial use requires prior explicit written approval from Debarshi Gupta.** Third-party components retain their own licenses. ChangeTrace™ · Independent software · **By Debarshi Gupta**.

<div align="center">

**[Try the sample](https://changetrace-3ws.pages.dev/sample/orders-contract) · [Open the live app](https://changetrace-3ws.pages.dev/) · [Read the deployment runbook](docs/deployment-guide.md)**

</div>

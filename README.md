# ChangeTrace

ChangeTrace analyzes a public GitHub pull request from its recorded base and head commits. It compares bounded source snapshots, parses supported Java and TypeScript/JavaScript syntax, builds a limited evidence-bearing dependency graph, compares a subset of OpenAPI changes, discovers candidate tests, and writes a versioned JSON and Markdown report. It does not execute analyzed repository code, tests, builds, package scripts, or workflows.

## Current implementation scope

- **Syntax:** Tree-sitter WASM grammars for Java, TypeScript, TSX, and JavaScript. Parsing is syntactic and bounded; it does not provide compiler classpaths, complete overload/type resolution, framework DI, reflection, or runtime behavior.
- **Graph:** unique local imports, selected inheritance/implementation links, unique local call candidates, explicit Maven module declarations, and heuristic directory groupings. Each relationship exposes evidence, detector, rule version, and confidence. Directory grouping is not proof of a deployable service.
- **Contracts:** a bounded OpenAPI 3.0/3.1 subset. External references are never fetched; malformed, cyclic, and unresolved references are disclosed. This is not a complete OpenAPI compatibility checker.
- **Browser cache:** opt-in report-only IndexedDB storage, keyed by repository, PR, immutable SHAs, default configuration, schema, engine and grammar versions. It expires after seven days, retains at most ten reports/100 MiB, and can be disabled or cleared from the start screen. Source archives and source text are not stored.
- **Web:** a labelled offline synthetic report and a separate public PR analysis path. Live analysis requires `VITE_ARCHIVE_PROXY_URL` and processes snapshots in a Web Worker. The report UI provides routes, findings filters, an interactive graph with a synchronized keyboard list, a bounded base/head diff viewer, an evidence drawer, report downloads and a capabilities screen. A real unseen public PR (`sindresorhus/slugify#78`) was analyzed through the CLI and Action; the browser live path still requires a configured proxy, which this repository does not deploy.
- **CLI and Action:** public GitHub PR and local immutable Git base/head CLI modes, config validation, capabilities command, Node 24 Action input/output wrapper, and local archive/worker build preparation. The local mode reads Git trees and blobs without checkout, filters, or user repository commands. Shipped CLI/Action bundles now initialize Tree-sitter correctly and were verified on a real public PR; hosted GitHub Actions execution remains unverified in this workspace.
- **Completeness:** `completeness.status` is derived, not assumed. `COMPLETE` requires clean changed-source parsing, resolved evidence and no disclosed limit; any limit is `PARTIAL`; missing evidence is `INSUFFICIENT`. Machine-readable truncation codes are `PARSE_CAP`, `PATCH_CAP`, `GRAPH_CAP`, `IMPACT_DEPTH` and `FILE_LIST_CAP`, each prefixed to a human-readable limitation. `UNKNOWN` confidence is distinct from `LOW`.

### Completeness, risk and `INSUFFICIENT_EVIDENCE`

These three signals are related but independently justified, and the report never derives one from another after the fact:

| Signal | Question it answers | Computed from |
|---|---|---|
| `completeness.status` | How much of the changed source was actually indexed? | Parser errors, unsupported/ignored files, truncations, graph/traversal caps and unresolved changed symbols |
| `risk.recommendation` | What should a reviewer do with the evidence that exists? | Contract findings, confirmed/probable consumers, impact depth, service spread, coverage and verification state |
| `INSUFFICIENT_EVIDENCE` | Can a recommendation be made at all? | The explicit completeness/evidence inputs; it overrides a positive risk recommendation but does not rewrite `completeness.status` |

A report can therefore be `PARTIAL` with a non-blocking recommendation (limited but usable evidence), or `INSUFFICIENT` with `INSUFFICIENT_EVIDENCE` (no defensible recommendation). It cannot be `COMPLETE` while a disclosed truncation exists, and a `COMPLETE` report can still recommend `CAUTION` because risk reflects the change, not the analysis confidence. `testsExecuted` is always `[]`; candidate tests are never presented as executed. Golden reports assert this separation, and no contradictory fixture is accepted.

See [implementation status](docs/implementation-status.md) and the [acceptance audit](docs/implementation-audit.md) for requirement-level validation and remaining gaps. Closeout evidence (13 December 2026): strict CT acceptance **62/65 Pass (95.4%)**, separate requirement-weighted estimate **≈87.8%**, `pnpm verify` green (256 tests / 32 files), Chromium E2E 14/14. The remaining partial cases need a human screen-reader record or an authorized hosted Actions run; this is not a 100% or release-ready claim.

## Requirements

- Node.js 24.x (`>=24 <25` in the workspace manifest)
- pnpm 10.x (lockfile generated with pnpm 10.34.9)
- Git 2.30+ for repository operations
- Java is not required by the supplied LLD's Tree-sitter parser architecture.

```sh
corepack enable
pnpm install --frozen-lockfile
pnpm lint
pnpm typecheck
pnpm test
pnpm test:e2e
pnpm build
pnpm verify   # lint + typecheck + test + fresh-build Action dist check
```

Run the web app with `pnpm --filter @changetrace/web dev`. The precomputed sample does not need network access. The live public PR flow requires a separately configured, constrained archive proxy; this repository does not deploy one.

## CLI

Build and inspect capabilities/config:

```sh
pnpm --filter @changetrace/cli build
node packages/cli/dist/changetrace.cjs capabilities
node packages/cli/dist/changetrace.cjs config validate --file .changetrace.yml
```

Configuration is optional and declarative. [`docs/changetrace.example.yml`](docs/changetrace.example.yml) is validated by the test suite and applies only fields this engine implements (services, modules, API specs, impact depth, possible-edge inclusion, and declared coverage reports). Fields that are accepted but not applied by engine 0.1.0 (`ignore.paths`, `analysis.maxFiles`, `analysis.maxSourceBytes`, `languageOverrides`, `provider`, `tests`) produce an explicit diagnostic warning; they never change behaviour silently. Unknown keys warn as well.

Reports are deterministic except for `generatedAt`, phase durations and the correlation ID. `normalizeReportForComparison()` removes exactly those members before semantic comparisons.

Public PR analysis:

```sh
node packages/cli/dist/changetrace.cjs analyze --repo https://github.com/owner/repo --pr 142 --format json,md --out ./changetrace-report
```

Local Git base/head mode reads commits without modifying the worktree or index. The worktree is excluded. The CLI discovers candidate tests only; it never runs them.

```sh
node packages/cli/dist/changetrace.cjs analyze --local . --base origin/main --head HEAD --format json,md --out ./changetrace-local-report
```

The local report labels its repository as local and records that only immutable Git objects were analyzed. It skips symlinks and submodules, and applies file, count, and selected-byte limits. The local parse cache is opt-in (`--cache-dir`, disabled with `--no-cache`) and stores parsed syntax facts only, never raw source. Reports are created without overwriting existing output files; choose a new `--out` prefix to write again.

## GitHub Action

The Action metadata is at [`action/action.yml`](action/action.yml), uses the Node 24 runtime, and writes JSON/Markdown artifacts plus a job summary. Permissions are read-only. The shipped bundle was exercised locally on a real public PR with canonical parity against the CLI; a hosted Actions run and artifact URL are still not recorded in this workspace.

The sample below pins the ChangeTrace action to a full commit SHA; replace the SHA with a published release commit. `actions/upload-artifact` may use its documented major tag. Do not use `pull_request_target`.

```yaml
name: ChangeTrace
on:
  pull_request:
    types: [opened, synchronize, reopened, ready_for_review]
permissions:
  contents: read
  pull-requests: read
jobs:
  impact:
    runs-on: ubuntu-latest
    timeout-minutes: 20
    steps:
      - name: Run ChangeTrace
        uses: example-org/changetrace-action@448a2527fa18719dd1d3912f4629658939931f18
        with:
          repository: ${{ github.repository }}
          pull-number: ${{ github.event.pull_request.number }}
          format: json,md
          fail-on: never
      - name: Upload report artifact
        if: always()
        uses: actions/upload-artifact@v4
        with:
          name: changetrace-report
          path: changetrace-report.*
          if-no-files-found: ignore
```

## Specification source

The authoritative specification is [docs/changetrace-lld.md](docs/changetrace-lld.md), **document version 1.0 (design baseline)**. Its original SHA-256, verified before renaming, is `2F575E4AD54B287B91135D0F74BD48648B1B51A426457018ACD47B678A60A6B4`. It defines Tree-sitter as the baseline parser and lists 65 CT-001–CT-065 cases. The deployment companion is [docs/changetrace-free-deployment-plan.md](docs/changetrace-free-deployment-plan.md); it is informational and does not authorize deployment. The continuation prompt also described a different v1.0.0 document and parser architecture; the user selected the supplied 1.0 LLD as the source to follow.

## Safety and deployment

No analyzed repository code is executed. The Worker is an optional fixed-route archive proxy, not an analysis backend. No database, login service, LLM key, or source retention service is part of this implementation. Deployment and publication are not part of the coding work and have not been performed.

## License

ChangeTrace's original project materials are available under the custom noncommercial terms in [license.md](license.md). Commercial use requires prior explicit written approval from Debarshi Gupta. Third-party components remain subject to their own licenses.

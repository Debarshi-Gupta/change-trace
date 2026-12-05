# ChangeTrace

ChangeTrace reviews a public GitHub pull request using its recorded base and head commits. It reports changed-file evidence, bounded OpenAPI compatibility findings, candidate tests, and a risk summary. It does not execute repository code, tests, build scripts, or workflows.

## Current scope

This repository contains a static web UI, a browser archive runtime, a narrow optional Cloudflare archive proxy, a shared analysis engine, a Node CLI, and a GitHub Action. Public PR inputs are resolved through GitHub metadata; archives are fetched by immutable commit SHA and bounded before extraction. Offline synthetic examples are visibly labelled and are separate from live results.

Java and TypeScript syntax adapters are not implemented yet. Consequently, source changes are reported as UNKNOWN, and the live report does not claim call-graph or test-impact coverage. Local-directory CLI analysis, declarative config validation, cache support, the interactive graph/diff views, and the LLD's full CT-001–CT-065 acceptance suite are also incomplete. See [implementation status](docs/implementation-status.md).

## Requirements

- Node.js 24.x (the project engine range is `>=24 <25`)
- pnpm 10.x (the lockfile was generated with pnpm 10.34.9)

Install dependencies and run the repository checks:

```sh
corepack enable
pnpm install --frozen-lockfile
pnpm lint
pnpm typecheck
pnpm test
pnpm build
```

Run the web app locally with `pnpm --filter @changetrace/web dev`. The sample view works offline. Live browser analysis needs a public archive proxy URL in `VITE_ARCHIVE_PROXY_URL`; no proxy is deployed by this repository.

## CLI

After building the CLI, analyze a public pull request:

```sh
pnpm --filter @changetrace/cli build
node packages/cli/dist/changetrace.mjs analyze --repo https://github.com/owner/repo --pr 142 --format json,md
```

Reports are written to `changetrace-report.json` and `.md` in the current directory. `--max-files`, `--max-bytes`, `--out`, and `--fail-on critical|high|never` control the run. `changetrace capabilities` lists current limits and missing adapters.

## GitHub Action

The action definition is in `action/action.yml`, targets Node 24, and accepts a repository and PR number. Its current implementation uses public GitHub endpoints and writes report files plus a job summary. It does not deploy or publish anything.

## Safety and deployment

The authoritative feature and security specification is `CHANGETRACE_LLD.md` when supplied separately. Deployment-plan notes are informational and do not authorize infrastructure changes. Deployment and publishing remain manual and are not part of this implementation request.

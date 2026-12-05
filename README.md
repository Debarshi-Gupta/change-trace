# ChangeTrace

ChangeTrace analyzes a public GitHub pull request from its recorded base and head commits. It compares bounded source snapshots, parses supported Java and TypeScript/JavaScript syntax, builds a limited evidence-bearing dependency graph, compares a subset of OpenAPI changes, discovers candidate tests, and writes a versioned JSON and Markdown report. It does not execute analyzed repository code, tests, builds, package scripts, or workflows.

## Current implementation scope

- **Syntax:** Tree-sitter WASM grammars for Java, TypeScript, TSX, and JavaScript. Parsing is syntactic and bounded; it does not provide compiler classpaths, complete overload/type resolution, framework DI, reflection, or runtime behavior.
- **Graph:** unique local imports, selected inheritance/implementation links, unique local call candidates, explicit Maven module declarations, and heuristic directory groupings. Each relationship exposes evidence, detector, rule version, and confidence. Directory grouping is not proof of a deployable service.
- **Contracts:** a bounded OpenAPI 3.0/3.1 subset. External references are never fetched; malformed, cyclic, and unresolved references are disclosed. This is not a complete OpenAPI compatibility checker.
- **Web:** a labelled offline synthetic report and a separate public PR analysis path. Live analysis requires `VITE_ARCHIVE_PROXY_URL` and processes snapshots in a Web Worker. The report UI displays graph paths and evidence from the report. The live flow has not been verified against an external PR in this workspace.
- **CLI and Action:** public GitHub PR CLI mode, config validation, capabilities command, Node 24 Action input/output wrapper, and local archive/worker build preparation. Local Git base/head CLI analysis and end-to-end Action parity are not implemented.

See [implementation status](docs/implementation-status.md) and the [acceptance audit](docs/implementation-audit.md) for requirement-level validation and remaining gaps.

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
```

Run the web app with `pnpm --filter @changetrace/web dev`. The precomputed sample does not need network access. The live public PR flow requires a separately configured, constrained archive proxy; this repository does not deploy one.

## CLI

Build and inspect capabilities/config:

```sh
pnpm --filter @changetrace/cli build
node packages/cli/dist/changetrace.cjs capabilities
node packages/cli/dist/changetrace.cjs config validate --file .changetrace.yml
```

Public PR analysis:

```sh
node packages/cli/dist/changetrace.cjs analyze --repo https://github.com/owner/repo --pr 142 --format json,md --out ./changetrace-report
```

Local Git base/head mode is specified in the LLD but is not yet implemented. The CLI discovers candidate tests only; it never runs them.

## GitHub Action

The Action metadata is at [`action/action.yml`](action/action.yml), uses the Node 24 runtime, and writes JSON/Markdown artifacts plus a job summary. Permissions are read-only. No Action run against a hosted repository was performed in this task.

## Specification source

The available authoritative file is `C:\Users\Fallen Angel\Downloads\CHANGETRACE_LLD.md`, **document version 1.0 (design baseline)**, SHA-256 `2F575E4AD54B287B91135D0F74BD48648B1B51A426457018ACD47B678A60A6B4`. It defines Tree-sitter as the baseline parser and lists 65 CT-001–CT-065 cases. No LLD copy exists in the repository root. The continuation prompt also described a different v1.0.0 document and parser architecture; the user selected the supplied 1.0 LLD as the source to follow.

## Safety and deployment

No analyzed repository code is executed. The Worker is an optional fixed-route archive proxy, not an analysis backend. No database, login service, LLM key, or source retention service is part of this implementation. Deployment and publication are not part of the coding work and have not been performed.

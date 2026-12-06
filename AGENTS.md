# ChangeTrace engineering instructions

## Source of truth and product boundaries

- [`docs/changetrace-lld.md`](docs/changetrace-lld.md) is the product and engineering source of truth. [`docs/changetrace-free-deployment-plan.md`](docs/changetrace-free-deployment-plan.md) is informational and does not authorize deployment, publishing, cloud configuration, or release creation.
- ChangeTrace is a deterministic, evidence-based pull request impact analysis tool. It is not an LLM wrapper, runtime call-graph generator, test runner, security scanner, or release approver.
- Keep one shared TypeScript analysis engine for browser, CLI, and GitHub Action. Keep contracts runtime-neutral and package dependencies one-way.
- Never execute source code, build scripts, package installation commands, tests, migrations, containers, workflows, hooks, or other commands from an analyzed repository.
- Preserve provenance and confidence for graph edges and findings. Never invent dependencies, test associations, execution results, benchmark results, or completed features. Unsupported and unresolved analysis must be explicit; `UNKNOWN` is not `LOW`.
- Follow the LLD's strict TypeScript, deterministic output, validation, security, archive limit, and report requirements. Do not add source excerpts or repository contents to reports.
- Keep Java and TypeScript/JavaScript analysis syntax-aware and bounded. Do not imply full compiler/runtime semantics. AsyncAPI and database migration semantics are deferred; classify and disclose them.
- Sample scenarios are precomputed fixtures and must remain clearly separated from live analysis. Live analysis must use actual PR base/head SHAs and snapshots; never substitute a fixture.
- Do not add hosted analysis APIs, databases, queues, Redis, paid LLM dependencies, or server-side source retention.

## Security and repository hygiene

- Treat source archives and all repository files as untrusted data. Enforce bounded parsing and never materialize or follow archive links.
- `.changetrace.yml` is declarative and schema-validated; no shell expressions, executable code, or remote includes.
- Do not commit secrets, tokens, source archives, private repository data, local caches, or generated user reports.
- Do not deploy, publish packages, create releases, configure cloud accounts, or trigger deployment workflows for the implementation task.
- Record material architectural choices and deviations as ADRs in `docs/adr/`.

## Commands

Use Node.js `>=24 <25` and the exact pnpm version declared by `package.json`.

- Install: `pnpm install --frozen-lockfile`
- Lint: `pnpm lint`
- Typecheck: `pnpm typecheck`
- Unit tests: `pnpm test`
- Browser E2E: `pnpm test:e2e`
- Build: `pnpm build`

Do not run package scripts or code from repositories being analyzed.

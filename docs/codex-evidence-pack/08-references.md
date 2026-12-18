# Evidence references

## Project authority

- [Low-level design](../changetrace-lld.md) — product and engineering source of truth.
- [Implementation status](../implementation-status.md) — current acceptance-case status.
- [Architecture decision records](../adr/) — material design choices and deviations.
- [Repository instructions](../../AGENTS.md) — security, architecture, and validation constraints.

## Code and validation

- [Shared analysis core](../../packages/analysis-core/src/index.ts)
- [Source graph](../../packages/analysis-core/src/source-graph.ts)
- [Browser application](../../apps/web/src/ui/App.tsx)
- [CLI](../../packages/cli/src/index.ts)
- [GitHub Action](../../action/src/index.ts)
- [CI workflow](../../.github/workflows/ci.yml)
- [Validation ledger](./04-validation-ledger.md)

## Public examples

- [ChangeTrace application](https://changetrace-3ws.pages.dev/)
- [Slugify PR #78](https://github.com/sindresorhus/slugify/pull/78)
- [tsup PR #1429](https://github.com/egoist/tsup/pull/1429)
- [Spring Petclinic PR #2759](https://github.com/spring-projects/spring-petclinic/pull/2759)

The PR pages identify the public change requests used for read-only live comparisons. Exact base/head commit IDs and normalized browser/CLI report hashes are in the validation ledger.

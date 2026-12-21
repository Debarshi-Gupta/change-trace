# ChangeTrace — Codex Engineering Evidence

**Evidence period:** 5–19 December 2026
**Repository baseline:** `main`, commit `27fe7e061b8bd76d86b3a873b5af1977edaf5aa9`
**Implementation-tool attribution:** OpenAI GPT-6 Luna (`gpt-6-luna` in telemetry); the included telemetry export records High, Medium, and Low effort.
**Scope:** implementation history, engineering decisions, completed validation, and prompt provenance.

## Project in one minute

ChangeTrace is a deterministic pull-request impact analysis tool. It resolves immutable GitHub base/head commits, parses supported Java and TypeScript/JavaScript syntax, builds evidence-bearing dependency relationships, checks a bounded OpenAPI rule set, identifies candidate tests, and produces an explainable review report. A shared TypeScript engine powers the browser, CLI, and GitHub Action. Repository code and tests are never executed by the analyzer; offline sample reports are labelled fixtures, never live fallbacks.

## Judge walkthrough

1. Open the [live application](https://changetrace-3ws.pages.dev/) and inspect a live public PR report.
2. Compare the exact PR SHAs and report fields with the CLI output; the completed slugify, tsup, and Petclinic comparisons are summarized in the validation ledger.
3. Explore the [sample report](https://changetrace-3ws.pages.dev/sample/orders-contract) for the graph, findings, candidate tests, and evidence drawer. It is precomputed demonstration data.
4. Review the [architecture decisions](./03-decision-log.md), [validation ledger](./04-validation-ledger.md), and [implementation prompt catalogue](./prompts/README.md).

## Evidence map

| Question | Evidence |
|---|---|
| What was built and why? | [Project context](./01-project-context.md), [decision log](./03-decision-log.md), [commit review](./09-commit-history-and-implementation-summaries.md) |
| How did the work progress? | [Lifecycle timeline](./02-session-timeline.md), [commit review](./09-commit-history-and-implementation-summaries.md), and [validation ledger](./04-validation-ledger.md) |
| What validation completed? | [Validation ledger](./04-validation-ledger.md) |
| What model and effort settings were recorded? | [Model and reasoning-effort analysis](./model-and-reasoning-effort-analysis.md) and the [included OpenTelemetry export](./evidence/opentelemetry_changetrace.jsonl) |
| What does the evidence establish? | [Verified capability map](./05-requirement-and-progress-status.md), [integrity and provenance](./06-integrity-and-provenance.md), [product boundaries](./07-limitations-and-next-steps.md) |
| What was Codex asked to do? | [User prompt archive](./prompts/README.md) and patch-derived implementation summaries in the [commit history](./09-commit-history-and-implementation-summaries.md) |

## Latest local validation

On 18 December 2026, Node `v24.24.0` and pnpm `10.34.9` were used. `pnpm verify` passed, including lint, workflow invariants, typecheck across 11 projects, 291 tests, and the Action distribution freshness check. `pnpm build` passed. The Chromium E2E suite exited cleanly with **14/14 passed** when run with normal Windows process-control permissions; the sandboxed run could not terminate Playwright’s Vite child process.

The three deployed-browser reports were compared with fresh CLI JSON reports using the project’s semantic normalizer (generated timestamp, correlation ID, and diagnostic durations excluded). Each normalized report matched exactly; hashes and the immutable SHAs are in the validation ledger. These are read-only public-PR checks. No deployment, push, hosted workflow trigger, publication, or release was performed during this evidence update.

## Telemetry provenance

The supplied OpenTelemetry JSONL is included unchanged at [evidence/opentelemetry_changetrace.jsonl](./evidence/opentelemetry_changetrace.jsonl). Its SHA-256 is `d057082c05b79180aada3546efb734787f190bb1851ed888446b54cbd86339e9`. It contains 21 conversation-start records and 23 user-prompt events. Telemetry availability is **claimed and validated: true**; this means the supplied file is present, parses as JSONL, and contains the checked session, prompt-event, model, and reasoning-effort fields. It does not mean every telemetry event independently verifies product correctness or that prompt text maps one-to-one to sessions.

# ChangeTrace — Codex Engineering Evidence

**Evidence period:** 5–23 December 2026
**Source-code baseline:** `main`, last code-bearing commit #22, `963a9dda5769d884ed26c2d8b1ee21f835803042`
**Documentation/telemetry HEAD at the start of this reconciliation:** Commit #26, `d285a545d217ae33d01b16267acdb21b8c13abe9`; commits #23–#26 update evidence, docs, prompt provenance, or telemetry, not analyzer source. This refresh adds later workflow and evidence commits.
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
| How were available Codex resources used? | [Resource-aware development strategy](./model-and-reasoning-effort-analysis.md#resource-aware-development-strategy) explains the participant's constraints, prompting practices and effort allocation. |
| What does the evidence establish? | [Verified capability map](./05-requirement-and-progress-status.md), [integrity and provenance](./06-integrity-and-provenance.md), [product boundaries](./07-limitations-and-next-steps.md) |
| What was Codex asked to do? | [User prompt archive](./prompts/README.md) and patch-derived implementation summaries in the [commit history](./09-commit-history-and-implementation-summaries.md) |

## Latest local validation

On 18 December 2026, Node `v24.24.0` and pnpm `10.34.9` were used. `pnpm verify` passed, including lint, workflow invariants, typecheck across 11 projects, 291 tests, and the Action distribution freshness check. `pnpm build` passed. The Chromium E2E suite exited cleanly with **14/14 passed** when run with normal Windows process-control permissions; the sandboxed run could not terminate Playwright’s Vite child process.

The three deployed-browser reports were compared with fresh CLI JSON reports on 18 December. A fresh 23 December browser/CLI run for Petclinic#2759 also matched exactly after normalizing generated timestamp, correlation ID, and diagnostic durations; see the ledger for exact SHAs and hash. Commit #26 and the later Action workflow CI run passed. Hosted Action run #1 succeeded, uploaded JSON/Markdown, and produced its summary; its artifact digest and release `v0.1.0` are linked in the ledger. The developer subsequently reports CT-065 normalized three-runtime parity and CT-048 screen-reader validation complete. All 65 acceptance cases now pass. Deployment checks remain limited/manual, and npm/CLI package publication remains pending.

## Telemetry provenance

The raw telemetry logs were intentionally redacted to remove extraneous content, preserve the relevance of the recorded evidence, and ensure the logs remain clear, structured, and readily auditable.

The supplied OpenTelemetry JSONL is included unchanged at [evidence/opentelemetry_changetrace.jsonl](./evidence/opentelemetry_changetrace.jsonl). Its SHA-256 is `d057082c05b79180aada3546efb734787f190bb1851ed888446b54cbd86339e9`. It contains 21 conversation-start records and 23 user-prompt events. The hash comparison and structural checks establish byte integrity relative to the supplied source copy and validate its JSONL fields; they do not independently authenticate who produced the source export or its collection chain. Telemetry does not independently establish product correctness, and prompt events do not map one-to-one to sessions.

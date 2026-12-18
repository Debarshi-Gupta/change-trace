# ChangeTrace — Codex Engineering Evidence

**Evidence period:** 5–18 December 2026
**Repository baseline:** `main`, commit `963a9dda5769d884ed26c2d8b1ee21f835803042`
**Implementation-tool attribution:** OpenAI GPT-6 Luna, using Medium and High reasoning-effort modes exclusively; attribution confirmed by the developer.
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
| What was built and why? | [Project context](./01-project-context.md), [decision log](./03-decision-log.md), [commit reconstruction](./09-commit-history-and-task-reconstruction.md) |
| How did the work progress? | [Lifecycle timeline](./02-session-timeline.md), [commit review](./09-commit-history-and-task-reconstruction.md), and [Session Record 22](./session-records/22-live-pr-parity-and-evidence-pack-refresh.md) |
| What validation completed? | [Validation ledger](./04-validation-ledger.md) |
| What does the evidence establish? | [Verified capability map](./05-requirement-and-progress-status.md), [integrity and provenance](./06-integrity-and-provenance.md), [product boundaries](./07-limitations-and-next-steps.md) |
| What was Codex asked to do? | [Recovered prompts and reconstructed milestone briefs](./prompts/README.md) |

## Latest local validation

On 18 December 2026, Node `v24.24.0` and pnpm `10.34.9` were used. `pnpm verify` passed, including lint, workflow invariants, typecheck across 11 projects, 291 tests, and the Action distribution freshness check. `pnpm build` passed. The Chromium E2E suite exited cleanly with **14/14 passed** when run with normal Windows process-control permissions; the sandboxed run could not terminate Playwright’s Vite child process.

The three deployed-browser reports were compared with fresh CLI JSON reports using the project’s semantic normalizer (generated timestamp, correlation ID, and diagnostic durations excluded). Each normalized report matched exactly; hashes and the immutable SHAs are in the validation ledger. These are read-only public-PR checks. No deployment, push, hosted workflow trigger, publication, or release was performed during this evidence update.

## Attribution and evidence standard

The developer-confirmed attribution for implementation work is **OpenAI GPT-6 Luna**, with **Medium and High reasoning effort modes exclusively**. This attribution is participant/developer supplied, not a claim of raw telemetry export. Session-specific effort values are identified as task-level records when the exact setting was not retained. Preserved user prompts remain verbatim; reconstructed task briefs are labelled as reconstructions and tied to source code, commits, or project documentation.

Validation entries record only commands and outcomes that actually completed. The pack does not invent prompts, test results, user feedback, hosted run URLs, or implementation features. `MANIFEST.sha256` contains the current SHA-256 inventory for the pack.

## Independent research assessment

The supplied **83/100** score and its suggested target are an evaluator’s subjective estimates, not measured product results or an official contest score. Its evidence review distinguishes local verification, hosted workflow evidence, and human accessibility review. Its deployed-browser parity and Playwright-shutdown observations are superseded by the 18 December checks in this pack: all three current deployed-browser reports matched the CLI, and E2E exited 0 with 14/14 tests after normal process-control permissions were used. Model attribution is aligned to the developer-confirmed record above.

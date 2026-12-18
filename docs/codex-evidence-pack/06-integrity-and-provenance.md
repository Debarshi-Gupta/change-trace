# Integrity and provenance

## Evidence hierarchy

This pack distinguishes repository-observed facts (source, tests, Git history, and hashes), commands actually run in this workspace, browser/CLI observations captured for public pull requests, participant-provided history, and reconstructed task briefs. Reconstructed briefs describe likely engineering scope from patches and documentation; they are not represented as verbatim prompts. No hidden reasoning transcript or raw model telemetry is claimed.

## Implementation attribution

The developer confirmed that implementation used **OpenAI GPT-6 Luna**, with **Medium and High reasoning-effort modes exclusively**. This is the attribution for the workstream. It is not a claim that model telemetry was exported. Historical user prompts are preserved verbatim, including prompt text that requested other effort labels; those requests do not establish which mode was actually used.

## Validation provenance

The latest local commands, environment, outcomes, PR identities, and canonical report hashes are recorded in [the validation ledger](./04-validation-ledger.md). Browser/CLI comparisons normalize generated timestamps, correlation IDs, and diagnostic durations according to `normalizeReportForComparison` in `packages/analysis-core/src/index.ts`. Original JSON downloads and CLI output were retained outside the repository; the ledger records their immutable inputs and resulting normalized hashes. The pack does not include private repository source, secrets, or report payloads.

## Git and document integrity

The reviewed source baseline is commit `963a9dda5769d884ed26c2d8b1ee21f835803042` (#22). Commit summaries are derived from Git history and patches; prompt-to-commit associations are only asserted when supported by preserved user text. `MANIFEST.sha256` inventories the evidence-pack files and is regenerated after edits. The LLD and deployment-plan fingerprints are recorded in `evidence/evidence-pack.json`; the repository copies remain authoritative.

## Historical records

Earlier repetitive response summaries were removed during consolidation; their implementation chronology is represented by the commit review and lifecycle timeline. Session Record 22 documents this current verification pass. Preserved user prompt text remains available as historical input; surrounding catalogue metadata is corrected to the developer-confirmed attribution. Current status and test results are maintained in the README and validation ledger.

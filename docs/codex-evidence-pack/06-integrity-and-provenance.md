# Integrity and provenance

## Evidence hierarchy

This pack distinguishes repository-observed facts (source, tests, Git history, and hashes), commands actually run in this workspace, browser/CLI observations captured for public pull requests, participant-provided history, user prompt records, and patch-derived implementation summaries. Prompt records follow the shared template. No hidden reasoning transcript or raw model telemetry is claimed.

## Implementation attribution

Implementation used **OpenAI GPT-6 Luna**, with **Medium and High reasoning-effort modes exclusively**. This is the attribution for the workstream. It is not a claim that model telemetry was exported. User prompt text is retained with requested redactions where needed; requests for other effort labels do not establish which mode was actually used.

## Validation provenance

The latest local commands, environment, outcomes, PR identities, and canonical report hashes are recorded in [the validation ledger](./04-validation-ledger.md). Browser/CLI comparisons normalize generated timestamps, correlation IDs, and diagnostic durations according to `normalizeReportForComparison` in `packages/analysis-core/src/index.ts`. Original JSON downloads and CLI output were retained outside the repository; the ledger records their immutable inputs and resulting normalized hashes. The pack does not include private repository source, secrets, or report payloads.

## Git and document integrity

The reviewed source baseline is commit `27fe7e061b8bd76d86b3a873b5af1977edaf5aa9` (#23). Commit summaries are derived from Git history and patches. `MANIFEST.sha256` inventories the evidence-pack files and is regenerated after edits. The LLD and deployment-plan fingerprints are recorded in `evidence/evidence-pack.json`; the repository copies remain authoritative.

## Historical records

Earlier repetitive response summaries were removed during consolidation; their implementation chronology is represented by the commit review and lifecycle timeline. Verification and prompt-source corrections are summarized in the timeline. The prompt archive uses a uniform template; current status and test results are maintained in the README and validation ledger.

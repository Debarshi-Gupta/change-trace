# Integrity and provenance

## Evidence hierarchy

This pack distinguishes repository-observed facts (source, tests, Git history, and hashes), commands actually run in this workspace, browser/CLI observations captured for public pull requests, participant-provided history, user prompt records, patch-derived implementation summaries, and the supplied raw OpenTelemetry export. Prompt records follow the shared template. The included file is telemetry evidence; it is not a hidden reasoning transcript.

## Implementation attribution

All 21 conversation starts and their completed responses identify **OpenAI GPT-6 Luna** (`gpt-6-luna`). The first completed-response effort for each session is recorded in the [model and reasoning-effort analysis](./model-and-reasoning-effort-analysis.md); High, Medium, and Low all occur. Some sessions contain later effort changes. Telemetry availability is claimed and validated as true: the supplied file is included unchanged, parses as JSONL, and its key record counts and attribution fields were checked. This does not establish that effort caused implementation quality or validation outcomes.

## Validation provenance

The latest local commands, environment, outcomes, PR identities, and canonical report hashes are recorded in [the validation ledger](./04-validation-ledger.md). Browser/CLI comparisons normalize generated timestamps, correlation IDs, and diagnostic durations according to `normalizeReportForComparison` in `packages/analysis-core/src/index.ts`. Original JSON downloads and CLI output were retained outside the repository; the ledger records their immutable inputs and resulting normalized hashes. The pack does not include private repository source, secrets, or report payloads.

## Git and document integrity

The 18 Dec source-code validation baseline is commit `963a9dda5769d884ed26c2d8b1ee21f835803042` (#22). The evidence-pack/documentation HEAD at the start of this reconciliation was `d285a545d217ae33d01b16267acdb21b8c13abe9` (#26); commits #23–#26 contain documentation, prompt-provenance, and telemetry changes, not analyzer source changes. Later commits #27–#28 add the smoke workflow and its lint fix; no analyzer source changed. Commit summaries are derived from Git history and patches. `MANIFEST.sha256` inventories the evidence-pack files and is regenerated after edits. The included telemetry file was copied byte-for-byte from `C:\Users\Fallen Angel\Downloads\opentelemetry_changetrace.jsonl`; its SHA-256 is `d057082c05b79180aada3546efb734787f190bb1851ed888446b54cbd86339e9`. Matching this digest verifies integrity relative to the supplied source copy, not independent source authentication or the collection chain. The LLD and deployment-plan fingerprints are recorded in `evidence/evidence-pack.json`; the repository copies remain authoritative.

## Historical records

Earlier repetitive response summaries were removed during consolidation; their implementation chronology is represented by the commit review and lifecycle timeline. Verification and prompt-source corrections are summarized in the timeline. The prompt archive uses a uniform template; current status and test results are maintained in the README and validation ledger.

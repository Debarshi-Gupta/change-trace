# Engineering Lifecycle Timeline

The lifecycle is reconstructed from repository commits, preserved user prompts, project documentation, completed validation, and the included OpenTelemetry export. All 21 conversation-start records identify `gpt-6-luna`; the first completed-response effort maps by session order to the 21 archived prompts. The export also records later within-session effort changes and 23 user-prompt events, so the prompt/session mapping is not one-to-one at event level. See [model and reasoning-effort analysis](./model-and-reasoning-effort-analysis.md).

| Sessions | Milestone | Repository evidence |
|---|---|---|
| 1–3 | Workspace foundation, shared TypeScript packages, Tree-sitter adapters, bounded declarations/import parsing, evidence-bearing graph edges, and local Git analysis. | Commits #1–#3; Prompts 02–04; `packages/parser-adapters/`, `packages/analysis-core/`, `packages/runtime-node/` |
| 4–8 | Evidence-pack baseline, OpenAPI compatibility checks and consumer mapping, test-impact associations, LCOV/JaCoCo ingestion, and LLD/deployment documentation. | Commits #4–#8; Prompts 05–09 |
| 9–10 | LLD reconciliation, implementation roadmap, pinned Node 24 toolchain, acceptance tests, and ingestion hardening. | Commits #9–#10; Prompts 10–11; `docs/implementation-plan.md`; source and test history |
| 11–15 | Graph resolution and provenance, OpenAPI rules, coverage-gated test recommendations, deterministic risk/reporting, CLI/Action interfaces, and parity harness. | Commits #10–#15; Prompts 11–16; source and test history |
| 16–17 | Remediation and browser review surfaces; shipped-bundle parser issue found through real-PR validation and corrected. | Commits #16–#17; Prompts 17–18; source/Action bundle tests |
| 18–20 | CI setup corrections, full main-history review, responsive UI fixes, deployment documentation, and README refresh. | Commits #18–#20; Prompts 19–21; workflow and E2E changes |
| 21 | Analysis-accuracy audit: streamed archive byte limits, authoritative PR changed-file scope, Java test-candidate correction, workflow scanner accuracy, and PR evidence refresh. | Commit #22; ADR-0009 |
| 22 | Re-verified the three deployed public-PR reports against fresh CLI JSON; resolved the local Playwright shutdown observation as sandbox process-control behavior; refreshed validation and consolidated this evidence pack. | Current local validation; downloaded reports outside the repository; validation ledger |
| 23 | Corrected prompt provenance throughout the pack, applied a shared template to the 20 prompts then archived, and refreshed the integrity manifest. | Prompt archive; catalogue; commit-history summaries; manifest |
| 24 | Replaced Prompt 8–21 bodies with the supplied source text, aligned metadata dates and environment fields to their associated commits, and corrected sequential commit references. | Supplied prompt attachments; prompt archive; Commits #1–#20; manifest |
| Documentation updates | Refreshed prompt provenance and added the supplied OpenTelemetry export with structural and hash checks; the Commit #26 hosted CI run passed. These documentation and evidence updates did not change analyzer source. | Commits #24–#26; `evidence/opentelemetry_changetrace.jsonl`; [validation ledger](04-validation-ledger.md) |
| 23 Dec distribution validation | Added a read-only manual Action smoke workflow; fixed actionlint/ShellCheck findings, verified hosted CI, analyzed a controlled public PR, and published Action release v0.1.0. Fresh browser/CLI parity passed; Action artifact parity remains pending readback. | Commits #27–#28; [smoke run](https://github.com/Debarshi-Gupta/change-trace/actions/runs/51280709348); [release](https://github.com/Debarshi-Gupta/change-trace/releases/tag/v0.1.0); [validation ledger](04-validation-ledger.md) |

## How to read the history

- Commit history and patches establish which files changed and when; they do not by themselves establish the exact prompt or the tool used for every edit.
- Every file in the prompt archive uses the shared template. Patch-derived summaries in the commit history describe repository changes and are not prompts.
- Earlier repetitive response summaries were consolidated into this timeline and commit review. The latest prompt-source correction is reflected in the prompt archive; the [validation ledger](./04-validation-ledger.md) remains the index of completed product checks.
- The source-code baseline used by the 18 Dec validation is commit `963a9dda5769d884ed26c2d8b1ee21f835803042` (#22). The documentation/telemetry HEAD at the start of this reconciliation is commit #26, `d285a545d217ae33d01b16267acdb21b8c13abe9`; commits #23–#26 updated evidence, prompts, and telemetry without changing analyzer source. Later #27–#28 add the smoke workflow and its lint correction. Hosted CI and Action records are linked from the validation ledger.

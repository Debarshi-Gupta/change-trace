# Engineering Lifecycle Timeline

The lifecycle is reconstructed from repository commits, preserved user prompts, project documentation, and completed validation. Developer-confirmed implementation attribution is OpenAI GPT-6 Luna, using Medium and High reasoning-effort modes exclusively.

| Sessions | Milestone | Repository evidence |
|---|---|---|
| 1–3 | Workspace foundation, shared TypeScript packages, Tree-sitter adapters, bounded declarations/import parsing, evidence-bearing graph edges, and local Git analysis. | Commits #1–#3; `packages/parser-adapters/`, `packages/analysis-core/`, `packages/runtime-node/` |
| 4–8 | Evidence-pack baseline, OpenAPI compatibility checks and consumer mapping, test-impact associations, LCOV/JaCoCo ingestion, and LLD/deployment documentation. | Commits #4–#8; [prompts 01–09](./prompts/README.md) |
| 9–10 | LLD reconciliation, implementation roadmap, pinned Node 24 toolchain, acceptance tests, and ingestion hardening. | Commit #9; `docs/implementation-plan.md`; source and test history |
| 11–15 | Graph resolution and provenance, OpenAPI rules, coverage-gated test recommendations, deterministic risk/reporting, CLI/Action interfaces, and parity harness. | Commits #10–#15; source and test history |
| 16–17 | Remediation and browser review surfaces; shipped-bundle parser issue found through real-PR validation and corrected. | Commit #10 and source/Action bundle tests |
| 18–20 | CI setup corrections, full main-history review, responsive UI fixes, deployment documentation, and README refresh. | Commits #11–#20; workflow and E2E changes |
| 21 | Analysis-accuracy audit: streamed archive byte limits, authoritative PR changed-file scope, Java test-candidate correction, workflow scanner accuracy, and PR evidence refresh. | Commit #22; ADR-0009 |
| 22 | Re-verified the three deployed public-PR reports against fresh CLI JSON; resolved the local Playwright shutdown observation as sandbox process-control behavior; refreshed validation and consolidated this evidence pack. | Current local validation; downloaded reports outside the repository; Session Record 22 |

## How to read the history

- Commit history and patches establish which files changed and when; they do not by themselves establish the exact prompt or the tool used for every edit.
- Prompt files marked **Recovered** preserve text available from the conversation record. **Reconstructed** briefs summarize the task suggested by source changes and documentation; they are not represented as verbatim prompts.
- Earlier repetitive response summaries were consolidated into this timeline and commit review. Session Record 22 is the current work record; the [validation ledger](./04-validation-ledger.md) is the consolidated index of completed checks.
- The current evidence baseline is commit `963a9dda5769d884ed26c2d8b1ee21f835803042` (#22), with local documentation updates recorded in Session 22.

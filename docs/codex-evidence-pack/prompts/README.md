# Prompt Register

The exact prompt text is preserved in the sibling Markdown files. This register describes each prompt's role and outcome.

| Order | File | Role | Outcome / note |
|---:|---|---|---|
| 1 | [`01-master-implementation-prompt.md`](./01-master-implementation-prompt.md) | Initial empty-directory implementation mission; project scaffolding and AGENTS.md creation requested. | Use as historical prompt record. |
| 2 | [`02-first-remaining-scope-prompt.md`](./02-first-remaining-scope-prompt.md) | First continuation after partial foundation; focus remaining LLD P0/P1 scope. | Use as historical prompt record. |
| 3 | [`03-existing-repository-continuation-prompt.md`](./03-existing-repository-continuation-prompt.md) | Explicit existing-repository continuation with no staging/commit/push/deploy. | Use as historical prompt record. |
| 4 | [`04-historical-next-implementation-prompt.md`](./04-historical-next-implementation-prompt.md) | Historical prompt with a mistaken LLD v1.0.0 / JavaParser description; retained for audit and superseded. | Superseded; Codex correctly reconciled against the selected LLD. |
| 5 | [`05-lld-v1-corrected-continuation-prompt.md`](./05-lld-v1-corrected-continuation-prompt.md) | Corrected continuation aligned to selected LLD v1.0, Tree-sitter and CT-001–CT-065. | Latest corrected prompt in the captured prompt set. |
| 6 | [`06-master-implementation-prompt.md`](./06-master-implementation-prompt.md) | Verbatim master task supplied on 6 December 2026 for audit-first P0/P1 implementation, evidence updates and preparation-only deployment. | SHA-256 `D061EC124ADCDD230FFAF119B794892970F1B24A2058909C7A262D1E98B428B3`; see Session Record 05 for the work completed and remaining scope. |
| 7 | [`07-continuation-complete-remaining-lld-scope.md`](./07-continuation-complete-remaining-lld-scope.md) | Verbatim continuation prompt supplied on 6 December 2026 to continue remaining LLD scope, prioritize source/test evidence, and refresh the evidence pack. | SHA-256 `0225C7D685E8E769F20D460CD77E42843BBB634D138D40C67403253D792352EA`; see Session Record 06. |
| 8 | [`08-remaining-p0-p1-continuation.md`](./08-remaining-p0-p1-continuation.md) | Exact user request to proceed with remaining P0/P1 implementation. | SHA-256 `45F13291A4DB95323428DD2D7DAC8920D604C53DCC2410E30F35BEEF18ECC40C`; see Session Record 07. |
| 9 | [`09-remaining-p0-p1-work.md`](./09-remaining-p0-p1-work.md) | Exact user request to proceed with remaining P0/P1 work. | SHA-256 `EC56B19F6A595750242F6853139B05838DC4DF1E774F1AB6151FABDD21C882DF`; see Session Record 08. |
| 10 | [`10-baseline-completion-assessment.md`](./10-baseline-completion-assessment.md) | Request to analyse the LLD plus codebase and report completed/pending percentages (supplied LLD and deployment plan as attachments). | SHA-256 `A89D9F3F6851A80296A35F06240B3AFB4FD486E97FAF9E112E38DDE11CB2F2B5`; produced the ≈59%/≈41% baseline assessment. See Session Record 09. |
| 11 | [`11-roadmap-to-full-completion.md`](./11-roadmap-to-full-completion.md) | Request for a step-by-step plan to 100% across all areas, mandatory evidence-pack updates after every task/reasoning/decision, agent/model attribution (Codex, GPT 6 Luna, High), and completed/pending documentation. | SHA-256 `337BB66AD911A13AEDA4F9DE0CEBB4E35EE22D53B7CEC466083454C3B6EBCF70`; produced `docs/implementation-plan.md` v1.0. See Session Record 09. |
| 12 | [`12-proceed-with-execution.md`](./12-proceed-with-execution.md) | Authorization to execute the roadmap (Stage 0.6 toolchain, Stage 1 validation + CT re-audit) with per-task evidence updates; Stage 10 remains gated. | See Session Records 10–15: Stage 0.6, Stage 1, Stage 2, Stage 3, Stage 4, Stage 5 and Stage 7 all executed on pinned Node v24.23.0; no new prompt was needed for the later stages. |
| 13 | [`13-ci-fix-and-evidence-history.md`](./13-ci-fix-and-evidence-history.md) | Verbatim request to fix GitHub CI and expand the evidence pack with implementation/prompt/decision details. | Session 18. SHA-256 is in the pack manifest. The follow-up clarified full-history scope; reconstructed historical task briefs are labeled as such. |
| 14 | [`14-full-main-history-scope.md`](./14-full-main-history-scope.md) | Verbatim clarification that the pack must cover every commit on `main`, from initialization through #11, with detailed task context. | Session 18. SHA-256 is in the pack manifest. |
| 15 | [`15-execute-ci-and-history-plan.md`](./15-execute-ci-and-history-plan.md) | Verbatim authorization to implement the reviewed plan, including validation and provenance boundaries. | Session 18. SHA-256 is in the pack manifest. |
| 16 | [`16-latest-main-history-update.md`](./16-latest-main-history-update.md) | Verbatim request to update the evidence pack with information about the latest commits. | Session 19. GPT 6 Luna is participant-specified; High effort is retrospective. |
| 17 | [`17-deployment-docs-and-readme-refresh.md`](./17-deployment-docs-and-readme-refresh.md) | Verbatim request for deployment documentation, a creative/current README and prompt-aware evidence-pack updates. | Session 20. GPT 6 Luna is participant-specified; High effort is a retrospective estimate. |
| 18 | [`18-deployment-troubleshooting-reconstruction.md`](./18-deployment-troubleshooting-reconstruction.md) | Reconstructed brief from the participant's deployment checklist, Cloudflare commands and troubleshooting context; explicitly not a verbatim prompt. | Session 20. GPT 6 Luna attribution and High effort are participant-specified/estimated, not telemetry. |
| 19 | [`19-accuracy-audit-evidence-closeout.md`](./19-accuracy-audit-evidence-closeout.md) | Concise scope record for the accuracy audit, external PR validation and evidence closeout; records the separate release authorization boundary. | Session 21. |

Commit-derived briefs in [`../09-commit-history-and-task-reconstruction.md`](../09-commit-history-and-task-reconstruction.md) are retrospective summaries, not additional verbatim user prompts. Their effort bands are estimates and are kept separate from model-session telemetry.

## Model and reasoning-effort attribution

GPT 6 Luna is the participant-specified model attribution for prompts 01–18. This attribution is not independently verified from telemetry. The effort values below distinguish previously participant-reported session settings from retrospective estimates made for prompt/task scope; retrospective values must not be treated as historical session telemetry.

| Prompt(s) | Reasoning effort | Basis |
|---|---|---|
| 01 | Extra High | Retrospective scope estimate: greenfield product implementation across multiple runtimes |
| 02–03 | Extra High | Retrospective scope estimate: broad existing-repository P0/P1 implementation and continuation |
| 04 | High | Retrospective scope estimate: reconcile competing specification descriptions and continue safely |
| 05–07 | Extra High | Retrospective scope estimate: full LLD implementation and cross-cutting analysis/features |
| 08–09 | High | Retrospective scope estimate: continue remaining P0/P1 work in focused batches |
| 10–12 | High | Participant-reported in the preserved prompt/session records |
| 13–15 | High | Retrospective estimate for CI diagnosis, full commit-history review and evidence-pack update |

Prompts 16–18 are also attributed to GPT 6 Luna by participant instruction. Prompt 16 effort is estimated High for reviewing the latest history. Prompt 17 effort is estimated High for project/deployment documentation and provenance. Prompt 18 is a reconstructed brief with estimated High effort; it is not telemetry or an original prompt transcript.

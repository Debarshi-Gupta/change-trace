# Model and Reasoning-Effort Analysis

## Section A — Model-selection philosophy

The 21 recorded sessions used `gpt-6-luna` (rendered here as OpenAI GPT-6 Luna). The archived prompts and commit history show a workstream that moved from architecture and core analysis implementation into focused UI, test, CI, and evidence-pack maintenance. Model identity was stable in the export; the observed adaptation was in reasoning effort.

Effort is a task-level resource choice. Tasks involving multiple packages, security boundaries, evidence provenance, parser limits, graph semantics, API compatibility, and integration across browser, CLI, and Action surfaces require broader constraint tracking and cross-file reasoning. Focused repairs and documentation updates can be handled with less deliberation when the intended change and acceptance check are narrow. This is a rationale consistent with the prompt and repository evidence, not a causal claim that a particular effort setting produced a particular result.

## Section B — Task-level selection matrix

The matrix maps the 21 conversation-start records to the 21 numbered archived prompts by session order. “Actual effort” is the `model_reasoning_effort` value on the first `response.completed` event in that session. The session-start setting and subsequent completed-response values are preserved in the adaptive-change section. Session 12 contains three `codex.user_prompt` events; it is still one conversation/session and one numbered matrix row. The archived prompt number is therefore a session association, not a claim that every session has exactly one user-prompt event.

| Prompt | Task and complexity | Actual model | Actual effort | Selection rationale | Implementation association |
|---:|---|---|---|---|---|
| 1 | Establish the product workspace and broad implementation foundation; **very high** scope across architecture, packages, safety, and product surfaces. | OpenAI GPT-6 Luna | High | Needed to reconcile many requirements and boundaries in an initial end-to-end design. | Repository initialization; [validation ledger](./04-validation-ledger.md) records later verification, not a test result for this individual commit. |
| 2 | Complete remaining implementation scope, including bounded parsing and source graph foundations; **high**. | OpenAI GPT-6 Luna | High | Parser/runtime integration and deterministic graph construction span package boundaries and security constraints. | Commit #1; later parser and analysis validation is indexed in the [validation ledger](./04-validation-ledger.md). |
| 3 | Continue the existing repository and correct graph evidence retention; **high**. | OpenAI GPT-6 Luna | High | Required tracing evidence through extraction, graph construction, and reporting. | Commit #2; see commit review and later validation references in the [timeline](./02-session-timeline.md). |
| 4 | Implement local Git analysis; **high**. | OpenAI GPT-6 Luna | High | Immutable object access, bounded input handling, CLI wiring, and no-checkout constraints interact. | Commit #3; see [commit review](./09-commit-history-and-implementation-summaries.md). |
| 5 | Establish the evidence-pack baseline alongside product work; **medium**. | OpenAI GPT-6 Luna | Medium | Primarily documentation organization and provenance, with engineering context already established. | Commit #4; evidence-pack history in [commit review](./09-commit-history-and-implementation-summaries.md). |
| 6 | Add bounded OpenAPI compatibility findings; **high**. | OpenAI GPT-6 Luna | High | Contract semantics, finding identity, tests, reports, and shipped Action output must agree. | Commit #5; see OpenAPI and integration evidence in the [validation ledger](./04-validation-ledger.md). |
| 7 | Add source-backed candidate-test associations; **high**. | OpenAI GPT-6 Luna | High | Requires conservative source evidence and careful distinction between recommendations and executed tests. | Commit #6; see [commit review](./09-commit-history-and-implementation-summaries.md) and validation ledger. |
| 8 | Expand OpenAPI consumer mapping and compatibility checks; **high**. | OpenAI GPT-6 Luna | High | Cross-links API operations to source consumers while preserving uncertainty and deterministic reporting. | Commit #7; see [commit review](./09-commit-history-and-implementation-summaries.md). |
| 9 | Add bounded LCOV/JaCoCo ingestion; **high**. | OpenAI GPT-6 Luna | High | Revision qualification, coverage interpretation, report disclosure, and tests must remain aligned. | Commit #8; see coverage notes in the [commit review](./09-commit-history-and-implementation-summaries.md). |
| 10 | Define the LLD and informational deployment plan; **high**. | OpenAI GPT-6 Luna | High | A broad specification needed consistency across product boundaries, architecture, validation, and governance. | Commit #9; LLD is source of truth; deployment plan is informational. |
| 11 | Continue broad implementation in the existing workspace; **very high**. | OpenAI GPT-6 Luna | High | Large integration/closeout scope across browser, engine, CLI, Action, acceptance criteria, and security. | Commit #10; later local verification is in the [validation ledger](./04-validation-ledger.md). |
| 12 | Improve the frontend review experience; **medium-high**. | OpenAI GPT-6 Luna | High | UI changes touched multiple surfaces and needed consistency with evidence and graph behavior. | Commit #11; see UI history and later E2E evidence in the [commit review](./09-commit-history-and-implementation-summaries.md) and validation ledger. |
| 13 | Correct CI setup and update history evidence; **medium**. | OpenAI GPT-6 Luna | Medium | Focused workflow ordering and evidence refresh, with hosted-run limitations requiring precise qualification. | Commit #12; validation boundary is described in the [validation ledger](./04-validation-ledger.md). |
| 14 | Add ownership, licensing, and branding; **low-medium**. | OpenAI GPT-6 Luna | Low | A bounded UI/documentation change with a clearly stated request and reviewable files. | Commit #13; see [commit review](./09-commit-history-and-implementation-summaries.md). |
| 15 | Resolve a focused UI test failure; **medium**. | OpenAI GPT-6 Luna | Medium | Needed to inspect test assumptions and preserve the intended graph projection contract. | Commit #14; subsequent aggregate test results appear in the [validation ledger](./04-validation-ledger.md). |
| 16 | Improve test reliability; **medium**. | OpenAI GPT-6 Luna | Medium | Multiple test/environment issues, but changes were localized and acceptance behavior explicit. | Commit #15; see [commit review](./09-commit-history-and-implementation-summaries.md). |
| 17 | Resolve CI runner compatibility; **medium**. | OpenAI GPT-6 Luna | Medium | A narrow runner pin and compatibility explanation, with workflow context to preserve. | Commit #16; hosted CI after the recorded run is not inferred. |
| 18 | Correct frontend E2E interaction assumptions; **medium**. | OpenAI GPT-6 Luna | Medium | Focused test interaction repair requiring clear state assertions, not broad architecture work. | Commit #17; aggregate E2E validation is in the [validation ledger](./04-validation-ledger.md). |
| 19 | Fix browser autocomplete behavior; **low-medium**. | OpenAI GPT-6 Luna | Medium | Small UI behavior and corresponding test assertions with limited integration surface. | Commit #18; see [commit review](./09-commit-history-and-implementation-summaries.md). |
| 20 | Fix responsive layout defects; **medium**. | OpenAI GPT-6 Luna | Medium | Several layout surfaces and mobile E2E assertions needed coordinated adjustment. | Commit #19; browser E2E result is summarized in the [validation ledger](./04-validation-ledger.md). |
| 21 | Refresh evidence for recent commits; **low-medium**. | OpenAI GPT-6 Luna | Low | Primarily read-only history review and documentation refresh with a constrained evidence boundary. | Commit #20; this is distinct from later evidence-pack updates and validation summaries. |

Complexity labels are qualitative summaries derived from archived prompt scope and the associated patch, not telemetry fields or measured scores.

## Section C — Reasoning-effort decisions

High effort appears on the first completed response for Prompts 1–4, 6–12. Those tasks combine multiple requirements, package boundaries, or semantic/security constraints. High effort was appropriate for holding those constraints together while shaping implementations such as bounded parsing, provenance-preserving graph edges, immutable Git access, contract analysis, and broad integration work.

Medium effort appears for Prompts 5 and 13, 15–20. These requests were narrower than the foundational implementation, but several still involved debugging, test assumptions, CI configuration, or UI behavior across more than one artifact. Medium effort reflects that nontrivial but localized scope.

Low effort appears for Prompts 14 and 21. The associated work was comparatively bounded: branding/licensing changes and a history/evidence refresh. These classifications describe the recorded setting and a rationale inferred from task scope; they do not establish that lower effort was faster or equally effective.

## Section D — Adaptive changes

The export records the session-start `reasoning_effort` and each completed response’s `model_reasoning_effort`. The matrix uses the first completed response as requested; later completions show that effort could change during a session. The following sessions have at least one completed-response effort different from the first completed response:

| Prompt/session | Session-start setting | Completed-response sequence | Observation |
|---:|---|---|---|
| 1 | High | High, High, High, Medium, Medium, High, Medium | Effort changed between later responses. |
| 2 | High | High, High, High, Medium, Medium, Medium, Medium | Later responses used Medium. |
| 3 | High | High, High, High, Medium | Later response used Medium. |
| 4 | High | High, High, Medium, Medium | Later responses used Medium. |
| 6 | High | High, High, Medium | Later response used Medium. |
| 7 | Medium | High, Medium | The first completed response was High despite the Medium session-start setting. |
| 9 | High | High, High, High, Medium, Medium | Later responses used Medium. |
| 10 | High | High, High, High, High, High, Medium, Medium, Medium | Later responses used Medium. |
| 11 | High | High, High, High, High, Medium, Medium | Later responses used Medium. |
| 12 | High | High, High, High, High, High | No completed-response change recorded; session has three user-prompt events. |
| 13 | Medium | Medium, Medium, Light, Medium | One response used Light, then returned to Medium. |

For the other sessions, all completed responses match the initial completed-response effort: Prompt 5 Medium; Prompt 8 High; Prompt 14 Low; Prompts 15–20 Medium; and Prompt 21 Low. No model change is recorded: all conversation starts and completed responses identify `gpt-6-luna`. These are telemetry observations, not inferred causes or explanations for why a live adjustment was made.

## Section E — Quality and efficiency

- **Implementation correctness:** The commit history establishes the changes made; the validation ledger establishes the aggregate local checks and browser/CLI comparisons that were actually recorded. The three public-PR parity cases include `COMPLETE`, `PARTIAL`, and `INSUFFICIENT` outcomes, with normalized browser and CLI reports matching for each. This demonstrates parity for those cases, not universal correctness.
- **Correction iterations:** Commits and prompt records show successive implementation and repair work, including test expectation updates, test isolation changes, runner compatibility, E2E interaction assertions, autocomplete behavior, and responsive layout. The evidence supports those iterations; it does not provide a defensible aggregate “number of corrections caused by model choice.”
- **Test outcomes:** The validation ledger records `pnpm verify` (including 291 tests), `pnpm build`, and 14/14 Chromium E2E tests passing on 18 December 2026. Those are workspace-level results at that snapshot, not per-prompt outcomes. The earlier sandboxed E2E shutdown issue and its clean rerun are also described there.
- **Time and resource efficiency:** The export includes event durations and token counters for responses, but the available records do not establish comparable task-level baselines, total human time, or causal efficiency. No speed or cost benefit is claimed.

## Section F — Validation

| Important task group | Implementation commit(s) | Validation evidence |
|---|---|---|
| Workspace, parser, graph, and local Git foundations | Initialization, #1–#3 | Commit patches and prompt mapping in [commit history](./09-commit-history-and-implementation-summaries.md); aggregate verification is in [validation ledger](./04-validation-ledger.md). |
| OpenAPI, candidate tests, coverage, and LLD | #5–#9 | Commit review plus later workspace verification in [validation ledger](./04-validation-ledger.md); no per-prompt test attribution is asserted. |
| Broad integrated implementation | #10 | Commit review and 18 December local `verify`, build, E2E, and parity evidence in [validation ledger](./04-validation-ledger.md). |
| UI, tests, CI, and responsive behavior | #11–#19 | Commit-level patch descriptions in [commit history](./09-commit-history-and-implementation-summaries.md); aggregate E2E and verification outcomes in [validation ledger](./04-validation-ledger.md). |
| History/evidence refresh | #20 | Documentation-only commit review; this telemetry-backed update has its own JSONL, structural/hash checks, and manifest entry. |

The raw export is [included here](./evidence/opentelemetry_changetrace.jsonl). It contains 21 conversation starts, 23 user-prompt events, and response/tool telemetry. The JSONL confirms recorded session/model/effort metadata and activity; the archived prompts and Git patches establish task context and implementation changes; the validation ledger establishes reported checks. No source of evidence is used to claim more than it records.

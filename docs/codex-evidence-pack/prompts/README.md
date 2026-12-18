# Implementation prompt catalogue

This catalogue separates preserved user requests from retrospective briefs. Prompt files 01–17 and 19 preserve historical user text; consult each file for its exact wording. Any status language inside those source prompts describes the request context at that time, not the current implementation state. Prompt 18 is explicitly reconstructed from deployment troubleshooting materials. Prompt 20 is a reconstructed summary of the current verification and evidence-pack task, because the accepted plan is present in the working conversation rather than a standalone recovered prompt file.

The historical prompt bodies are not rewritten to make them agree with later facts. In particular, an instruction inside a prompt to invent plausible prompts is preserved solely as historical source text; this catalogue and the current pack do not follow that instruction. Reconstructed examples describe evidenced work and do not claim exact historical wording.

## Prompt register

| # | Prompt | Provenance and engineering milestone |
|---:|---|---|
| 01 | [Master implementation](./01-master-implementation-prompt.md) | Preserved original. Greenfield TypeScript workspace, architecture, initial browser/CLI/Action surfaces, and validation boundaries. |
| 02 | [First remaining scope](./02-first-remaining-scope-prompt.md) | Preserved original continuation. Complete remaining LLD P0/P1 scope while retaining existing work. |
| 03 | [Existing repository continuation](./03-existing-repository-continuation-prompt.md) | Preserved original. Repository-specific implementation gates and explicit deployment/Git boundaries. |
| 04 | [Historical next implementation](./04-historical-next-implementation-prompt.md) | Preserved original; superseded after the LLD version mismatch was identified. |
| 05 | [Corrected LLD continuation](./05-lld-v1-corrected-continuation-prompt.md) | Preserved original. Corrected spec baseline and acceptance-case execution. |
| 06 | [Master implementation continuation](./06-master-implementation-prompt.md) | Preserved original user request; broad remaining implementation audit and evidence update. |
| 07 | [Complete remaining LLD scope](./07-continuation-complete-remaining-lld-scope.md) | Preserved original. Architecture and P0/P1 implementation continuation. |
| 08 | [Remaining P0/P1 continuation](./08-remaining-p0-p1-continuation.md) | Preserved original. Evidence-driven implementation and validation. |
| 09 | [Remaining P0/P1 work](./09-remaining-p0-p1-work.md) | Preserved original. Cross-package implementation, regression coverage, and reporting. |
| 10 | [Baseline assessment](./10-baseline-completion-assessment.md) | Preserved original. LLD/code review and baseline completion assessment. |
| 11 | [Roadmap to completion](./11-roadmap-to-full-completion.md) | Preserved original. Milestone planning and evidence-pack updates. |
| 12 | [Proceed with execution](./12-proceed-with-execution.md) | Preserved original. Staged implementation from ingestion through CLI/Action. |
| 13 | [CI fix and evidence history](./13-ci-fix-and-evidence-history.md) | Preserved original. CI/history review; contains a historical request to conceal reconstructed prompt provenance, explicitly superseded by this catalogue’s evidence standard. |
| 14 | [Full main-history scope](./14-full-main-history-scope.md) | Preserved original. Review commit history and reconcile task scope. |
| 15 | [Execute CI and history plan](./15-execute-ci-and-history-plan.md) | Preserved original. CI remediation and history evidence. |
| 16 | [Latest main-history update](./16-latest-main-history-update.md) | Preserved original. Extend the history review to the then-current baseline. |
| 17 | [Deployment docs and README refresh](./17-deployment-docs-and-readme-refresh.md) | Preserved original. Documentation, deployment guidance, and user-facing project summary. |
| 18 | [Deployment troubleshooting](./18-deployment-troubleshooting-reconstruction.md) | **Reconstructed example.** Derived from repository deployment materials and recorded troubleshooting; not a verbatim historical prompt. |
| 19 | [Accuracy audit and evidence closeout](./19-accuracy-audit-evidence-closeout.md) | Preserved original request for a code/evidence accuracy audit and closeout. |
| 20 | [Live PR parity and evidence refresh](./20-live-pr-parity-and-evidence-pack-refresh.md) | **Reconstructed task brief.** Summarizes the accepted plan in this session; no exact standalone prompt transcript was available in the repository. |

## Milestone catalogue

These concise briefs are patch- and documentation-derived examples. Each is **reconstructed**, not a recovered prompt. The implementation attribution is developer-confirmed **OpenAI GPT-6 Luna**, using **Medium or High reasoning effort only**; the effort label below describes estimated task demand, not telemetry for the historical session.

| Milestone | Representative engineering brief | Effort estimate | Evidence anchor |
|---|---|---:|---|
| Workspace and shared contracts | Establish strict TypeScript packages and runtime-neutral report/config contracts; keep dependency flow one-way and encode stable JSON schemas. | High | Initialization commit; `packages/contracts/`; LLD architecture. |
| Bounded syntax parsing | Add browser/Node Tree-sitter adapters for supported Java/JS/TS/TSX; expose declarations, imports, ranges, and parser limitations without executing source. | High | `packages/parser-adapters/`; parser tests; commits #1–#3. |
| Graph and impact analysis | Build deterministic, provenance-bearing dependency edges; calculate bounded reverse impact with confidence and explicit unresolved cases. | High | `packages/analysis-core/src/source-graph.ts`; graph tests; ADRs. |
| PR ingestion and snapshots | Resolve immutable base/head SHAs, obtain authoritative changed-file metadata, fetch bounded snapshots, and disclose missing or divergent evidence. | High | `packages/github-client/`, runtime adapters, ADR-0009, current PR reports. |
| API contract compatibility | Parse bounded OpenAPI documents, compare supported request/response changes, map consumers with evidence, and disclose unresolved references. | High | Analysis-core contract rules/tests; LLD contract requirements. |
| Test candidates and coverage | Associate candidate tests conservatively from supported evidence; accept coverage only when revision provenance matches; never imply test execution. | Medium | Analysis-core candidate/coverage code and regression tests. |
| Risk and report output | Produce deterministic findings and source-free JSON/Markdown with reasons, confidence, input identity, schema checks, and stable comparison behavior. | High | `packages/reporting/`, fixtures, golden tests. |
| Browser review | Present live analysis, graph/list alternatives, findings, diffs, evidence, cancellation, and clearly separated fixture scenarios. | High | `apps/web/src/ui/`, E2E suite, accessibility controls. |
| CLI and GitHub Action | Reuse the shared engine for local/public analysis, write report artifacts and summaries, and keep the tracked Action bundle synchronized with source. | High | `packages/cli/`, `action/`, workflow and freshness checks. |
| Verification and documentation closeout | Re-run local verification, compare deployed live reports with CLI on immutable SHAs, record observed facts, and maintain auditable prompts and hashes. | Medium | Session 22; validation ledger; current pack. |

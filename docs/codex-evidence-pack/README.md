# ChangeTrace — Codex Evidence Pack

**Project:** ChangeTrace — PR impact workbench  
**Repository:** https://github.com/Debarshi-Gupta/change-trace  
**Evidence period:** 5–6 December 2026 (Asia/Kolkata; based on the conversation records supplied by the participant)  
**Pack status:** Interim / implementation in progress  
**Model and reasoning effort:** GPT 6 Luna, High mode (**participant-reported; not independently verified from Codex telemetry**)  

## Purpose

This pack records how Codex was directed to implement ChangeTrace, what implementation decisions Codex explicitly reported, what validation it reported, what remains unverified, and how the implementation evolved across continuation tasks. It is designed to be committed under `docs/codex-evidence-pack/` or another clearly linked repository path.

This is a **recommended participant evidence bundle**, not an official GeeksforGeeks/OpenAI Evidence Pack template. The public [Build with Codex page](https://www.geeksforgeeks.org/build-with-codex) describes building a real project through deployment and leaving with a repository judges can inspect, but the public page does not specify a formal Evidence Pack schema. The participant's submission context identifies an Evidence Pack link; the exact required contents should still be checked in the actual participant portal or invitation.

## Contents

| Path | Purpose |
|---|---|
| `01-project-context.md` | Project purpose, source-of-truth documents, baseline and model metadata |
| `02-session-timeline.md` | Chronological account of prompts, Codex passes and observed progress |
| `03-decision-log.md` | Observable Codex decision rationale and engineering trade-offs |
| `04-validation-ledger.md` | Validation commands/results as reported, including failures and unknowns |
| `05-requirement-and-progress-status.md` | LLD requirement coverage, acceptance status and progress history |
| `06-integrity-and-provenance.md` | Source document hashes, prompt provenance, transcript limitations and Git-state notes |
| `07-limitations-and-next-steps.md` | Remaining work, release blockers and evidence still required |
| `08-references.md` | Official contest and Codex workflow references consulted |
| `prompts/` | Verbatim implementation/continuation prompts captured for the Codex workstream |
| `session-records/` | Codex response excerpts and progress records supplied by the participant |
| `MANIFEST.sha256` | SHA-256 integrity list for pack files (generated after content creation) |

## Read this first: evidence quality labels

- **Participant-provided:** copied from the participant's messages or stated model/session metadata.
- **Codex-reported:** stated by Codex in a response or progress update; not independently proven by this pack.
- **Repository-observed:** visible in the public repository at the time it was inspected. This may lag behind uncommitted local work.
- **Verified document fact:** directly checked against the selected LLD or deployment plan bytes and hash.
- **Not independently verified:** no raw command log, CI run link, screenshot, or machine telemetry was supplied to corroborate the claim.
- **Pending:** not completed or not shown to have passed.

The same fact can have different evidence status. For example, a test count can be Codex-reported without being independently verified by a retained CI artifact.

## Important honesty boundary: Codex reasoning

This pack records **observable decision rationale** from Codex's explanations and implementation choices: the problem considered, selected approach, alternatives avoided where stated, safety constraints, and the validation evidence it cited. It does not claim to reproduce hidden chain-of-thought, private internal reasoning traces, or unprovided telemetry. Private reasoning is neither necessary nor appropriate evidence; concise decision records and reproducible artifacts are the audit trail.

## Current status at pack creation

The last complete Codex audit supplied by the participant reported **21/65 acceptance cases Pass, 16 Partial, 28 Unverified**, and roughly **40% P0/P1 implementation completion**. A subsequent continuation added local Git CLI and opt-in IndexedDB report-cache work; targeted checks passed, but the session ended after a test-harness timeout fix and a serial rerun had been started. Therefore, the 40% figure is the last complete audit baseline, **not a fresh percentage after the latest local Git/cache changes**. The current working-tree state and final post-rerun test status need a new local audit.

No deployment, publication, commit, push, tag, PR or release is evidenced as having occurred during the recorded sessions. The latest continuation was cut off by the Codex usage limit before a final consolidated report was produced.

## How to keep this pack current

For each future Codex session, append a dated session record with: prompt filename/hash; model and reasoning effort as displayed by the client; starting Git commit and `git status`; task objective; files changed; explicit decisions; exact commands; pass/fail outputs; screenshots/CI links where available; end Git status; remaining issues. Do not overwrite earlier session records—add a new one and update the index/status snapshot.

## Latest local audit correction — 6 December 2026

Session Record 07 is the latest full acceptance audit. It started from clean HEAD `00f6c86721d32f22f922176a4258522e9b69e65e`, and records 39 Pass, 14 Partial, 12 Unverified CT cases (60.0% strict pass), 83 workspace tests, and 3 Chromium E2E tests. Session Record 08 started from clean HEAD `5205def707092b5dd757e70d1827212b56c2b3b1`; strict CT status remains unchanged because no acceptance suite ran. The pinned Node 24 lint, typecheck and build passed, including Worker dry-run and regenerated Action bundle. Coverage revision gating, explicit UNKNOWN graph edges, selectable live edge evidence, and a bounded ephemeral PR-hunk viewer were implemented. Tests, E2E, live PR, and Action parity were not run. P0/P1 remains incomplete; no commit, push, deploy or publish occurred.

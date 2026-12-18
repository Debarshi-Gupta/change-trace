# Prompt 20 — Live PR parity and evidence-pack refresh

**Classification:** Reconstructed task brief, derived from the accepted verification plan in the current conversation. The exact plan text is not copied here as a verbatim prompt transcript.

**Model attribution:** OpenAI GPT-6 Luna; Medium or High reasoning effort only, per developer confirmation. This task-level record does not claim raw telemetry.

## Reconstructed brief

Verify the research findings against the current ChangeTrace source and repository evidence. Check the three named public PRs in the deployed browser using immutable base/head SHAs, then run the same cases through the CLI and compare canonical reports. Confirm that live-analysis errors cannot be replaced by precomputed samples. Investigate the Playwright shutdown behavior and make code changes only if a reproducible product defect warrants them; run the requested local verification and record actual outcomes.

Rebuild the evidence pack as a coherent contest submission: reconcile it with current source and commit history, correct model attribution, distinguish preserved original prompts from reconstructed examples, describe real engineering milestones with source/history anchors, remove stale duplicate status, and regenerate the integrity manifest. Do not claim hosted CI, hosted Action, deployment, accessibility review, or any other event unless it was observed and completed. Do not trigger deployment, push, or hosted workflows without separate authorization.

## Evidence delivered

The completed work is documented in Session Record 22 and the validation ledger. Three deployed-browser reports were compared with CLI JSON after the project’s canonical normalization and matched byte-for-byte; all three immutable input pairs and hashes are recorded. Local verification, build, and clean E2E outcomes are recorded there as well.

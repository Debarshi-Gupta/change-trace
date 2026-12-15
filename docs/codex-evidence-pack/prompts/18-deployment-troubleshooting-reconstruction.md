# Prompt 18 — Deployment troubleshooting brief (reconstructed)

## Provenance label

This is a **reconstructed task brief**, not a verbatim historical prompt. It summarizes the deployment facts and troubleshooting context provided by the participant in the conversation: Cloudflare Pages/Worker deployment notes, the production error screenshot, the build and Wrangler upload commands, and later `wrangler whoami` / `wrangler pages project list` output. Exact original prompt wording is not available in the prompt archive.

## Reconstructed task brief

> Diagnose why the deployed ChangeTrace frontend displays “The snapshot could not be downloaded” for a public pull request. Compare the production Pages origin, the configured archive Worker URL, and the Worker CORS allowlist. Review the supplied frontend build and Wrangler deployment output, verify the existing Cloudflare Pages project identity rather than assuming its hostname is its project name, and provide safe, reproducible commands to align Worker deployment, Vite configuration and Pages deployment. Check the live site and Worker health without changing cloud resources unless deployment has been explicitly requested. Document the resulting deployment shape, exact endpoints, limitations and smoke checks in the repository.

## Basis and confidence

- **Basis:** Participant-provided deployment checklist and command transcript; screenshot showing the archive-download error; later Wrangler account identity and Pages project list showing project `changetrace` with domain `changetrace-3ws.pages.dev`; repository Worker config; read-only production endpoint, bundle and CORS checks on 15 December 2026.
- **Confidence:** High for the observed project-name/domain mismatch and the need to align Vite Worker URL with the allowlisted production origin. The screenshot itself does not independently prove which of those conditions caused the earlier error; both were checked against the supplied deployment state.
- **Model attribution:** GPT 6 Luna, participant-specified; not independently verified from telemetry.
- **Reasoning effort:** High, retrospective estimate for cross-checking frontend build-time configuration, Pages project identity, Worker CORS and health; not execution telemetry.
- **Boundary:** This reconstruction does not represent the actual original prompt, a private reasoning transcript, or authorization to repeat a deployment.

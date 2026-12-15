# Session Record 20 — deployment documentation and README refresh

**Date:** 15 December 2026 (Asia/Kolkata)  
**Exact prompt:** [`prompts/17-deployment-docs-and-readme-refresh.md`](../prompts/17-deployment-docs-and-readme-refresh.md)  
**Related retrospective deployment task brief:** [`prompts/18-deployment-troubleshooting-reconstruction.md`](../prompts/18-deployment-troubleshooting-reconstruction.md)  
**Model attribution:** GPT 6 Luna, participant-specified; not telemetry-confirmed.  
**Reasoning effort:** High, retrospective estimate; no session telemetry was available.

## Objective and starting state

Refresh the root README with recent, qualified product status and an engaging navigation/demo path; write an actionable deployment guide with links; update the evidence pack with deployment provenance and prompt information. Starting branch was `main`, HEAD `8c39abe2370ba75df724b410f7e966d244130422` (Commit #20, 15 Dec). Starting tracked user change: `apps/archive-worker/wrangler.jsonc` had the production Pages allowlist origins. `.pnpm-store/` was untracked local cache and remains excluded. No deployment, cloud setting, commit, push, release, or package publication was performed in this documentation session.

## Patch review and implementation choices

- Root `README.md` was replaced with a navigable product overview: CI/live-demo/language/license badges, direct links, a precomputed sample path, Mermaid architecture, disclosure accordions, supported language scope, local setup, CLI/Action examples, current deployment endpoints, latest available completion measures, known verification limits and license/attribution.
- `docs/deployment-guide.md` documents the static Pages + archive Worker split, live addresses, account/toolchain prerequisites, exact Windows PowerShell commands, correct Pages project-name/domain mapping, Vite build-time configuration, Worker CORS allowlist, usage links, health/CORS/live-PR checks, troubleshooting and rollback. It distinguishes the Worker from an analysis backend and separates completed endpoint checks from unperformed end-to-end verification.
- `docs/implementation-status.md`, `docs/implementation-plan.md`, and `docs/remediation-plan.md` now add a dated deployment note. They retain the 13 Dec audit score and mark full smoke/Stage 10 tasks pending rather than treating endpoint reachability as complete production verification.
- `prompts/17` preserves the current user prompt text. `prompts/18` supplies a clearly labelled reconstructed task brief from the participant's deployment notes and terminal output. Model attribution and estimated reasoning effort are stated as participant-specified/retrospective rather than execution telemetry. No prompt is passed off as verbatim if not stored exactly.
- The sample report was opened in the live site and confirmed to identify itself as synthetic precomputed data. A candidate screenshot included personal browser chrome/bookmarks; it was removed and omitted from the docs.
- Commit #20 was read-only inspected. Its patch changed evidence-pack records only and took the history snapshot through Commit #19. This session extends the patch-history index with #20 and updates the current snapshot to its actual HEAD.

## Decisions and rationale

1. Use the existing Pages project identifier `changetrace`, not the domain `changetrace-3ws.pages.dev`; the participant's `wrangler pages project list` explicitly displays the name/domain pair and Wrangler rejected the domain as the project name.
2. Keep Pages as static hosting and the Worker as the bounded archive stream proxy. The engine remains browser-local; the word “backend” is not used to imply server-side source analysis or retention.
3. Record the owner's statement that the setup uses Cloudflare Free without payment details, while linking to current provider limits and avoiding a perpetual zero-cost promise.
4. Show completion figures from the last full audit (13 Dec) with their date and qualifications. A documentation refresh does not rerun the audit or earn a status increase.
5. Link to the synthetic sample for exploration, not as proof of live analysis. Production root, bundle, Worker health and an allowed-origin preflight were observed; full PR analysis, account billing state and hosted CI remain unverified here.
6. Keep a local screenshot out of the repo because it exposed unrelated profile/bookmark details. README interaction is provided with badges, links, accordions and Mermaid instead.

## Validation evidence

| Check | Result | Limit |
|---|---|---|
| `https://changetrace-3ws.pages.dev/` | HTTP 200 in read-only request | Reachability only; no full browser cross-route sweep |
| Deployed frontend JavaScript | Contains `https://changetrace-archive.debarshigupta47.workers.dev`; no `YOUR-WORKER-URL` placeholder found | Confirms compiled endpoint string, not successful archive download |
| Worker `/health` | HTTP 200; `{"status":"ok","version":"0.1.0"}` | Does not validate archive streaming |
| CORS OPTIONS from production Pages origin | HTTP 204; exact allowed origin returned | Does not test disallowed origin or full browser PR analysis |
| Hosted sample report | Visible `PRECOMPUTED SAMPLE` and synthetic-data disclosure confirmed | Fixture UI only; not live analysis |
| README links, runbook commands and project identity | Reviewed against repository config, supplied Wrangler output and provider docs | No deployment command was run |
| Relative Markdown links in updated README/runbooks/status docs | Pass across five edited documents | Target-existence check only; remote links are not checked automatically. |
| `git diff --check` | Pass after removing a trailing blank line (exit 0) | Git emitted informational LF-to-CRLF advisories for tracked files; no whitespace errors remain. |
| Evidence JSON / pack manifest | JSON parses; manifest regenerated and recomputed for integrity | Manifest covers pack files only; `.pnpm-store/` is excluded. |
| Unit/E2E/build/package scripts | Not run | Documentation-only request; no result inferred |

Provider links consulted: Cloudflare [Workers Free pricing/limits](https://developers.cloudflare.com/workers/platform/pricing/), [Workers limits](https://developers.cloudflare.com/workers/platform/limits/), [Pages limits](https://developers.cloudflare.com/pages/platform/limits/), [Pages Direct Upload](https://developers.cloudflare.com/pages/get-started/direct-upload/) and [Wrangler Pages commands](https://developers.cloudflare.com/workers/wrangler/commands/pages/). Provider claims can change; page links are preferred over freezing quota claims into an unverified promise.

## End state

Working changes: root `README.md`, new `docs/deployment-guide.md`, current evidence-pack index/logs and new prompt/session records. User's `apps/archive-worker/wrangler.jsonc` change is preserved. `.pnpm-store/` is not included in the evidence manifest. Product completion numbers are unchanged. The updated pack manifest is regenerated and verified after edits. No package scripts, tests, builds, deploys or remote Git operations were run.

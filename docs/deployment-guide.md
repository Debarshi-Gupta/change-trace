# ChangeTrace deployment guide

This runbook describes the current, manually managed deployment of the ChangeTrace web app and archive Worker. It is written for the existing Cloudflare account and Pages project. It does not configure Git-based auto-deploys, a custom domain, or a hosted analysis service.

> **Deployment shape:** Cloudflare Pages serves the static frontend. A Cloudflare Worker safely streams public GitHub repository archives to the browser. The shared TypeScript engine performs analysis locally in the browser Web Worker (or in the CLI/Action runtime). The Worker is not an analysis backend and does not retain source archives.

## Live services

| Service | Address / identity | Purpose and current state |
|---|---|---|
| Pages project | Project name `changetrace`; production domain [changetrace-3ws.pages.dev](https://changetrace-3ws.pages.dev/) | Static frontend. Project name and domain differ; use `changetrace` in Wrangler's `--project-name` flag. |
| Archive Worker | Name `changetrace-archive`; [health endpoint](https://changetrace-archive.debarshigupta47.workers.dev/health) | Streams constrained public GitHub archives. Health returned `{"status":"ok","version":"0.1.0"}` in the 15 Dec 2026 check. |
| Sample | [Synthetic sample report](https://changetrace-3ws.pages.dev/sample/orders-contract) | Precomputed demonstration; not a live analysis. |
| Account subdomain | `debarshigupta47.workers.dev` | Hosts the Worker under the account's Workers.dev subdomain. |

The Pages root returned HTTP 200 during the read-only verification on 15 Dec 2026. The served frontend JavaScript included `https://changetrace-archive.debarshigupta47.workers.dev` and not the `YOUR-WORKER-URL` placeholder. CORS preflight from the production Pages origin returned 204 with that origin allowed. These checks confirm service reachability/configuration only; a full live PR download and analysis was not exercised in that verification.

## Cost and account prerequisites

The owner reports creating the Cloudflare account, authenticating Wrangler and deploying these two services on the Free plan without adding payment details. Cloudflare's Workers product page advertises getting started for free with no credit card; current free limits and plan terms are documented by Cloudflare at [Workers pricing](https://developers.cloudflare.com/workers/platform/pricing/), [Workers limits](https://developers.cloudflare.com/workers/platform/limits/), and [Pages limits](https://developers.cloudflare.com/pages/platform/limits/). Review those live terms and the account dashboard before future releases because quotas and eligibility can change.

This deployment uses only static Pages hosting and a small Worker. It does not require a database, R2, a paid domain, Pages Functions, queues, paid compute or an LLM API. Do not select paid add-ons or upgrade the account if preserving the no-payment-method requirement. A provider can change its onboarding or plan policy; stop if the dashboard requires payment details for a new resource rather than entering them.

## Repository and toolchain

- Repository: [Debarshi-Gupta/change-trace](https://github.com/Debarshi-Gupta/change-trace)
- Local checkout used by the owner: `D:\change-trace`
- Node.js: `>=24 <25`
- pnpm: exactly `10.34.9` (`package.json` `packageManager`)
- Pages build output: `apps/web/dist`
- Worker configuration: [`apps/archive-worker/wrangler.jsonc`](../apps/archive-worker/wrangler.jsonc)
- Deployment architecture and limits: [free deployment plan](changetrace-free-deployment-plan.md)

Cloudflare documentation: [Dashboard](https://dash.cloudflare.com/), [Wrangler installation and commands](https://developers.cloudflare.com/workers/wrangler/install-and-update/), [Pages Direct Upload](https://developers.cloudflare.com/pages/get-started/direct-upload/), [Pages deploy command](https://developers.cloudflare.com/workers/wrangler/commands/pages/), [Pages project list command](https://developers.cloudflare.com/workers/wrangler/commands/pages/), [Pages rollback](https://developers.cloudflare.com/pages/configuration/rollbacks/), and [Worker rollback](https://developers.cloudflare.com/workers/versions-and-deployments/rollbacks/).

## One-time setup

In PowerShell, from the repository root:

```powershell
Set-Location D:\change-trace
corepack enable
pnpm install --frozen-lockfile
```

Authenticate Wrangler through the browser OAuth flow. This is an interactive account authorization step; use the Cloudflare account that owns the Worker and Pages project:

```powershell
pnpm --filter @changetrace/archive-worker exec wrangler login
pnpm --filter @changetrace/archive-worker exec wrangler whoami
pnpm --filter @changetrace/archive-worker exec wrangler pages project list
```

Confirm the account is the expected one and the project list shows **Project Name `changetrace`** with domain `changetrace-3ws.pages.dev`. Do not use the domain as the project name. In this account, `changetrace-3ws` is the Pages hostname suffix, not the Wrangler project identifier.

## Deploy or update the Archive Worker

The Worker allowlist is in `apps/archive-worker/wrangler.jsonc`. Production Pages origins currently allowed are:

- `https://changetrace-3ws.pages.dev`
- `https://0c90cd65.changetrace-3ws.pages.dev` (the deployment-specific URL recorded by the owner)

Add an origin only when it is an intended deployment and remove obsolete preview origins deliberately. The Worker also sets `MAX_ARCHIVE_BYTES=15728640` and `MAX_REDIRECTS=3`; retain the limits unless the Worker implementation and security tests are changed intentionally.

Build, run the Worker package checks, and deploy:

```powershell
Set-Location D:\change-trace
pnpm --filter @changetrace/archive-worker build
pnpm --filter @changetrace/archive-worker test
pnpm --filter @changetrace/archive-worker exec wrangler deploy
```

Verify the health route:

```powershell
Invoke-WebRequest -Uri "https://changetrace-archive.debarshigupta47.workers.dev/health"
```

The expected response body is `{"status":"ok","version":"0.1.0"}`. Also check a CORS preflight using the production origin and validate a successful public archive stream through the browser before considering live analysis verified.

## Build and deploy the frontend

Set the public Vite environment variable in the same PowerShell session used to build. It is compiled into the static bundle, so rebuild after changing the URL:

```powershell
Set-Location D:\change-trace
$env:VITE_ARCHIVE_PROXY_URL = "https://changetrace-archive.debarshigupta47.workers.dev"
pnpm build:web
$dist = (Resolve-Path ".\apps\web\dist").Path
pnpm --filter @changetrace/archive-worker exec wrangler pages deploy "$dist" --project-name changetrace --branch main
```

Use the absolute `$dist` path and the existing project name `changetrace`. Wrangler may print a warning that it found `apps/archive-worker/wrangler.jsonc` without a Pages `pages_build_output_dir`; this file configures the Worker, not Pages. For this direct Pages upload, Wrangler reports that it ignores that Worker configuration and proceeds with the prebuilt `dist` directory. Verify that the command creates a deployment under the existing Pages project rather than answering a prompt to create another project.

Owner-reported issue and correction: using `--project-name changetrace-3ws` returned “project does not exist” even though the domain was reachable. `wrangler pages project list` showed the project identifier `changetrace` and its domain `changetrace-3ws.pages.dev`; changing the flag to `--project-name changetrace` matches Wrangler's project identifier.

The `VITE_ARCHIVE_PROXY_URL` value is not a secret. Never put a Cloudflare API token in a Vite variable or frontend asset. Wrangler OAuth credentials are managed on the local machine; do not commit them.

## Post-deployment smoke checks

1. Open [the production site](https://changetrace-3ws.pages.dev/) and confirm the latest build loads without missing JS, CSS or WASM assets.
2. Open the [sample report](https://changetrace-3ws.pages.dev/sample/orders-contract). Confirm its precomputed/synthetic label remains visible.
3. Open the [Worker health endpoint](https://changetrace-archive.debarshigupta47.workers.dev/health) and confirm `status: ok`.
4. From browser developer tools or `curl.exe`, send an OPTIONS request with `Origin: https://changetrace-3ws.pages.dev`; expect an allowed CORS response for that exact origin. A wildcard origin is not appropriate.
5. Run a controlled public PR through the live frontend. Confirm the report's base/head SHAs match GitHub's PR metadata and the browser downloads the actual snapshots. Do not use the sample as evidence of a live scan.
6. Check a second, unlisted origin does not receive `Access-Control-Allow-Origin`.
7. Inspect the Cloudflare dashboard to ensure both products remain on Free and usage remains within current limits.

The read-only check on 15 Dec 2026 confirmed the root URL, embedded Worker URL, Worker health and a production-origin CORS preflight. It did **not** complete checklist item 5, test an unlisted origin, or audit resource usage in the account dashboard.

## Troubleshooting

| Symptom | Likely cause | Check / fix |
|---|---|---|
| `The snapshot could not be downloaded. Check the archive Worker and retry.` | Worker is unreachable, frontend still contains the placeholder/wrong endpoint, or production origin is missing from Worker CORS allowlist | Check `/health`, inspect `apps/web/dist/assets/*.js` for the deployed Worker URL, compare `ALLOWED_ORIGINS` to the exact Pages origin, then redeploy the Worker and rebuild/redeploy Pages as needed. |
| Wrangler asks to create a Pages project / says project does not exist | Domain was passed as the Pages project name | Run `wrangler pages project list`; use `--project-name changetrace` for this account. |
| Worker health works but browser fails on archive fetch | CORS or archive redirect/stream failure | Check the OPTIONS response for the exact Pages origin, then verify a GET archive through a controlled live PR. Health alone does not validate archive streaming. |
| New Pages build still calls old URL | Vite env variable was set after the build or build ran in a different shell | Set `$env:VITE_ARCHIVE_PROXY_URL` before `pnpm build:web`, rebuild, inspect the emitted JS, and redeploy. |
| Pages upload shows a Worker config warning | Wrangler sees the archive Worker config while running its Pages subcommand | The warning is expected in the documented command; confirm it says it is ignoring the Worker config and uploading `apps/web/dist`. |
| Local `wrangler login` prompts for access | OAuth session expired or wrong Cloudflare account | Complete the normal Cloudflare OAuth flow and verify `wrangler whoami` and project list before deploying. |

## Rollback

Use [Cloudflare Pages rollback](https://developers.cloudflare.com/pages/configuration/rollbacks/) from the `changetrace` project deployment history to activate a prior production deployment. For the Worker, use [Workers rollback guidance](https://developers.cloudflare.com/workers/versions-and-deployments/rollbacks/) or restore the prior known-good source/configuration and redeploy it using Wrangler; do not delete the project as a rollback shortcut. After rollback, repeat the health, CORS and controlled live PR smoke checks. Keep the frontend's Worker URL and Worker CORS allowlist aligned.

## Automation and release boundaries

Pages and Worker deployment in the current setup is manual Wrangler Direct Upload / `wrangler deploy`. The checked-in deployment workflows are not a configured automatic production pipeline. CI passing does not deploy either service. This guide records the owner's deployment procedure and later read-only endpoint checks; it does not authorize future deployments, package publication, releases, or cloud-account changes.

The repository's production readiness is still separately qualified by [implementation status](implementation-status.md), [implementation audit](implementation-audit.md), and the [evidence pack](codex-evidence-pack/README.md). A responsive deployed site and healthy `/health` endpoint are not substitutes for passing hosted CI or a successful live PR analysis.

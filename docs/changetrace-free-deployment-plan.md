# ChangeTrace — Free Deployment and Distribution Plan

**Document version:** 1.0  
**Verification date:** 5 December 2026  
**Target operating cost:** ₹0/month for normal contest-demonstration usage  
**Companion specification:** [`changetrace-lld.md`](changetrace-lld.md)

> **Deployment decision.** Host the React/Vite application as static assets on Cloudflare Pages. Use one Cloudflare Worker only as a tightly constrained public GitHub archive-streaming proxy. The browser obtains public PR metadata/files directly from GitHub and runs the shared TypeScript analysis engine in a Web Worker. Publish the same engine through a Node 24 CLI and a repository-installed GitHub Action; those are the fallback for repositories larger than the browser envelope. Do not deploy a hosted parsing backend, database, queue, Redis, object store, or paid LLM service for the contest release. Keep a bundled precomputed sample for immediate and offline judge evaluation, clearly labelled as a fixture.

All free-tier limits in this document are snapshots verified against official provider pages on 5 December 2026. They can change; re-check before the release and do not assume free-tier terms are permanent.

---

## 1. Deployment objectives and constraints

The deployment must provide a public URL, immediate sample experience, bounded real public GitHub PR analysis, CLI and GitHub Action distribution, no paid inference/API dependency, no mandatory account, and normal running cost of ₹0. It must degrade honestly: if browser limits are exceeded or provider integration is unavailable, static sample mode remains usable and the user receives a clear local CLI/Action option.

### 1.1 Deployment principles

1. **Static by default:** the judge can load the app without waiting for a sleeping application server.
2. **Local compute for analysis:** the browser Web Worker performs bounded scans; local CLI/GitHub runner processes larger scans.
3. **Minimal edge compute:** the Worker validates a path and streams a GitHub archive; it does not parse source or keep job state.
4. **No central storage:** reports are downloaded or retained in local IndexedDB by opt-in; Action artifacts stay in GitHub.
5. **No token in browser:** public repositories use unauthenticated GitHub API calls. Private-repo auth is deferred.
6. **No paid model:** deterministic analysis is the product; no API key required.
7. **Graceful fallback:** the site always has sample fixtures; CLI is independent of the frontend deployment.
8. **No paid overages:** deploy only services on free plans and avoid activating paid resources. Recheck dashboards periodically.

### 1.2 Capability availability for a judge

| Capability | Public site, no setup | Requires GitHub authorization | Requires local/CI setup |
|---|---|---|---|
| Open dashboard and read capability limits | Yes | No | No |
| Curated sample PR | Yes, offline | No | No |
| Analyze supported public github.com PR within browser caps | Yes, subject to GitHub anonymous API quota and archive availability | No | No |
| Analyze private PR in hosted browser | No in release one | Future GitHub App consent | Local CLI can analyze an existing private checkout/clone; remote private API ingestion is deferred |
| Analyze very large repository / exceed browser caps | No | No | CLI or repo-installed GitHub Action |
| Download JSON/Markdown | Yes | No | No |
| Run CLI | No | No | Node 24 + install/download |
| Run GitHub Action in own repo | No | No | User adds workflow and grants read-only token permissions |
| Post PR comments/checks | Not in initial release | Requires explicit write permission | P2; not a default feature |

---

## 2. Current free-tier provider research

### 2.1 Selected provider: Cloudflare Pages

**Official reference:** [Cloudflare Pages limits](https://developers.cloudflare.com/pages/platform/limits/) (official docs, page updated 28 Nov 2026; accessed 5 Dec 2026).

| Item | Free-tier snapshot verified 5 Dec 2026 | ChangeTrace fit |
|---|---:|---|
| Concurrent builds | 1 | Fine for solo release pipeline |
| Builds/month | 500 | Sufficient for contest CI; avoid preview deploy storm |
| Build timeout | 20 minutes | Fits static Vite build; keep CI tests separate |
| Site files | Up to 20,000 | Vite static assets/fixtures fit if bundle controlled |
| Single site asset | Up to 25 MiB | Keep parser WASM/grammar assets split and under limit; verify built file sizes |
| Custom domains | Not required | Default `*.pages.dev` URL is enough |
| Functions | Count against Workers plan limits | Do not run analysis in Pages Functions |

**Decision:** Primary frontend host. Use Git integration or Wrangler deployment. Do not ship a database-backed Pages Function. Build static files in CI; Pages should only serve HTML, JS, WASM, CSS and fixture reports.

### 2.2 Selected edge service: Cloudflare Workers Free

**Official reference:** [Workers limits](https://developers.cloudflare.com/workers/platform/limits/) (last updated 25 Nov 2026; accessed 5 Dec 2026).

| Item | Free-tier snapshot |
|---|---:|
| Requests | 100,000/day |
| CPU per HTTP request | 10 ms |
| Memory | 128 MiB |
| Subrequests | 50/request |
| Simultaneous outgoing connections | 6/request |
| Worker bundle size | 64 MiB |
| Startup time | 1 second |

CPU time measures worker execution, not network wait. The platform supports streaming responses; a Worker can spend time awaiting a network stream without counting the wait as CPU. This does **not** make it suitable to parse repositories: parsing, ZIP decompression and graph processing would exceed CPU limits. The selected Worker only builds a fixed GitHub archive URL, validates redirects and streams the response with CORS headers. Browser/CLI enforce the byte/entry/decompression limits.

Cloudflare also documents spending limits that can reject new invocations once the configured threshold is reached. Configure conservative limits where available and verify the account billing UI before deployment. Do not attach paid add-ons to the Worker for the contest release.

### 2.3 Provider comparison: front-end hosting

| Provider | Free capability / current note | Disadvantages for this product | Decision |
|---|---|---|---|
| **Cloudflare Pages** | Static CDN; 500 builds/mo, 1 concurrent build, 20-min build timeout, 20,000 files/site, 25 MiB per asset | SPA fallback and Worker CORS still need testing; Pages Functions use Worker limits | **Primary** |
| **Vercel Hobby** | Free tier for personal/non-commercial projects; Functions have duration limits (plan/runtime dependent) | Hobby terms say personal/non-commercial use; a public contest product may be ambiguous; no benefit for our static app over Pages | Not selected; re-check current terms if considering |
| **Netlify Free** | $0 tier; 300 credits/month with a hard limit and no auto-recharge; build/deploy free; features consume credits | New credit-metering model and possible project-sharing visibility require dashboard review; no need for its database/functions | Backup static host only |
| **GitHub Pages** | Published site ≤1 GB; soft bandwidth 100 GB/month; soft build limit 10/hour (custom Actions publishing exception); deploy timeout 10 min | Static only, no Worker archive proxy; CORS/redirect route may need direct GitHub archive retrieval; no analysis backend | Static fallback if Cloudflare Pages unavailable |

Official links: [Vercel Hobby](https://vercel.com/docs/plans/hobby), [Netlify pricing](https://www.netlify.com/pricing/), [Netlify credit limits](https://docs.netlify.com/manage/accounts-and-billing/billing/billing-for-credit-based-plans/credit-based-pricing-plans/), [GitHub Pages limits](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits/).

### 2.4 Provider comparison: backend / compute

| Provider | Current verified free capability / restriction | Why it is or is not selected |
|---|---|---|
| **Cloudflare Workers Free** | 100k requests/day, 10ms CPU/request, 128MiB memory; network wait excluded | Good for metadata/stream proxy, not analysis |
| **GitHub Actions** | Standard hosted runners for public repositories are free under current billing docs; max job runtime documented as 6 hours | Good user-owned CI runner for larger analysis and repeatable repo PRs; cannot anonymously run against a random unrelated repo without authorized workflow installation/dispatch |
| **Render Free web service** | Sleeps after 15 min inactivity; cold start about 1 minute; filesystem ephemeral; 750 free instance-hours/workspace/month; Free Postgres expires after 30 days | Poor for an instant anonymous judge flow and archive storage; not selected |
| **Railway** | Treat any trial/credit allotment as time-limited unless a current ongoing no-cost plan is confirmed in official pricing | Do not base zero-cost long-term hosting on promotional credits; not selected |
| **Vercel Functions** | Function durations vary by plan/runtime; Hobby plan eligibility is personal/non-commercial and can vary | No need for server parser; not selected |
| **Self-hosted local CLI** | No hosting bill; uses user's own CPU and storage | Required fallback for large public repos and local clone analysis |

Official links: [GitHub Actions billing](https://docs.github.com/en/billing/concepts/product-billing/github-actions), [GitHub Actions limits](https://docs.github.com/en/actions/reference/limits), [Render Free](https://render.com/docs/free), [Vercel Function limits](https://vercel.com/docs/functions/limitations). Railway no ongoing free allowance is assumed; verify live [Railway pricing](https://railway.com/pricing) before any future use.

### 2.5 Provider comparison: database / storage

| Provider | Current free snapshot verified 5 Dec 2026 | Product fit / decision |
|---|---|---|
| **Supabase Free** | 500 MB DB, 5 GB egress, 1 GB storage; projects with low activity over 7 days may pause; one-year restore window after pause according to docs | Not needed; history/auth would add privacy and availability complexity |
| **Neon Free** | Updated Nov 2026: 100 projects, 100 CU-hours/project/month, 1 GB storage/project (up to 20 GB across all projects); compute scales to zero when idle; current quotas on provider pages | Good free Postgres if a future backend genuinely needs relational persistence; not needed for release one |
| **Cloudflare D1 Free** | 10 databases/account, 500 MB per database, 5 GB combined storage, 7-day Time Travel according to current docs | No database need; Worker is not doing relational app API work |
| **Cloudflare R2 Free** | 10 GB-month storage, 1M Class A and 10M Class B operations/month; free internet egress under stated plan | Not needed; no shared report/object store |
| **GitHub Actions artifacts / Releases** | Artifact lifecycle and package behavior governed by repository/plan retention rules; use for repo owners' CI output and CLI releases | Suitable for user-owned report artifacts and distribution, not app database |
| **IndexedDB / local filesystem** | No provider fee; user device storage | Primary cache/retention model |

Official links: [Supabase pricing](https://supabase.com/pricing), [Supabase Free project pausing](https://supabase.com/docs/guides/platform/free-project-pausing), [Neon pricing](https://neon.com/pricing), [Neon Free plan update (Oct 2026)](https://neon.com/blog/neon-free-plan-1-gb-per-project), [Cloudflare D1 limits](https://developers.cloudflare.com/d1/platform/limits/), [R2 pricing](https://developers.cloudflare.com/r2/pricing/).

Neon’s current published Free plan is materially more generous than its older 2025 snapshot: 100 projects / 100 CU-hours / 1 GB per project. Do not copy the older 50 CU-hour / 0.5 GB figures from old blog posts. It is deliberately not added because the product has no persistent server data requirement.

### 2.6 Toolchain baseline

| Tool | Deployment recommendation | Verified source |
|---|---|---|
| Node.js | Node 24 LTS, pin `.nvmrc`/`.node-version` to `24`; actual patch selected from current 24.x LTS release | [Node releases](https://nodejs.org/en/about/previous-releases); [24.23.0 LTS release](https://nodejs.org/en/blog/release/v24.23.0) published 30 Nov 2026 |
| pnpm | Pin exact 10.x release in `packageManager`; confirm chosen pnpm version supports Node 24 | [pnpm installation](https://pnpm.io/installation) |
| Git | Current stable Git; needed by local CLI mode | [Git documentation](https://git-scm.com/doc) |
| Wrangler | Pin project-compatible version; use for Worker deployment | [Wrangler docs](https://developers.cloudflare.com/workers/wrangler/) |
| Docker | Optional only; not required for the browser/CLI core | [Docker docs](https://docs.docker.com/) |
| Playwright browsers | Install Chromium in CI for browser E2E; local E2E optional | [Playwright docs](https://playwright.dev/docs/intro) |

### 2.7 Verification caveats

Provider pages may be region/account specific. The exact available quota can depend on account state, date of signup, product policy, billing enrollment and provider changes. Before launch, open the live dashboard and confirm the project is actually on Free. This document does not promise perpetual free hosting or legal eligibility for every use case. No paid usage is required by the design, but a misconfigured billing account or selecting a paid plan/add-on can create charges.

---

## 3. Recommended deployment architecture

### 3.1 Primary architecture

- **Frontend:** Cloudflare Pages static SPA (`*.pages.dev`).
- **Archive proxy:** one Cloudflare Worker (Workers Free), endpoint `/archive/v1/{owner}/{repo}/{sha}`; strict path validation, allowlisted GitHub redirect and response streaming only.
- **GitHub metadata:** direct browser requests to GitHub REST API for public repository and PR metadata/file list.
- **Execution:** Browser Web Worker performs archive validation, Tree-sitter WASM parsing, graph traversal, OpenAPI comparison, test discovery and report generation.
- **Local/CI compute:** Node 24 shared analysis engine exposed via CLI and GitHub Action for larger scans.
- **Persistence:** none server-side; optional browser IndexedDB metadata/report cache. CLI/report artifacts stored locally or in user's Actions.
- **Demo:** fixture JSON/graph/report bundled as static assets, labelled precomputed.

### 3.2 Deployment diagram

```mermaid
flowchart TD
  User[Judge / Developer Browser] --> Pages[Cloudflare Pages static SPA]
  Pages -->|public metadata + PR files| GHAPI[GitHub REST API]
  Pages -->|GET base/head archive SHA| Worker[Cloudflare Worker archive proxy]
  Worker -->|validated fixed route + stream| GHArchive[GitHub zipball / codeload]
  Pages --> WebWorker[Browser Web Worker]
  WebWorker --> Parse[Tree-sitter WASM + shared TypeScript core]
  Parse --> UI[Results / JSON / Markdown downloads]
  Fixture[Bundled curated fixtures] --> Pages
  CLI[Local CLI / Node 24] --> Shared[Same shared engine]
  CLI --> GitHub[GitHub API / Git / local checkout]
  Action[GitHub Action in target repo] --> Shared
  Shared --> Artifact[Actions artifact + step summary]
  UI --> IDB[(Optional local IndexedDB)]
```

### 3.3 Complete request flow

1. Visitor loads static frontend. No function request needed to render landing/sample.
2. User enters GitHub repo URL and PR number.
3. Browser normalizes URL and calls GitHub REST repository and PR endpoints.
4. Browser collects actual `base.sha` and `head.sha` and paginates changed files.
5. Browser asks Worker for archive at each immutable SHA. Worker validates route and fetches fixed GitHub archive URL, following only GitHub/codeload redirects, then streams the response.
6. Browser validates archive paths/entries/sizes; no source code execution.
7. Browser transfers archive bytes to a dedicated Web Worker. The worker extracts and analyzes under configured caps.
8. UI receives progress events and then the derived report; browser memory holds actual source during analysis only.
9. User views actual impact graph, source evidence, contract and candidate-test results; downloads JSON/MD.
10. Optional cache stores report metadata locally. No report is POSTed to a ChangeTrace server.
11. If limits exceeded, UI explains reason and provides exact CLI command or Action installation link.

### 3.4 Why not a hosted analysis API

The central static analyzer performs substantial CPU and memory work. Cloudflare Workers Free provides 10 ms CPU/request, which is insufficient for ZIP decompression, AST parsing, indexing and graph traversal. The Worker may stream network data because network wait is excluded from CPU time; it should not become a parser. Render Free services sleep after idle and have ephemeral filesystems/cold start. Adding a queue, database, authentication, job polling, object storage and multi-tenant isolation would increase risk while not solving free compute constraints. The user’s browser or own CI runner already supplies compute at no provider cost.

### 3.5 Fallback architecture

If Cloudflare Pages is unavailable, deploy the exact static `apps/web/dist` to GitHub Pages or Netlify Free. For GitHub Pages fallback, the archive Worker may remain on Workers; if Worker is unavailable, the app can attempt direct public archive retrieval only after verifying redirect/CORS behavior in the browser. The offline fixture does not need the Worker. For a large live PR, run CLI or a GitHub Action in the repo. If all hosting is down, the repo README provides CLI installation and a release zip/tarball.

---

## 4. Step-by-step deployment instructions

Perform these steps in order after the application has been implemented and all LLD acceptance gates pass. The commands below describe the expected future repository; they do not indicate that application code or an actual deployment has been created in this task.

### Step 1 — Prerequisites

Required:

- GitHub account and a public repository for ChangeTrace.
- Cloudflare account with Pages and Workers access; default `pages.dev` URL is sufficient.
- Node.js 24 LTS and pnpm version pinned by the repository.
- Git CLI.
- `wrangler` CLI installed through the pinned project dependency or `pnpm dlx` at a pinned version.
- npm account only if publishing the CLI package publicly.
- Optional Docker Desktop/Engine only if a Docker packaging path is added later; not required by the chosen architecture.
- A public test GitHub repository owned/controlled by the developer, containing a known multi-service PR with Java/TS code and OpenAPI changes.

Verify tools:

```bash
node --version          # v24.x
corepack --version
pnpm --version
git --version
```

Use `corepack enable` once. Do not install latest versions in production workflows; pin Node and package manager versions in `.nvmrc`/`.node-version`, `package.json` `packageManager`, and GitHub Actions. `docker --version` is optional.

Account setup:
1. Create/choose Cloudflare account; select Free plan for Pages/Workers.
2. Enable GitHub integration in Cloudflare or use Wrangler token deployment.
3. Ensure repository can be public (subject to contest requirements and no sensitive source).
4. Enable GitHub Actions for repository and allow required workflows.
5. Add no secrets until step 4.3; public MVP should not need GitHub tokens, database strings or LLM keys.

### Step 2 — Prepare the release repository

Recommended monorepo structure; names must be kept consistent with the LLD shared engine/runtime adapters:

```text
changetrace/
├── apps/
│   ├── web/                       # React + Vite static SPA
│   └── archive-worker/            # Cloudflare Worker; streaming only
├── packages/
│   ├── contracts/                 # Zod / JSON schemas / domain DTOs
│   ├── analysis-core/             # graph, diff, impact, contract, risk, report rules
│   ├── parser-adapters/           # Java + TS/JS Tree-sitter queries and resolver
│   ├── github-client/             # metadata/PR files/archive runtime adapters
│   ├── runtime-browser/           # Web Worker and bounded archive adapter
│   ├── runtime-node/              # Node snapshot and parser bindings
│   ├── reporting/                 # JSON + Markdown output
│   └── cli/                       # changetrace executable
├── action/                        # JavaScript/composite GitHub Action wrapper
├── fixtures/                      # synthetic repo snapshots and golden reports
├── docs/                          # architecture, ADRs, security and demo guide
├── .github/workflows/
│   ├── ci.yml
│   ├── deploy-pages.yml
│   ├── deploy-worker.yml
│   └── release.yml
├── .changeset/                    # optional release management
├── .nvmrc                         # 24
├── package.json
├── pnpm-workspace.yaml
├── pnpm-lock.yaml
├── tsconfig.base.json
├── .gitignore
├── .env.example
├── LICENSE
└── README.md
```

Root package scripts expected by deployment plan:

```json
{
  "packageManager": "pnpm@10.0.0",
  "engines": { "node": ">=24 <25" },
  "scripts": {
    "lint": "pnpm -r lint",
    "typecheck": "pnpm -r typecheck",
    "test": "pnpm -r test",
    "test:e2e": "pnpm --filter @changetrace/web test:e2e",
    "build": "pnpm -r build",
    "build:web": "pnpm --filter @changetrace/web build",
    "build:worker": "pnpm --filter @changetrace/archive-worker build",
    "deploy:worker": "pnpm --filter @changetrace/archive-worker deploy",
    "capabilities": "pnpm --filter @changetrace/cli changetrace capabilities"
  }
}
```

The example pins pnpm 10.0.0 as a valid Node 24-compatible baseline. Before implementation, choose the exact current pnpm 10.x patch verified by CI, update this field and commit the lockfile; never use a floating version or a placeholder such as `10.x`.

Before deployment:

```bash
corepack enable
pnpm install --frozen-lockfile
pnpm lint
pnpm typecheck
pnpm test
pnpm build
```

All commands must pass locally and in CI. Confirm build assets contain no source maps with secrets, environment dumps or private repository fixtures.

### Step 3 — Configure environment variables

#### 3.1 `.env.example`

```dotenv
# Public, non-secret frontend configuration
VITE_APP_NAME=ChangeTrace
VITE_APP_VERSION=0.1.0
VITE_ARCHIVE_PROXY_URL=https://changetrace-archive.<account-subdomain>.workers.dev
VITE_GITHUB_API_VERSION=2026-03-10
VITE_ENABLE_LOCAL_CACHE=false

# Optional abuse protection (off for contest launch)
VITE_TURNSTILE_SITE_KEY=

# Worker environment (non-secret route policy)
ALLOWED_ORIGINS=https://changetrace.pages.dev
MAX_ARCHIVE_BYTES=15728640
MAX_REDIRECTS=3

# Optional Turnstile server secret. Leave unset unless anti-abuse challenge is enabled.
TURNSTILE_SECRET_KEY=
```

Replace placeholders with actual Pages/Worker domains and tested API version. Do not commit a real `TURNSTILE_SECRET_KEY`. The selected initial configuration may disable Turnstile entirely to keep judge flow frictionless.

#### 3.2 Variable inventory

| Variable | Required | Secret? | Configured where | Purpose |
|---|---:|---:|---|---|
| `VITE_APP_NAME` | Optional | No | Pages build env | Display name |
| `VITE_APP_VERSION` | Recommended | No | Pages build env | UI diagnostics/report metadata |
| `VITE_ARCHIVE_PROXY_URL` | Yes for live archive flow | No | Pages build env | Public Worker base URL; visible in built bundle |
| `VITE_GITHUB_API_VERSION` | Yes | No | Pages build env | Send as `X-GitHub-Api-Version`; `2026-03-10` is currently supported on 5 Dec 2026 |
| `VITE_ENABLE_LOCAL_CACHE` | No | No | Pages build env | Default cache preference; default false |
| `VITE_TURNSTILE_SITE_KEY` | Only if enabled | No | Pages build env | Public Turnstile site key |
| `ALLOWED_ORIGINS` | Yes | No | Worker vars | Allowed browser origins, exact origins separated by comma |
| `MAX_ARCHIVE_BYTES` | Yes | No | Worker vars | Proxy-level response bound/header check where available; browser independently enforces observed bytes |
| `MAX_REDIRECTS` | Yes | No | Worker vars | Maximum allowed GitHub archive redirect count |
| `TURNSTILE_SECRET_KEY` | No | **Yes** | Worker secret store only | Validate Turnstile token server-side if enabled |
| GitHub API token | No | **Yes if ever introduced** | Never in Pages environment; future server only | Not required for public MVP; future private integration uses GitHub App |
| Database URL | Not used | **Yes if future DB added** | Not present | No database in primary deployment |
| LLM API key | Not used | **Yes if future AI feature** | Not present | No paid inference in release |

**Critical Vite rule:** every `VITE_*` value is public and compiled into browser assets. Never place PATs, GitHub App secrets, OAuth client secrets, Turnstile secret, database URLs or private credentials in `VITE_*` variables. Cloudflare Pages may hold environment variables, but any variable exposed by Vite is public by design.

### Step 4 — Configure GitHub integration

#### 4.1 Public repository mode (required)

No GitHub OAuth, GitHub App, PAT or token is needed to analyze public repositories. The browser requests public REST endpoints directly. It can fetch public PR metadata, changed-file list and public snapshots. The unauthenticated REST limit is 60 requests/hour per originating IP; this is a GitHub limit, not a Cloudflare allowance. The browser should minimize API calls and surface rate-limit reset details. The Worker fetches public archive URLs using a fixed route; it has no GitHub credential.

The GitHub API docs explicitly allow unauthenticated access for public resources and document PR files pagination; the API supports CORS requests from browser origins. If CORS or archive redirect behavior changes, the sample fixture remains available and CLI/Action are fallback.

#### 4.2 Higher limits / private repositories (deferred)

Do not ask judges to paste a personal access token into the app. Do not ship an OAuth flow just to work around public quota in the initial release. For future private repo support, create a GitHub App with minimal `Contents: read` and `Pull requests: read` repository permissions. User installs app only on selected repos; backend holds short-lived installation tokens and never sends them to browser. Requires consent, server-side credential storage, webhook/state validation, revocation handling, tenant authorization, no source retention, security audit and separate ADR.

#### 4.3 GitHub Action token

When the Action runs in a repository, it may use `GITHUB_TOKEN` created by GitHub Actions. Workflow explicitly limits permissions to read-only. The initial workflow does not write comments/check-runs. To trigger a workflow in an unrelated repository using the workflow-dispatch API, the actor must have authorized repository access and token with Actions write permission; this is not available to anonymous visitors. The workflow file must be on the default branch for `workflow_dispatch`.

### Step 5 — Deploy the archive streaming Worker

#### 5.1 Create Worker project

1. Sign in to Cloudflare Dashboard.
2. Open **Workers & Pages → Create → Worker**.
3. Name it `changetrace-archive` and attach only a `workers.dev` hostname; no custom domain needed.
4. In repository `apps/archive-worker`, add a pinned Wrangler dependency and config.
5. Configure `ALLOWED_ORIGINS` to the exact Pages production origin; add preview origin only if needed and remove after testing.
6. Configure non-secret variables `MAX_ARCHIVE_BYTES` and `MAX_REDIRECTS`.
7. Do not bind D1/KV/R2/Durable Objects, do not add a database, and do not enable paid plan.

Example `apps/archive-worker/wrangler.jsonc` (check Wrangler config schema for pinned version):

```jsonc
{
  "$schema": "node_modules/wrangler/config-schema.json",
  "name": "changetrace-archive",
  "main": "src/index.ts",
  "compatibility_date": "2026-12-05",
  "workers_dev": true,
  "vars": {
    "ALLOWED_ORIGINS": "https://changetrace.pages.dev",
    "MAX_ARCHIVE_BYTES": "15728640",
    "MAX_REDIRECTS": "3"
  }
}
```

The config does not contain the Worker implementation; Codex must implement the `/archive/v1/{owner}/{repo}/{sha}` route exactly as specified in the LLD and add the security tests before deploy. `compatibility_date` is a dated compatibility setting; if implementing later, use current supported date and record it. A custom domain is optional.

#### 5.2 Build and deploy

```bash
pnpm --filter @changetrace/archive-worker build
pnpm --filter @changetrace/archive-worker test
pnpm --filter @changetrace/archive-worker exec wrangler deploy
```

If using a root Wrangler install, exact command may be `pnpm exec wrangler deploy --config apps/archive-worker/wrangler.jsonc`; settle one command and put it in README/CI. After deploy, record the resulting URL `https://changetrace-archive.<account-subdomain>.workers.dev` and set it as `VITE_ARCHIVE_PROXY_URL` in Pages.

#### 5.3 Worker route acceptance / security tests

Before connecting it to the public app, verify:
- `GET /health` returns version and no sensitive settings.
- `OPTIONS` returns CORS headers only for allowed origins.
- `GET /archive/v1/{owner}/{repo}/{40-char-SHA}` for a known public repo streams correct ZIP bytes.
- Owner/repo/SHA malformed, encoded path traversal, query override, arbitrary `url=` and non-GET requests are rejected.
- A redirect to non-GitHub/codeload host is rejected.
- 404, 403, 429, 5xx map to safe error responses.
- Worker does not read entire ZIP into memory, decompress, parse, or retain archive.
- Browser checks observed streamed bytes; worker request is not a substitute for client cap.
- CORS preflight and actual fetch succeed from Pages domain.

**Do not proceed to frontend production deploy if the live archive stream fails.** The fixture site can deploy independently but live workflow must show an unavailable state, not silently use demo results.

#### 5.4 Worker security / operating limits

Worker allows GET/OPTIONS only; no arbitrary origin fetch; fixed GitHub URL; redirects max 3 and only GitHub/codeload hosts; path segment validation; same-origin `Access-Control-Allow-Origin` exact allowlist; no credentialed CORS; `X-Content-Type-Options: nosniff`; `Cache-Control` short and public only for immutable SHAs; no logs containing repo identity or content. Do not add KV rate counters if they create additional service dependency; begin with per-route protections, provider quotas and optional Turnstile later. If abuse happens, pause archive route rather than provision paid compute.

### Step 6 — Deploy the static frontend to Cloudflare Pages

#### 6.1 Connect repository

1. Cloudflare Dashboard → **Workers & Pages → Create → Pages → Connect to Git**.
2. Select public `changetrace` repository.
3. Select production branch `main`.
4. Framework preset: **Vite** (or None if monorepo needs custom command).
5. Set build command to the pinned root package command, e.g. `corepack enable && pnpm install --frozen-lockfile && pnpm build:web`.
6. Set output directory to `apps/web/dist` (relative to project root; verify Pages project root is repository root).
7. Set Node version environment to `24` if Pages build image exposes an appropriate Node selector; otherwise specify via `.nvmrc` and `NODE_VERSION` setting supported by Pages build image. Confirm build logs actually use Node 24.
8. Add public variables from §4.2: `VITE_APP_VERSION`, `VITE_ARCHIVE_PROXY_URL`, `VITE_GITHUB_API_VERSION`, `VITE_ENABLE_LOCAL_CACHE=false`.
9. Save and deploy.

#### 6.2 SPA routing

Add `apps/web/public/_redirects`:

```text
/* /index.html 200
```

Verify Vite copies `_redirects` into `dist`. If using client router with hash routes, this fallback may be unnecessary; prefer history route plus fallback so deep links work. Never redirect Worker archive paths to SPA; Worker is on a separate hostname.

#### 6.3 Cache and security headers

Set hashed build assets to long-lived immutable cache; HTML short cache or revalidation. Configure Pages `_headers` if needed, for example:

```text
/*
  X-Content-Type-Options: nosniff
  Referrer-Policy: strict-origin-when-cross-origin
  Permissions-Policy: camera=(), microphone=(), geolocation=()

/index.html
  Cache-Control: no-cache
```

Set Content Security Policy after enumerating actual sources (Pages origin, GitHub API, Worker domain, font source, WASM worker/blob requirements). Do not blindly add `unsafe-eval`; WASM/Worker constraints must be verified against Vite build. A safer CSP must still permit dedicated Web Worker. Avoid inline scripts or add hashes/nonces as appropriate for static build.

#### 6.4 Production validation

- Open `https://changetrace.pages.dev` in private/incognito browser.
- Check console, network and asset 404s.
- Open a deep link and refresh.
- Disable network after initial page load and run bundled sample.
- Re-enable network and run one controlled public PR under limits.
- Confirm SHAs in report match actual PR metadata.
- Confirm `VITE_ARCHIVE_PROXY_URL` correct and no secrets are in JS bundle (`grep` built files for accidental test token patterns).
- Test mobile layout and download files.

Custom domain is not mandatory. Add one only after the `pages.dev` deployment has passed all checks.

### Step 7 — Database and storage

**No hosted database or object storage is deployed in the primary architecture.** This is an intentional omission, not a missing step.

- Browser IndexedDB is optional, user-local, and disabled by default.
- Browser reports can be downloaded as JSON/Markdown.
- CLI writes to local filesystem.
- Action reports are uploaded as GitHub Actions artifacts.
- Fixtures are static JSON and bundled into Pages build.

No Supabase/Neon/D1/R2 provisioning, schema migration, database password, RLS or backup is necessary. This avoids idle pause/expiry and sensitive source storage. If future history/auth is introduced, choose Neon or Supabase only after ADR. Neon currently has a generous free allowance, but free does not remove the need for access control, backups, retention, credential management and usage monitoring. Do not add a DB solely because a free tier exists.

### Step 8 — Publish GitHub Action

#### 8.1 Action packaging choice

Use a Node.js JavaScript Action that bundles the shared engine/CLI runtime at release with an exact, reviewed version. For predictable performance and no runtime `npm install` in untrusted repositories, prefer packaging action dependencies at release (compiled JS bundle) or using a pinned CLI distribution. Do not run `npm install` against the target repo's dependencies.

Add `action/action.yml` with `runs.using: node24`, `main: dist/index.js`, and inputs documented in LLD: `repository`, `pull-number`, `config`, `max-files`, `max-bytes`, `max-depth`, `format`, and `fail-on`. Derive repository/PR number from event context where available; require explicit repository and pull number for manual dispatch. Use `github.token` from Action context for read-only API calls; do not require a PAT. Write output files and step summary; workflow uploads artifacts separately. Add output fields `report-json` and `report-markdown` paths if useful.

#### 8.2 Recommended user workflow for PR events

```yaml
name: ChangeTrace impact report
on:
  pull_request:
    types: [opened, synchronize, reopened, ready_for_review]
permissions:
  contents: read
  pull-requests: read
jobs:
  changetrace:
    runs-on: ubuntu-latest
    timeout-minutes: 20
    steps:
      - name: Run ChangeTrace
        uses: example-org/changetrace-action@v1
        with:
          repository: ${{ github.repository }}
          pull-number: ${{ github.event.pull_request.number }}
          format: json,md
          max-depth: '5'
          fail-on: never
```

Replace `example-org` and tag with actual publisher. Pin to full action commit SHA for hardened usage; `@v1` is convenient but can move within major. The project-repository CI workflow uses `actions/checkout` and `setup-node`; pin those dependencies to reviewed full SHAs for a strict supply-chain posture. The user-facing PR workflow above does not need checkout or setup-node because the Action retrieves immutable source archives and never runs repository code.

#### 8.3 Manual dispatch version

For manual use, add explicit inputs to workflow:

```yaml
on:
  workflow_dispatch:
    inputs:
      repository:
        description: Public GitHub repository URL or owner/repo
        required: true
        type: string
      pull_number:
        description: Pull request number in that repository
        required: true
        type: number
```

Then wire `${{ inputs.repository }}` and `${{ inputs.pull_number }}` into the Action. `workflow_dispatch` requires the workflow to be on default branch; API dispatch needs repository write access for Actions. The Action can use unauthenticated public API calls for another public repository; the token from the workflow repository does not confer private access to unrelated repositories. The web application will not dispatch arbitrary repositories on behalf of anonymous visitors.

#### 8.4 Reports and permission model

The Action writes `changetrace-report.json` and `changetrace-report.md` to the runner workspace and appends a concise report to `$GITHUB_STEP_SUMMARY`. A separate workflow step using `actions/upload-artifact` uploads the files; this is not performed by the Action itself. Keep workflow permissions at `contents: read` and `pull-requests: read`; validate artifact upload and fork-PR behavior in an actual repository run. PR comments or checks API writes are not included. If P2 comments are introduced, require explicit `pull-requests: write` or `checks: write` and show user opt-in.

#### 8.5 Test and publish action

- Use `actionlint` on workflow YAML.
- Run local `act` only as a supplemental check; final validation must be an actual GitHub Actions run on a public test repository.
- Test opened/synchronize/reopened PR event, fork PR, missing SHA, archive too large, parser error, report artifact and read-only permission boundary.
- Tag the action release only after CLI/engine version is pinned and parity tests pass.
- Add Marketplace listing only if appropriate; direct public repository `uses:` already works without Marketplace listing.

### Step 9 — Package and publish CLI

#### 9.1 Recommended distribution

Primary: public npm package `@changetrace/cli` with executable `changetrace`, versioned semver, `engines.node >=24 <25`, no external service requirement. Secondary: GitHub Releases with platform-independent npm tarball or packaged Node executable if later built. Docker is optional and not needed for normal use.

#### 9.2 Build and release

```bash
pnpm --filter @changetrace/cli lint
pnpm --filter @changetrace/cli test
pnpm --filter @changetrace/cli build
pnpm --filter @changetrace/cli pack --pack-destination ./artifacts
```

Inspect tarball files (`npm pack --dry-run` equivalent for package); ensure no fixtures containing private sources, `.env`, tokens, debug artifacts or source maps with sensitive information. Publish from protected release workflow or trusted maintainer environment. Do not publish using long-lived token in repository plaintext; use npm trusted publishing/OIDC if supported by current npm/GitHub docs, otherwise granular token stored as repository secret with provenance and 2FA. Recheck npm's publishing policy.

#### 9.3 User install / run examples

```bash
# Run without global install
npx --yes @changetrace/cli@latest analyze \
  --repo https://github.com/example-org/example-microservices --pr 142

# Global install
npm install --global @changetrace/cli
changetrace capabilities
changetrace analyze --repo https://github.com/example-org/example-microservices --pr 142

# Local repository
changetrace analyze --local . --base origin/main --head HEAD --format json,md
```

`@latest` is convenient, but documentation for CI should pin exact CLI version. Require Node 24 LTS. If npm publishing is delayed, publish `changetrace-cli-vX.Y.Z.tgz`/release bundle under GitHub Releases with checksums and instructions. The CLI remains runnable without the hosted frontend.

### Step 10 — Build CI/CD for ChangeTrace itself

#### 10.1 Pull-request CI workflow

```yaml
name: ci
on:
  pull_request:
  push:
    branches: [main]
permissions:
  contents: read
jobs:
  quality:
    runs-on: ubuntu-latest
    timeout-minutes: 20
    steps:
      - uses: actions/checkout@v4
        with:
          persist-credentials: false
      - uses: actions/setup-node@v4
        with:
          node-version: '24'
          cache: pnpm
      - run: corepack enable
      - run: pnpm install --frozen-lockfile
      - run: pnpm lint
      - run: pnpm typecheck
      - run: pnpm test
      - run: pnpm build
      - run: pnpm audit --prod
```

Add Playwright job with Chromium install and run E2E. Add archive security tests and parser golden suite to normal CI. Use `timeout-minutes` to prevent unbounded CI. Pin third-party GitHub Actions to full commit SHAs in final production workflow; placeholders above prioritize readability.

#### 10.2 Pages deployment workflow

Option 1 (recommended): Cloudflare Pages Git integration deploys after `main` push; use GitHub CI as mandatory status check first. Option 2: deploy via Wrangler from GitHub Actions using Cloudflare API token stored in `CLOUDFLARE_API_TOKEN` (secret) and account ID stored as `CLOUDFLARE_ACCOUNT_ID` (not a credential but treat as environment config). Use separate Cloudflare API token restricted to Pages/Worker deployment scope; never use global API key.

A deploy workflow should run only on protected `main` push after CI, then:
1. checkout;
2. setup Node and pnpm;
3. install lockfile;
4. build web;
5. deploy Pages output `apps/web/dist` using Wrangler Pages deploy;
6. smoke `curl -f https://changetrace.pages.dev/`;
7. run browser smoke if feasible.

#### 10.3 Worker deployment workflow

Deploy separately only if `apps/archive-worker/**`, shared Worker config or relevant package changes. Build and test Worker, then deploy via pinned Wrangler with scoped `CLOUDFLARE_API_TOKEN`; keep secret in GitHub Actions environment `production` with branch protection. No source archive data is uploaded as build artifact.

#### 10.4 Quality and security checks

- ESLint + TypeScript strict compile.
- Vitest units, parser golden tests, graph property tests.
- Playwright UI E2E including no-network fixture.
- JSON schema checks for report version.
- `pnpm audit --prod`; Dependabot/Renovate security updates.
- License audit for npm dependencies.
- actionlint for workflows, secret scanning, CodeQL if available and relevant.
- Archive fuzz/security corpus, Worker path/redirect/SSRF tests.
- Build budget checks for WASM/grammar/Monaco assets; warn if Pages 25MiB single asset risk or 20k asset count.
- SBOM/provenance generation for release if practical.

### Step 11 — Production smoke testing

Run in a clean browser profile and a separate machine/VM where possible.

1. Homepage returns 200 and displays supported workflow within 5 seconds on reasonable connection (measure, don't promise globally).
2. No signup, payment method, PAT, LLM API key or custom domain required.
3. Sample PR loads offline with “Precomputed fixture” label.
4. Live controlled public repo/PR metadata loads; base/head SHAs match GitHub PR page/API.
5. Both base/head archive streams return correct bytes; CORS succeeds from Pages origin.
6. Web Worker parses the actual repository fixture and produces deterministic graph.
7. Direct and transitive impacted services visible with evidence paths.
8. OpenAPI removed property finding shows base/head evidence and associated consumer confidence.
9. Candidate test list shows mapping evidence; no “tests passed” claim.
10. Risk page includes score caveat and Unknown/coverage sections.
11. JSON validates against report schema; Markdown includes SHAs and limitations.
12. Unsupported-language / too-large repo returns a safe error and CLI alternative.
13. Rate-limit response displays reset time and stops retrying.
14. Cancel during download/parse terminates the worker.
15. No horizontal overflow on 375px mobile viewport; graph has accessible alternate list.
16. No secrets in browser source maps/assets, network logs or Worker config.
17. CLI installed cleanly and analyzes the same fixture to same normalized report.
18. GitHub Action test run produces report artifact and summary under read-only permissions.
19. Worker logs show no archive contents or unnecessary owner/repo details.
20. Cloudflare Pages/Workers dashboards still show Free plan/usage within quota.

### Step 12 — Release, versioning and rollback

#### 12.1 Release procedure

1. Freeze feature scope; merge only tested changes to `main`.
2. Ensure CI, smoke tests, parser golden corpus and public-PR test pass.
3. Update `CHANGELOG.md`, README capabilities, known limits, security/privacy note and CLI/Action versions.
4. Bump packages together when shared report schema or core algorithm changes; preserve report schema version separately.
5. Tag `vX.Y.Z`; create GitHub Release with checksums for CLI artifacts and sample JSON/Markdown report.
6. Publish npm CLI and action major/minor tag after artifact tests.
7. Deploy Worker first (archive route backward compatible), then Pages static bundle.
8. Verify live flow, check release version shown in UI/CLI and report metadata, attach smoke-test result to release.

#### 12.2 Rollback

- Pages: select prior production deployment in Cloudflare Pages and roll back; verify the old frontend still calls the compatible Worker route.
- Worker: deploy the previous known-good Worker version or rollback via dashboard; keep route contract backward compatible. If Worker is down, disable Live Analyze and show fixture + CLI fallback.
- CLI: npm `dist-tag` can pin previous version; do not overwrite published version. Release tag remains immutable.
- GitHub Action: keep the previous release major/minor tag and tell users to pin version; if a breaking bug is present, release a fixed patch.
- Report schema: maintain backward-compatible `schemaVersion` parsing; if a report change is breaking, increment schema and preserve old parser for saved reports.
- Environment rollback: restore known safe CORS origins/Worker vars; never revert by committing a secret.

#### 12.3 Environment separation

Minimum: Cloudflare Pages production (`main`) and preview deployment (PR) with separate Worker allowlist origins. Preview deployments must not use production secrets or private resources. Worker route can expose a preview-only variable to limit archive access in previews. No DB environments exist. Use GitHub environments for deploy secrets and required approvals if needed.

---

## 5. Public GitHub repository + PR analysis in the deployed application

This section states exactly what a judge can expect when they submit a repository never used in the demo.

### 5.1 Request model

Example input:

```text
Repository: https://github.com/example-org/example-microservices
Pull request: 142
```

The app validates and resolves the actual PR; it does not look up a cached fixture by repository name or PR number. The report must contain the API-returned `base.sha` and `head.sha`. Both archives are requested from the public GitHub archive endpoint using those immutable SHAs. Source parsing and impact analysis run in the browser Web Worker. The Worker is a byte-stream proxy, not the analysis engine.

### 5.2 Limits for hosted live analysis

| Limit | Browser hosted mode | CLI / Action mode |
|---|---:|---|
| Host | `github.com` public repositories only | GitHub public URLs and any local Git checkout/clone already accessible to the user, including private repositories |
| PR changed files | ≤100 | Default 2,000; configured up to local safety maximum (API PR file list still capped at 3,000 if API path used; local Git diff can exceed this) |
| Compressed archive | ≤15 MiB per base/head snapshot | Default 250 MiB selected content / configurable; proposed absolute cap 1 GiB local |
| ZIP entries | ≤20,000 per snapshot | Default 50,000, still hard bounded |
| Selected source/config text | ≤20 MiB per snapshot | Default 250 MiB total; tunable |
| Individual source file | ≤512 KiB | Default 2 MiB; tunable |
| Parsed source files | ≤1,500 | Default 10,000; tunable |
| Graph | ≤15,000 nodes / 60,000 edges | Default 50,000 nodes / 200,000 edges; local memory-dependent |
| Impact traversal | Depth 5 default, 10 max | Same default, configurable max 10 |
| Run deadline | 90-second target, 150-second hard client limit | Default 10-minute analyzer timeout; runner may have larger job limit but app cap remains configurable |
| Language | Java, TypeScript, JavaScript | Same core supported languages; future Node-only compiler adapters may add capability after ADR |

All caps are proposed engineering limits and must be validated on benchmark fixtures before release. If a cap is exceeded, the user sees `REPOSITORY_LIMIT_EXCEEDED` with measured value, cap, and local/Action command. A partially analyzed report must label every skipped area. It is not acceptable to call a result “complete” if a snapshot or PR file list was truncated.

### 5.3 Browser processing detail

- GitHub metadata/file API calls originate in user browser. Rate limit is based on the user's network/IP. The service must not proxy every metadata API request through one shared IP because that would concentrate quota and hide accountability.
- Archive requests use a fixed Worker route to handle GitHub redirect/CORS behavior consistently. Worker performs no ZIP extraction or AST parsing.
- Use `ReadableStream`/streaming reader to count bytes and cancel if archive size cap is exceeded. Do not buffer an unbounded response before checking size.
- Use `fflate` or tested bounded decompressor. Reject risky entries before placing text files into analysis map.
- Send buffers into a dedicated Worker via `postMessage` transfer lists to minimize duplicate copies. Web Worker has no access to user credentials other than what is explicitly supplied; none is required in public mode.
- Report progress per phase rather than invented continuous percentage. A slow device can be terminated by the 150-second deadline and should be offered CLI/Action fallback.

### 5.4 Caching and privacy

- Cache PR metadata only briefly; revalidate `updated_at` and SHA before new analysis.
- Immutable archives may be cached by edge only if provider supports a safe, short cache policy and no private source is involved. Avoid depending on cache for correctness.
- Browser IndexedDB may store reports and index metadata only after user opt-in, with 7-day TTL/10-report cap proposed; default disabled.
- No archive content is stored by Worker, Pages, or a hosted database. Do not send source content to analytics or model APIs.
- CLI temp files must be in a private temp directory and deleted on completion; user output is local.
- GHA artifact retention remains governed by the repository's artifact policy; documentation tells repository owner where to download/delete it.

### 5.5 Multiple concurrent users

Each user's browser runs its own analysis, so hosted CPU does not queue or share source snapshots. Cloudflare Pages serves static assets globally; Worker traffic is limited by Workers Free requests/day, CPU and subrequests. GitHub public REST rate limits are per source IP. The site should apply an in-app per-tab submission lock (one concurrent analysis per tab), prevent accidental duplicate requests, provide cancel, and show Worker/API errors. There is no guarantee of unlimited concurrency or a central fair scheduler. If the shared Worker quota is exhausted, live archive retrieval is temporarily unavailable while the site and fixtures continue to work. CLI and Action remain independent.

### 5.6 Abuse prevention

- Strict owner/repo/SHA path grammar and allowlisted redirect hosts.
- Only GitHub public archives; no arbitrary URL proxy.
- Request/redirect caps and small Worker code path.
- No anonymous POST body or upload endpoints.
- No job creation or source storage.
- UI one-active-run lock, cancellation and exponential backoff.
- Worker Free request quota is an outer guardrail.
- Add Turnstile only if abuse is observed; if enabled, browser uses public site key and Worker must validate one-time token with secret server-side before streaming. A site key alone does not protect API. Keep the first-run fixture exempt and ensure a challenge cannot break judge demo.
- Emergency control: turn off or restrict Worker route; live analysis disabled with clear status while offline sample/CLI instructions remain available.

### 5.7 Failure experience

| Failure | Visible behavior |
|---|---|
| Invalid URL/PR | Field-specific validation before network access |
| Public API 404 | “Repository or pull request not found, or repository is not public” |
| Public quota exhausted | Show `X-RateLimit-Reset` or `Retry-After`; no repeated retry loop |
| Deleted fork head | Show exact SHA unavailable; no base-branch substitution |
| Archive too large | Show actual size/cap if known and CLI command |
| Worker unavailable | Offer direct CLI/Action route; keep sample fixture functional |
| Browser memory/time limit | Abort worker, report interrupted phase, suggest local runner |
| Unsupported file/framework | Complete/partial as appropriate; unsupported file inventory in report |
| Parser crash | Contain to file/worker; report parser error; never mark that file parsed |

---

## 6. Cost analysis and safeguards

### 6.1 Expected monthly cost

| Component | Selected provider | Free allowance (5 Dec 2026 snapshot) | Expected contest use | Expected cost | Important limitation |
|---|---|---|---|---:|---|
| Static web hosting/CDN | Cloudflare Pages Free | 500 builds/month; 1 concurrent; 20-min build; 20k files/site; 25MiB max asset | 1–30 production/preview builds | ₹0 | Quotas and account eligibility can change; no server-side parser |
| Archive stream proxy | Cloudflare Workers Free | 100k requests/day; 10ms CPU/request; 128MiB memory | Small number of archive streams per user analysis | ₹0 | Must remain a lightweight redirect/stream proxy; quotas shared with account |
| PR metadata | GitHub REST public API | 60 unauthenticated requests/hour per originating IP; auth quotas differ | 2–5 requests per PR normally, plus pagination | ₹0 | User network may share quota with other tools/users |
| Analysis compute | Browser Web Worker | User's own device; no hosted compute | Browser CPU/memory | ₹0 to project | Device variability and client disconnect |
| Larger analysis | GitHub Actions | Standard hosted runners for public repositories are currently free; max job duration 6 hours | CI run on repository PR | ₹0 to project under current GitHub policy | Requires repo owner workflow; concurrent usage and terms may change |
| CLI distribution | npm public package | Public package publishing is free subject to npm account/policy | Release at milestones | ₹0 | Package name/publisher checks; package registry terms can change |
| CLI backup distribution | GitHub Releases | Repo release artifacts within current GitHub limits | Versioned release | ₹0 | Artifact size/retention and repository quotas |
| Database | None | Not applicable | No persistent server state | ₹0 | No shared account history |
| Object storage | None | Not applicable | No shared report/source blobs | ₹0 | User downloads report locally |
| LLM/API inference | None | Not applicable | None | ₹0 | Explanations are deterministic; optional future AI not required |
| Custom domain | None | Not required | `pages.dev` and `workers.dev` URLs | ₹0 | Branded domain can be added later, but not needed |
| **Total** |  |  |  | **₹0/month expected** | Subject to all selected services remaining within free terms and no optional paid resources being enabled |

### 6.2 Potential cost triggers

- Switching Workers or Pages to a paid plan.
- Enabling paid add-ons or a paid domain registrar/managed DNS service.
- Using paid CI runners or private-repository minutes/compute beyond included plans.
- Adding a database with usage above its free allocation.
- Enabling LLM APIs, commercial parser APIs, paid logs/analytics or third-party monitoring.
- npm/hosting provider policy changes or inadvertent add-on selection.

### 6.3 Safeguards

1. Keep Cloudflare Workers Free. Set Workers spending limit as low/zero as account supports; note that free plan hard quotas and spend limit are distinct settings.
2. Use only Pages static hosting and a single Worker; do not add Pages Functions for analysis.
3. No paid DB, R2 bucket, queue, Durable Object or paid compute binding.
4. Keep a monthly reminder to inspect Cloudflare usage, build count, Worker requests and account plan.
5. Keep a judge demo with one or two known PR scans; do not trigger automated heavy public scans on every visitor.
6. Limit one analysis at a time in the tab and two archive streams sequentially, not parallel, to keep Worker outgoing connections and browser memory bounded.
7. CI must avoid unnecessary deploy previews for every push; deploy Pages only from main or selected PRs.
8. Never set an auto-recharge option for Netlify, Render or another service. They are not selected.
9. Keep LLM API variables absent from the repository; fail build if accidental `OPENAI_API_KEY` is detected in frontend env output.
10. If quotas become unreliable, disable live browser archive temporarily and prioritize local CLI/Action while sample mode remains online.

### 6.4 Can it remain zero cost indefinitely?

No provider guarantees that current free tiers remain unchanged forever. ₹0/month is the expected cost under verified free plan limits as of 5 Dec 2026. It is a design goal and current deployment expectation, not a contractual promise. Before public release, review provider plan pages, account billing UI and usage dashboard. If any selected product requires an upgraded plan, remove or replace that component rather than assuming the user should pay.

---

## 7. Deployment risks and fallback plan

| Risk | Probability / impact | Prevention and detection | Fallback |
|---|---|---|---|
| Pages Free limits/terms change | Medium / Medium | Monthly account usage check; keep static build portable | Publish same `dist` to GitHub Pages or Netlify Free |
| Worker CPU quota exceeded | Medium / High if parsing is added | Unit test Worker CPU path; enforce proxy-only design | Roll back to proxy-only; direct archive retrieval where browser CORS works; CLI/Action |
| Worker request/day limit reached | Low–Medium / High for live flow | Dashboard alarms/check; per-tab request cap; Turnstile if abuse | Disable live archive temporarily; static sample + local CLI |
| GitHub public API rate limit | Medium / Medium | Minimal calls, pagination, ETag, reset handling | Wait reset; CLI with own local auth where user configures; Action |
| Archive host redirect/CORS changes | Medium / High | Integration test actual GitHub zipball redirect weekly/release | Try direct public archive in browser only if tested; otherwise CLI/Action |
| Large repo exceeds browser memory | High / Medium | Hard byte/file/node caps and benchmark boundary | CLI/Action with user compute and local cap |
| Browser closes or Web Worker crashes | Medium / Medium | Explicit progress, cancellation, no server job reliance | Re-run; download report only when completed; CLI local |
| GitHub Actions free limits/policy change | Low–Medium / Medium | Check current Actions billing/limits before contest | Local CLI; GitHub Release binary |
| Actions workflow absent from default branch | Medium / Low | Setup wizard/doc and validation | Add workflow file to default branch; use PR trigger after |
| Fork PR permission restrictions | Medium / Medium | Read-only PR event workflow, no write operations | Generate artifact/summary; maintainers can rerun in repo |
| Free database pauses/expires | Avoided | No DB deployed | No fallback needed; if future DB, export/restore design required |
| npm package account/namespace unavailable | Medium / Low | Check name availability early; reserve scoped namespace | Publish GitHub Release tarball and install from URL |
| Dependency supply-chain incident | Medium / High | Lockfile, pinned actions, security audit, release review | Revoke tag/package, publish patch, pin previous release |
| Private repository requested | Expected unsupported in release | Clear public-only notice | User's own local Git clone/CLI; private App later |
| Malicious repository archive | Medium / High | Zip path/ratio/size/symlink tests, no execution | Reject archive; issue security error; user may analyze trusted local clone |
| Provider account billing surprise | Low / High | Stay on Free plan, inspect billing and limits, no auto-recharge | Remove resource, export code/config, host static assets elsewhere |

---

## 8. Judge experience and first-use design

### 8.1 First 30 seconds

Landing page should answer: “A pull request shows what changed. ChangeTrace shows who and what may be affected, which contracts changed, what tests to inspect, and what evidence is missing.” Immediately provide two large choices:

- **Try sample PR** — opens the fully offline, precomputed contract-break fixture.
- **Analyze a public GitHub PR** — repository URL and PR number fields.

Below those controls, list supported languages (Java, TypeScript/JavaScript), public GitHub-only requirement, browser caps, no code execution, no token required, and CLI/Action options for large repos. A demo should not require registration or GitHub authorization.

### 8.2 Judge's expected workflow

1. Open the `pages.dev` URL.
2. Read one-line purpose and choose sample or live PR.
3. For sample, inspect graph, evidence, OpenAPI finding, test gap and report download.
4. For live, paste public repo URL + PR number; application fetches actual data and displays SHAs.
5. Inspect changed and impacted services; open edge evidence; view contract and test recommendations.
6. Inspect risk factors, unsupported regions and release recommendation.
7. Download report.
8. For a repo above the browser envelope, follow CLI quickstart or use repository's Action workflow; do not wait for a hosted worker that does not exist.

### 8.3 What is live vs precomputed

| Screen/action | Source of result |
|---|---|
| Landing/sample selector | Static assets |
| Sample scenario report | Precomputed synthetic fixture, labelled |
| Public repository and PR identity | Live GitHub REST metadata |
| Changed files and file statuses | Live GitHub PR files endpoint |
| Actual base/head source and graph | Live archive bytes fetched at actual SHA and parsed in browser Web Worker |
| Contracts/test candidates/risk | Derived deterministically from actual downloaded content and shared engine |
| Large repo fallback | Locally executed CLI or repo-installed GitHub Action |

Do not phrase a bundled sample as “analyzed just now.” Do not show a sample report under a real repository title or PR number. Use a clear mode chip on all result pages: `LIVE ANALYSIS` or `PRECOMPUTED SAMPLE`.

---

## 9. Final deployment verification checklist

Use this checklist at release sign-off. All Critical/High items must pass; a manual item requires a recorded reviewer and date.

### 9.1 Clean-machine setup

- [ ] **Pass:** fresh clone on clean machine installs with Node 24 and `pnpm install --frozen-lockfile` without untracked dependency modifications.
- [ ] **Pass:** `pnpm lint`, `pnpm typecheck`, `pnpm test` and `pnpm build` complete successfully.
- [ ] **Pass:** no secrets or `.env` files are present in Git history or build assets.
- [ ] **Pass:** CLI `changetrace capabilities` lists Java, TypeScript/JavaScript, host support and limits accurately.

### 9.2 Frontend deployment

- [ ] **Pass:** production `pages.dev` root returns HTTP 200 and valid HTML.
- [ ] **Pass:** all JS/CSS/WASM assets load (no 404); each asset under 25 MiB and site under 20,000 files.
- [ ] **Pass:** deep link works after refresh.
- [ ] **Pass:** no console errors, missing sourcemaps or runtime chunk failures.
- [ ] **Pass:** sample demo works with network disabled after site is loaded.
- [ ] **Pass:** responsive layout verified at 375px, 768px and desktop width.

### 9.3 Archive Worker and GitHub integration

- [ ] **Pass:** Worker health endpoint returns release version and no sensitive configuration.
- [ ] **Pass:** allowed origin CORS preflight and GET succeed.
- [ ] **Pass:** non-allowed origin does not receive permissive CORS.
- [ ] **Pass:** worker accepts a valid owner/repo/SHA and streams GitHub archive bytes.
- [ ] **Pass:** arbitrary URL, path traversal, non-GitHub redirect, malformed SHA and non-GET are rejected.
- [ ] **Pass:** archive size, file count, decompressed bytes and compression ratio are bounded in browser/CLI.
- [ ] **Pass:** public PR metadata and changed files resolve without token.
- [ ] **Pass:** rate-limit error displays reset and prevents retry storm.
- [ ] **Pass:** base/head SHAs in report equal GitHub API metadata.

### 9.4 Real PR analysis

- [ ] **Pass:** one previously unregistered public repo+PR is fetched and parsed; not in fixtures.
- [ ] **Pass:** graph shows one direct dependency and one transitive path with correct source locations.
- [ ] **Pass:** OpenAPI changed field yields expected compatibility finding on controlled PR.
- [ ] **Pass:** candidate test(s) are displayed with association evidence and never marked executed.
- [ ] **Pass:** unsupported languages/regions appear in completeness summary.
- [ ] **Pass:** over-limit repo produces safe CLI/Action fallback and never shows a complete report.
- [ ] **Pass:** downloaded JSON validates; Markdown contains source evidence, SHAs and limitation summary.

### 9.5 CLI and GitHub Action

- [ ] **Pass:** `npx @changetrace/cli@<pinned-version> capabilities` works on a clean Node 24 machine.
- [ ] **Pass:** CLI public PR mode and local base/head mode produce expected report.
- [ ] **Pass:** web and CLI canonical report parity tests pass.
- [ ] **Pass:** Action workflow lints and runs on controlled PR; artifact and step summary generated.
- [ ] **Pass:** Action permissions are read-only; no `pull_request_target`; no untrusted repository scripts are run.
- [ ] **Pass:** manual dispatch requires explicit SHAs and fails clearly when missing.
- [ ] **Pass:** fork PR behavior and report artifact retention are tested in GitHub itself.

### 9.6 Security, performance and cost

- [ ] **Pass:** archive malicious fixtures rejected with no filesystem escape or code execution.
- [ ] **Pass:** XSS payload in repository markdown/comments renders as text.
- [ ] **Pass:** source files are not sent to telemetry/LLM; Worker logs do not include archive content.
- [ ] **Pass:** dependency and action pin/audit results reviewed.
- [ ] **Pass:** benchmarks run on named desktop/device with p50/p95 results recorded and limits confirmed.
- [ ] **Pass:** browser cancel stops current worker and clears buffers.
- [ ] **Pass:** Cloudflare account shows Pages/Workers on Free plan; usage within published quotas.
- [ ] **Pass:** no DB, R2, paid Workers, paid Pages Functions, paid CI runners, paid domain or LLM service is enabled.
- [ ] **Pass:** monthly usage review reminder is created outside the codebase (calendar is optional).

### 9.7 Rollback and judge access

- [ ] **Pass:** previous Pages deployment can be restored and old Worker route still responds.
- [ ] **Pass:** Worker can be disabled while sample fixture remains accessible.
- [ ] **Pass:** CLI release and GitHub Action release are pinned and documented.
- [ ] **Pass:** README shows live demo, sample mode, actual PR mode, exact caps, CLI fallback and Action install.
- [ ] **Pass:** a judge using an incognito browser can run sample with no account and public live analysis with no token.
- [ ] **Pass:** live/fixture distinction is prominent and correct throughout screenshots, README and demo video.

---

## 10. Release operating checklist and maintenance

### Before each public release

- Recheck Cloudflare Pages/Workers, GitHub Actions, npm and selected package licensing/current limits.
- Verify `VITE_ARCHIVE_PROXY_URL` points to current production Worker and the allowlist contains only production plus controlled preview origin.
- Run the live controlled repository PR end to end using fresh SHAs.
- Confirm sample fixture schema version and static assets correspond to released engine version.
- Confirm no outstanding Critical/High archive/security bugs.
- Update the app's public capability table and deployment verification date.

### Weekly during contest evaluation

- Inspect Cloudflare Pages build count and Worker request/CPU quotas.
- Run a public PR smoke test at low request frequency.
- Verify GitHub REST API quota and error handling.
- Verify `pages.dev` and Worker endpoints from a second network/browser.
- Check dependency advisories and rotate deployment-only Cloudflare API token if exposed.

### If an optional integration fails

The UI should show a status message with last verification date and a working alternative. Do not obscure failures behind a static screenshot/report. Fixture mode remains available for judge orientation; CLI and Action documentation remain hosted in GitHub README/release independent of Pages.

---

## 11. References and date-stamped verification notes

All provider claims below were checked against official sources on **5 December 2026**. For prices/quotas, the provider can update the page without notice; these are snapshots, not contractual guarantees.

### Cloudflare

- [Pages limits](https://developers.cloudflare.com/pages/platform/limits/) — page last updated 28 Nov 2026: 500 free builds/month, one concurrent build, 20-minute build timeout, 20,000 files/site and 25 MiB single asset.
- [Workers limits](https://developers.cloudflare.com/workers/platform/limits/) — page last updated 25 Nov 2026: 100,000 requests/day, 10 ms Free CPU/request, 128 MiB memory, subrequest and connection limits; spending-limit setting.
- [Workers Streams API](https://developers.cloudflare.com/workers/runtime-apis/streams/) — streaming response/request handling; must still validate real archive redirect flow.
- [Wrangler configuration](https://developers.cloudflare.com/workers/wrangler/configuration/) — Worker config and deployment.
- [Turnstile get started](https://developers.cloudflare.com/turnstile/get-started/) — optional bot challenge; server validates secret.
- [D1 limits](https://developers.cloudflare.com/d1/platform/limits/) — compared, not selected.
- [R2 pricing](https://developers.cloudflare.com/r2/pricing/) — compared, not selected.

### GitHub

- [REST API rate limits](https://docs.github.com/en/rest/using-the-rest-api/rate-limits-for-the-rest-api) — public unauthenticated, authenticated user and Actions token quotas.
- [REST API versions](https://docs.github.com/en/rest/about-the-rest-api/api-versions) — currently supported version `2026-03-10`, used in `.env.example` (verified 5 Dec 2026).
- [REST pull requests API](https://docs.github.com/en/rest/pulls/pulls) — PR metadata and changed-file API (max 3,000 files).
- [Git Trees API](https://docs.github.com/en/rest/git/trees) — recursive tree truncation limits.
- [Repository contents API / archive links](https://docs.github.com/en/rest/repos/contents) — repository content and archive strategy.
- [REST API CORS](https://docs.github.com/en/rest/using-the-rest-api/using-cors-and-jsonp-to-make-requests) — browser-origin support.
- [Trigger workflows](https://docs.github.com/en/actions/how-tos/write-workflows/choose-when-workflows-run/trigger-a-workflow) and [Actions workflow REST API](https://docs.github.com/en/rest/actions/workflows) — manual dispatch requirements.
- [Actions billing](https://docs.github.com/en/billing/concepts/product-billing/github-actions) and [Actions limits](https://docs.github.com/en/actions/reference/limits) — runner availability and runtime.
- [Workflow/action metadata syntax](https://docs.github.com/en/actions/reference/workflows-and-actions/metadata-syntax) — action.yml contract, `runs.using: node24`.
- [GitHub changelog: Node 20 no longer available in Actions](https://github.blog/changelog/2026-09-23-node-20-is-no-longer-available-in-github-actions/) — use the Node 24 Action runtime.
- [GitHub Pages limits](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits) — fallback static hosting.

### Alternatives compared

- [Render free services](https://render.com/docs/free) — 15-minute idle spin-down, about one-minute wake-up, ephemeral filesystem, 750 free instance-hours/month and 30-day free Postgres expiry (verified 5 Dec 2026).
- [Vercel Hobby plan](https://vercel.com/docs/plans/hobby) and [function limits](https://vercel.com/docs/functions/limitations) — personal/non-commercial plan restrictions and function duration; not selected.
- [Netlify pricing](https://www.netlify.com/pricing/) and [credit-based Free plan](https://docs.netlify.com/manage/accounts-and-billing/billing/billing-for-credit-based-plans/credit-based-pricing-plans/) — Free $0, 300 credits/month hard cap; backup static host.
- [Supabase Free pricing](https://supabase.com/pricing) and [Free project pausing](https://supabase.com/docs/guides/platform/free-project-pausing) — 7-day low activity pause behavior; not selected.
- [Neon Free plan update, 2 Oct 2026](https://neon.com/blog/neon-free-plan-1-gb-per-project) and [Neon pricing](https://neon.com/pricing) — 100 projects, 100 CU-hours/project/month and 1 GB/project at time checked; not selected because no database is required.

### Toolchain and distribution

- [Node.js release schedule](https://nodejs.org/en/about/previous-releases) and [Node 24.23.0 LTS](https://nodejs.org/en/blog/release/v24.23.0) (released 30 Nov 2026).
- [pnpm installation/Node compatibility](https://pnpm.io/installation).
- [npm unscoped public package publication](https://docs.npmjs.com/creating-and-publishing-unscoped-public-packages/); scoped package publishing policy should be checked during release.
- [Git](https://git-scm.com/doc), [Docker](https://docs.docker.com/), [Playwright](https://playwright.dev/docs/intro).

### Confidence labels for deployment research

- **Verified:** explicitly documented on official provider/API page on the date above.
- **Inferred:** architecture feasibility derived from documented behavior; still requires end-to-end integration testing.
- **Proposed:** selected deployment choices, caps, caching and run limits; must be benchmarked.
- **Unverified:** provider behavior not found or not confirmed for account-specific conditions; do not rely on it until tested.

No code or deployment has been created by this document. The instructions are an implementation and deployment runbook for the later Codex build.

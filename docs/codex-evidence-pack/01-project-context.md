# 01 — Project Context and Evidence Baseline

## 1. Project identity

**ChangeTrace — PR impact workbench** is a pull-request-centred change-impact and release-confidence tool for multi-module/multi-service repositories.

Its intended evidence chain is:

> Actual base/head PR change → parsed source declarations and relationships → affected modules/consumers and impact paths → OpenAPI compatibility findings → candidate tests and verification gaps → explainable risk/release recommendation.

The product is deliberately deterministic and evidence-based. It is not intended to be an LLM wrapper, a full compiler, a runtime call-graph generator, a CI test runner, a release approval authority, or a general repository execution service.

## 2. Authoritative specifications

| Document | Selected version / role | SHA-256 | Rule |
|---|---|---|---|
| `docs/changetrace-lld.md` | Version 1.0 (design baseline), dated 5 Dec 2026 | Original source SHA-256 `2f575e4ad54b287b91135d0f74bd48648b1b51a426457018acd47b678a60a6b4` (verified before companion-link rename) | Primary implementation contract. It specifies Tree-sitter WASM, 34 functional requirements and CT-001–CT-065. |
| `docs/changetrace-free-deployment-plan.md` | Companion deployment plan | Original source SHA-256 `14b4964e9ad31c403608a332de8902baccd51811942030df431cadf015209397` (verified before companion-link rename) | Informational only during implementation. May guide deployment-ready configuration; does not authorize deployment. |

The LLD hash above matches the exact SHA-256 reported by Codex in the latest user-supplied response. The deployment-plan hash is for the companion file materialized for this evidence-pack preparation; confirm it against the copy committed in the repository if its content has since changed.

### Correct selected architecture

- React + TypeScript + Vite static web UI.
- Browser PR workflow for bounded supported public GitHub repositories, with actual base/head snapshots retrieved by immutable SHA.
- Archive-streaming Cloudflare Worker only; no hosted source-analysis backend.
- Shared deterministic TypeScript analysis engine.
- Tree-sitter WASM adapters for Java, TypeScript/TSX and JavaScript.
- Browser Web Worker, Node.js CLI and GitHub Action as execution surfaces.
- Static, precomputed offline sample reports clearly labelled as fixtures.
- No database, queue, hosted analysis API, paid LLM or repository-code execution in the contest release.

## 3. Model and reasoning configuration

| Field | Recorded value | Evidence status |
|---|---|---|
| Model | GPT 6 Luna for participant-attributed prompts; Session 17 closeout separately reports OpenCode / DeepSeek V4.1 Flash; GPT 6 Luna is participant-specified for Sessions 18–19 | Participant-provided/specified; not telemetry-verified |
| Reasoning effort | High mode for recorded Codex sessions; estimates are labeled separately where historical prompt execution mode is unavailable | Participant-provided for earlier sessions; retrospective estimates for Sessions 18–19 |
| Work type | Multi-session Codex implementation in an existing local clone | Participant-provided via conversation history |
| Runtime | Windows, path previously reported as `D:\\change-trace` | Codex-reported; latest run used the current cloned workspace |

## Deployment state — 15 December 2026

The participant reports a Cloudflare Free deployment without payment details: Pages project **`changetrace`** at [changetrace-3ws.pages.dev](https://changetrace-3ws.pages.dev/) and Worker **`changetrace-archive`** at [changetrace-archive.debarshigupta47.workers.dev](https://changetrace-archive.debarshigupta47.workers.dev/health). A read-only check observed the Pages root responding 200, Worker `/health` returning `{"status":"ok","version":"0.1.0"}`, the deployed JS pointing at that Worker, and a 204 CORS preflight allowing the production Pages origin. These observations are not an end-to-end live PR analysis or account billing audit. See [`docs/deployment-guide.md`](../deployment-guide.md) for the runbook. Deployment was participant-performed/reported; no deployment command was run by Codex in Session 20.

The model and mode values are recorded exactly as supplied by the participant. They are not inferred from source code or represented as OpenAI usage telemetry.

## 4. Contest context and evidence standard

The public GeeksforGeeks Build with Codex page describes a real build, the development journey through deployment, and a repository that can be shown. It does not publish a formal Evidence Pack file structure. The pack therefore uses a practical engineering audit format: prompt history, decisions, implementation records, tests, provenance, limitations and next actions.

The five weighted judging criteria referenced by the participant (Lifecycle 30, Codex fit 25, Model/reasoning discipline 20, Craft 15, Originality 10) are treated as participant-supplied working criteria, not independently confirmed official scoring weights.

## 5. Scope included in this evidence pack

Included: the user's initial implementation mission as preserved in the master prompt, the subsequent continuation prompts, Codex's response excerpts supplied in the conversation, reported code changes, reported validation, implementation decisions and remaining work.

Not included: raw Codex tool-call logs, complete local Git diffs, screenshots, full terminal logs, or Codex internal reasoning traces. The 14 December hosted CI job URL and visible annotation are now recorded, but raw downloadable job logs were not captured. Commit history is reviewed at patch-summary level in `09-commit-history-and-task-reconstruction.md`; retrospective task briefs are labeled and are not passed off as prompt transcripts.

## 6. Main-branch history coverage — refreshed 15 December 2026

The reviewed branch is `main`, HEAD `c6e6d7958c752bddddce3aad60c21e0ed544806f`. The pack covers the initialization commit (`ddd936e`) and commits #1–#19 through that HEAD (20 commits total). It distinguishes Git-observed facts from patch-derived interpretations and reconstructed task briefs. GPT 6 Luna attribution is participant-specified and estimated effort is retrospective, not telemetry.

## 7. Main-branch history coverage — refreshed 15 December 2026

The current local `main` history ends at `c6e6d7958c752bddddce3aad60c21e0ed544806f`. The reviewed history scope is the initialization commit (`ddd936e`) plus commits #1–#19, 20 commits total. The full-hash head, date, per-commit patch scope and provenance labels are in `09-commit-history-and-task-reconstruction.md`. This update reviewed commits #12–#19 against their diffs and cross-checked the earlier entries remained in place.

The working tree also contains an untracked `.pnpm-store/` cache. It is not part of `main`, not included in the evidence pack, and excluded from its manifest. Commit #18 includes a tracked generated-looking `.wrangler/tmp/bundle-H696EP/middleware-loader.entry.ts`; this is recorded as a repository-hygiene item for inspection, not treated as a source feature or as evidence of deployment.

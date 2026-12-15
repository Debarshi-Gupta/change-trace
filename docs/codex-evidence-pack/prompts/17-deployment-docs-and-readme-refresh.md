# Prompt 17 — Deployment documentation and project README refresh

## Verbatim user prompt

> Document all the relevant details related to deployment, providing necessary links. You can create a new .md file for this purpose or reuse existing ones.
>
> Update the readme.md file with all relevant and recent information about the state of the project. The Readme.md file must be as interactive and as creative as possible (you can take reference from [https://github.com/Debarshi-Gupta/incremental-verification-planner](https://github.com/Debarshi-Gupta/incremental-verification-planner) on how I want the readme.md file). You are allowed to create images/GIFs/videos demonstrating how change trace works. You can also run change trace locally/use hosted change trace and capture screenshot/video recordings as a live demonstration of the working of change trace.
>
> At the end, update the codex-evidence-pack with all relevant details about the prompts you think may have been used for deployment, being as detailed as possible.

## Attribution and scope

- **Model:** GPT 6 Luna (participant-specified; not telemetry-confirmed).
- **Reasoning effort:** High (retrospective estimate for reconciling product state, deployment configuration, provider instructions, README narrative, and evidence provenance; not execution telemetry).
- **Date:** 15 December 2026.
- **Requested deliverables:** root README refresh; deployment runbook with relevant provider and project links; evidence-pack updates that distinguish exact prompts from reconstruction.

## Decisions recorded

The README links the live Pages site and synthetic sample while clearly identifying the sample as precomputed. It reports the latest available acceptance and weighted implementation figures with their audit date and explicitly notes that they are not current reruns or a 100% claim. The deployment guide records Cloudflare Pages project identifier `changetrace` separately from its domain `changetrace-3ws.pages.dev`, the Worker endpoint, environment variable, CORS origins, Windows PowerShell deployment commands, smoke checks and known project-name failure mode.

The owner supplied prior deployment steps and Wrangler command output in conversation. Current service reachability and the compiled Worker URL were separately checked read-only. The evidence does not claim a full live pull-request analysis, account billing audit, or hosted CI success. A screenshot capture was reviewed but excluded because it included personal browser chrome and bookmarks.

## Evidence interpretation

The text above is the exact user request for the current work. “Deployment prompts” beyond this request are not asserted as historical verbatim messages. Prompt 18 is a reconstructed task brief based on the user's deployment notes, Wrangler output and screenshot diagnosis described in the conversation. The short task text is explicitly retrospective and should not be treated as original session transcript or hidden reasoning.

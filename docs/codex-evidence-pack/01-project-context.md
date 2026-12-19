# Project Context and Product Boundary

## The problem

A pull-request diff shows changed lines but does not reliably tell reviewers which source modules, API contracts, or candidate tests may be affected. ChangeTrace organizes those questions around one proposed change and links each conclusion to bounded source evidence.

## Product

ChangeTrace analyzes public GitHub pull requests from immutable base and head commit snapshots. It classifies authoritative changed-file metadata, performs bounded syntax-aware parsing, builds a deterministic dependency graph with provenance and confidence, checks a limited set of OpenAPI compatibility rules, discovers candidate tests, and generates JSON and Markdown review reports. The risk score is a deterministic heuristic, not a probability or release approval.

The browser app analyzes downloaded snapshots in a Web Worker. The local CLI and GitHub Action use the same TypeScript analysis engine and contracts. A constrained archive Worker streams public GitHub archives; it does not host source analysis or retain repository contents. Precomputed sample scenarios are separate from live analysis.

## Technical shape

- **Workspace:** pnpm TypeScript monorepo, Node `>=24 <25`, pnpm `10.34.9`.
- **Parser:** Tree-sitter WASM for Java, JavaScript, TypeScript, and TSX; syntax-aware, bounded, and explicit about unresolved semantics.
- **Graph:** deterministic nodes and edges with detector, rule version, confidence, and source evidence; bounded reverse-impact traversal.
- **Contracts and verification:** bounded same-document OpenAPI checks, conservative consumer mapping, candidate tests, and revision-aware coverage evidence. Tests are discovered, never run.
- **Surfaces:** React browser application, local CLI, and Node 24 GitHub Action over one shared analysis core.
- **Reporting:** versioned JSON and Markdown; reports contain provenance and limitations, not source excerpts.

## Repository source of truth

[`docs/changetrace-lld.md`](../changetrace-lld.md) is the product and engineering specification. [`docs/changetrace-free-deployment-plan.md`](../changetrace-free-deployment-plan.md) is informational and does not authorize deployment or publication. The repository [`AGENTS.md`](../../AGENTS.md) defines execution, security, evidence, and dependency boundaries.

## Implementation milestones

The code and commit history show a progression from shared workspace and Tree-sitter parsing, through evidence-bearing graphs and OpenAPI/test evidence, into CLI/Action parity, browser review surfaces, operational hardening, and accuracy remediation. The [timeline](./02-session-timeline.md) and [commit review](./09-commit-history-and-implementation-summaries.md) link those milestones to repository evidence.

## Attribution

Implementation-tool attribution: **OpenAI GPT-6 Luna**, using **Medium and High reasoning-effort modes exclusively**. Prompt records follow the shared template and use the verbatim prompt text. Patch-derived implementation summaries in the commit history are summaries of repository evidence, not prompts. This attribution is not presented as a raw telemetry export.

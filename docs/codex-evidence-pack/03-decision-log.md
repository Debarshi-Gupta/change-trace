# Architecture and Engineering Decisions

The low-level design is authoritative. These decisions summarize the implementation choices visible in the repository and link to formal ADRs where one exists.

| Decision | Choice | Why it fits ChangeTrace | Record |
|---|---|---|---|
| Static-first deployment and shared engine | Static web app, constrained archive proxy, local CLI, and GitHub Action; one deterministic TypeScript core. | Keeps analysis local to the browser or caller’s runner and avoids duplicated semantics or hosted source retention. | [ADR-0001](../adr/0001-static-first-shared-engine.md) |
| Browser UI and graph | React with routed review surfaces and a lazy-loaded interactive graph, paired with a keyboard-accessible list. | Provides visual impact exploration and a navigable non-canvas alternative. | [ADR-0002](../adr/0002-browser-ui-stack.md) |
| Contract identity | Include the source specification path in contract finding and graph identity. | Prevents unrelated OpenAPI documents from sharing an operation identity. | [ADR-0003](../adr/0003-contract-identity.md) |
| Migration scope | Detect and classify migration files without executing them or claiming dialect-aware schema semantics. | Keeps migration risk visible while staying within bounded, source-based analysis. | [ADR-0004](../adr/0004-migration-classification.md) |
| Configuration | Validate declarative configuration and disclose fields the engine does not apply. | Prevents silent configuration drift and excludes executable expressions or remote includes. | [ADR-0005](../adr/0005-config-disposition.md) |
| Shipped Action bundle | Track the generated Action bundle and verify it matches a fresh local build. | GitHub Actions needs a runnable distribution artifact; the guard detects stale output. | [ADR-0007](../adr/0007-tracked-action-bundle.md) |
| CommonJS Tree-sitter runtime | Define `import.meta.url` for the Node bundle as `__filename`. | Preserves `web-tree-sitter` module loading after esbuild bundles the CLI and Action. | [ADR-0008](../adr/0008-cjs-import-meta-define.md) |
| Authoritative PR changed-file list | Use GitHub’s PR file list or local Git diff as the changed-file authority; report snapshot-only divergence separately. | Prevents unrelated base/head snapshot drift from being attributed to the PR. | [ADR-0009](../adr/0009-authoritative-pr-change-list.md) |

## Cross-cutting rules

- Evidence edges retain detector, rule version, confidence, and snapshot references. Unsupported or ambiguous relations remain disclosed; `UNKNOWN` is not downgraded to `LOW`.
- Parsing and impact traversal are bounded and deterministic. The engine does not claim compiler, runtime, reflection, or full framework semantics.
- Candidate tests are recommendations, not execution evidence. Risk is a review heuristic, not release approval.
- Samples remain labelled fixtures and cannot replace a failed live request.
- Public reports omit source excerpts and repository contents.

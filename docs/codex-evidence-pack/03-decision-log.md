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
| Preserve supplied telemetry as evidence | Include the supplied JSONL byte-for-byte, record its source and SHA-256, and qualify what its event types establish. | Retains an inspectable source artifact and prevents summaries from replacing the underlying records. | [Telemetry artifact](./evidence/opentelemetry_changetrace.jsonl); [model and effort analysis](./model-and-reasoning-effort-analysis.md) |
| Define task-level effort consistently | Map the 21 sessions to archived Prompts 1–21 by conversation-start order; use the first completed-response effort as the matrix value and list later values separately. | Session-start settings and completed-response settings can differ. The fixed rule makes the matrix reproducible while preserving in-session changes. | [Model and effort analysis](./model-and-reasoning-effort-analysis.md) |

## Cross-cutting rules

- Evidence edges retain detector, rule version, confidence, and snapshot references. Unsupported or ambiguous relations remain disclosed; `UNKNOWN` is not downgraded to `LOW`.
- Parsing and impact traversal are bounded and deterministic. The engine does not claim compiler, runtime, reflection, or full framework semantics.
- Candidate tests are recommendations, not execution evidence. Risk is a review heuristic, not release approval.
- Samples remain labelled fixtures and cannot replace a failed live request.
- Public reports omit source excerpts and repository contents.

## Evidence and implementation rationale

The engineering history reflects a progression from broad architecture and shared-engine work to bounded feature additions, focused repairs, and documentation refreshes. The initial static-analysis and Git work had interacting parser, graph, provenance, and safety constraints; contract compatibility and coverage work had to preserve uncertainty and revision context; later UI/CI changes had narrower patches and explicit acceptance behavior. These distinctions are why the effort analysis describes High as suitable for the earlier broad tasks and Medium/Low for more localized tasks. This is a task-scope rationale, not a measured proof that effort setting determined quality.

The prompt archive establishes requested scope, the commit review establishes observed implementation changes, and the telemetry artifact establishes recorded model/effort/event metadata. The validation ledger separately establishes completed local checks. In particular, prompt text, telemetry events, and commits have different granularity: one session (Prompt 12) has three prompt events, and later repository commits #21–#23 have no archived prompt text among the supplied 21 prompt records. Neither mapping is filled by inventing prompt content.

The raw telemetry export is primary evidence for recorded event fields, not a product-validation log. Tool-result events can show commands and outputs captured in a session, but this ledger does not promote every recorded command into a current validation claim. Product checks remain tied to the explicit validation records and report artifacts in the validation ledger.

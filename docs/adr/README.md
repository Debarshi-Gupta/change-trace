# Architecture decision records

| ADR | Title | Status |
| --- | --- | --- |
| [0001](0001-static-first-shared-engine.md) | Static-first shared analysis engine | Accepted |
| [0002](0002-browser-ui-stack.md) | Browser UI stack and bundle budget | Accepted |
| [0003](0003-contract-identity.md) | Contract finding and operation-node identity | Accepted |
| [0004](0004-migration-classification.md) | Bounded migration classification | Accepted |
| [0005](0005-config-disposition.md) | Declarative config field dispositions | Accepted |
| [0007](0007-tracked-action-bundle.md) | Tracked Action bundle and reproducibility | Accepted |
| [0008](0008-cjs-import-meta-define.md) | CJS bundle `import.meta.url` define for Tree-sitter | Accepted |

ADR-0006 (deployment topology) is deferred until WP-12 is authorized.

New records use the following template.

```markdown
# ADR NNNN: Title

- **Status:** Proposed | Accepted | Superseded
- **Context:** Why a decision is required.
- **Decision:** What was chosen, with bounded scope.
- **Consequences:** What becomes easier, harder, disclosed, or explicitly unsupported.
```

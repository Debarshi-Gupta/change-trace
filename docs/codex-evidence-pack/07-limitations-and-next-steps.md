# Product boundaries

ChangeTrace reports deterministic, bounded static evidence. It does not execute repository code or tests, generate runtime call graphs, prove that candidate tests are adequate, scan for security vulnerabilities, or approve releases.

Parsing and dependency inference are limited to supported Java, JavaScript, TypeScript, and TSX syntax and the capabilities disclosed by each report. Dynamic dispatch, reflection, generated code, ambiguous imports, external dependencies, unsupported syntax, and traversal limits can leave relationships unresolved. `UNKNOWN` evidence remains distinct from low confidence. OpenAPI checks implement a bounded compatibility rule set and do not claim complete protocol semantics.

Candidate test associations identify files that may be relevant; they do not show that those tests ran. Coverage is credited only with matching revision evidence. `COMPLETE`, `PARTIAL`, and `INSUFFICIENT` describe the evidence collected for an input, not complete understanding of its repository.

Browser sample scenarios are precomputed fixtures and visibly separate from live analysis. A failed live analysis does not fall back to a fixture. The current supported behavior and the three observed PR outcomes are documented in the [capability map](./05-requirement-and-progress-status.md) and [validation ledger](./04-validation-ledger.md).

# ADR 0003: Contract finding and operation-node identity

- **Status:** Accepted
- **Context:** OpenAPI 3.0/3.1 discovery can find more than one spec in a repository, and two specs may declare the same method and path. The earlier identity scheme used only the rule and operation, so findings from different specs could collide, the graph had a single `API_OPERATION:<operation>` node, and `changedNodeIds` pointed at the first contract change in the report rather than the finding's own spec.
- **Decision:**
  - Finding IDs are `openapi:${ruleId}:${safeSpecPath}:${safeKey}`.
  - Operation nodes are `API_OPERATION:${specPath}:${operation}`.
  - Each contract finding records its `specPath` and sets `changedNodeIds` to `FILE:${specPath}` plus that finding's own operation node.
  - Evidence IDs already include the spec path and snapshot SHA and are unchanged.
  - `safeSpecPath` replaces characters outside `A-Za-z0-9_.:-` with `_`; the original path remains in `specPath`, `FILE:${specPath}` nodes, and evidence.
- **Consequences:** Multi-spec repositories keep distinct findings, nodes, impact seeds, and impact-path links. Report consumers that keyed on the old unscoped ID must migrate; the schema version and this record provide the migration note. A two-spec fixture asserts distinct IDs and no cross-spec paths.

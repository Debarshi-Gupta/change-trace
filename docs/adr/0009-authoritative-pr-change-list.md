# ADR-0009: Treat PR change metadata as authoritative

- **Status:** Accepted
- **Date:** 2026-12-16
- **Context:** ChangeTrace obtains exact base/head snapshots and separately obtains the PR's changed-file list. A PR branch may be behind or diverge from the current base. In that case, comparing every path in the two snapshots can label changes made on the base branch since the fork point as changes introduced by the PR. Validation of `egoist/tsup#1429` found this concrete mismatch: GitHub listed 2 PR files while direct snapshot differencing classified 18 paths.
- **Decision:** For GitHub and local-Git analyses, use the authoritative changed-file metadata as the sole source of PR changed paths. Continue indexing both snapshots for graph context. Record the number of differing snapshot paths outside the authoritative list as a warning and diagnostic counter. Do not count those paths as PR changes or derive PR findings from them. Internal inputs without a declared source retain snapshot-diff fallback behavior for fixtures and adapters that do not provide diff metadata.
- **Consequences:** Reports may contain a branch-divergence warning while correctly limiting changed-file totals to the PR metadata. Incomplete/truncated metadata remains explicitly incomplete; it must not be presented as complete change coverage. The LLD FR-005 and live-analysis flow now state this rule.
- **Evidence:** Regression test in `packages/analysis-core/src/index.test.ts`; public PR replay recorded in the 2026-12-16 evidence session. No analyzed repository scripts or tests are executed.

# Remaining implementation plan

This plan is based on the supplied ChangeTrace LLD v1.0 (SHA-256 `2F575E4AD54B287B91135D0F74BD48648B1B51A426457018ACD47B678A60A6B4`) and the source/test audit in [`implementation-audit.md`](implementation-audit.md). It does not imply that listed behavior exists or has passed acceptance.

## P0 — complete the actual-change-to-evidence path

1. **Ingestion and inventory boundaries (FR-001–007; CT-005–020, CT-053, CT-061).** Closed/merged state, missing fork head, three-page pagination, archive symlink/ratio/count limits and LFS-pointer classification have direct fixtures. LCOV/JaCoCo artifacts are now retained as bounded snapshot files. Add paired Node archive acceptance, stream truncation, broader path collisions, submodule gitlinks, full change classifications, migrations, binary inventory and a controlled public PR check.
2. **Syntax and graph completeness (FR-008–013; CT-021–029).** Reverse impact follows head graph edges; baseline edges remain evidence-only context. Traversal bounds disclose truncation; unresolved imports, inheritance and calls now have explicit UNKNOWN edges with source locations. Add broader resolver cases, two-child Maven fixture, traversal property checks, config precedence and additional required module discovery.
3. **Review workflow (FR-018–025, FR-029–031; CT-041, CT-046–054).** Live edge evidence is selectable by keyboard or pointer; bounded PR patch hunks render from ephemeral browser state and missing patches receive a metadata-only fallback. Complete base/head source navigation, graph-path highlighting, cancellation coverage and capability disclosure. Keep sample data labelled and separate from live snapshots. Validate accessibility and responsive behavior.
4. **Evidence and recommendation (FR-018–020; CT-041, CT-043–047).** Prior acceptance checks cover combined breaking-contract/consumer/no-test and unsupported-scope `INSUFFICIENT_EVIDENCE`. Markdown exports contract mapping confidence, impact paths, tests, gaps, risk, coverage revision state and evidence metadata without source excerpts. Expand report round trips and keep coverage adjustments disabled without matching head SHA.

## P1 — finish contracts, tests and execution surfaces

1. **OpenAPI and consumer mapping (FR-014–016; CT-030–038).** Exact imported operationId calls now link AST source evidence, caller nodes, API operation nodes, and impact paths; name/path matches are Possible. JSON/YAML 3.0/3.1, response status removal, request type/enum/nullability narrowing and response nullability/format are covered. Add provider/consumer config precedence, parameter and remaining compatibility rules, safe spec discovery and broader operation/ref fixtures.
2. **Test and coverage association (FR-017–018; CT-039–042).** Direct uniquely resolved imports from JUnit/Vitest-style tests link to changed source with explicit import evidence; convention-only matches remain lower confidence, and missing-test wording is scoped to the indexed snapshot. Bounded LCOV/JaCoCo parsing accepts only reports with an explicit head-SHA match for risk deductions. Add configured-current declarations, direct revision acceptance checks and broader association cases.
3. **CLI and Action parity (FR-027–028; CT-055–058, CT-065).** Automate immutable changed-commit CLI acceptance, Action metadata/permission checks, dispatch input failures and canonical report/output parity across browser, CLI and Action.
4. **Diagnostics, cache and security evidence (FR-026, FR-032; CT-059–064).** Cover IndexedDB engine/schema/config isolation, TTL/quota/corruption and source non-retention; rate limits/retries/redaction; malicious input, AsyncAPI disclosure and complete versioned capability output.
5. **Release preparation only.** Review Pages/Worker config, SPA headers/fallback, package and Action bundles, and future manual runbook. Keep deployment `NOT DEPLOYED`; perform no cloud or publishing operations.

## Evidence gates

- A CT case is Pass only with direct acceptance evidence and a named test/check result. Builds and unrelated tests do not qualify.
- Run pinned Node `>=24 <25` and pnpm `10.34.9`; do not use commands against analyzed repositories.
- Measure performance and coverage before comparing with LLD targets. Do not invent benchmark results.
- Keep FR-033 (P2) and FR-034 (P3) deferred as specified.

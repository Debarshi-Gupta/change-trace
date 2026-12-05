# Remaining implementation plan

This plan is based on the supplied ChangeTrace LLD v1.0 (SHA-256 `2F575E4AD54B287B91135D0F74BD48648B1B51A426457018ACD47B678A60A6B4`) and the source/test audit in [`implementation-audit.md`](implementation-audit.md). It does not imply that listed behavior exists or has passed acceptance.

## P0 — complete the actual-change-to-evidence path

1. **Ingestion and inventory boundaries (FR-001–007; CT-005–020, CT-053, CT-061).** Add direct fixtures for closed/merged PRs, missing fork heads, three-page pagination, archive pairs and stream truncation, symlink/ratio/count limits, LFS/submodules, full change classifications, migration detection and binary/unsupported inventories. Exercise public GitHub ingestion against a controlled, non-fixture PR when network access is available.
2. **Syntax and graph completeness (FR-008–013; CT-021–029).** Extend only the bounded Tree-sitter extraction/resolution defined by the LLD. Preserve ambiguity evidence; add overload candidate sets, Maven multi-module and graph boundary/property tests. Resolve configuration precedence and any explicitly required module discovery.
3. **Review workflow (FR-018–025, FR-029–031; CT-041, CT-046–054).** Complete live graph/path selection, source diff and missing-patch fallback, exact evidence navigation, cancellation coverage and capability disclosure. Keep sample data labelled and separate from live snapshots. Validate accessibility and responsive behavior.
4. **Evidence and recommendation (FR-018–020; CT-041, CT-043–047).** Complete verification-gap scope, risk-factor table coverage, deterministic recommendation cases, and report evidence/golden tests without claiming tests were run.

## P1 — finish contracts, tests and execution surfaces

1. **OpenAPI and consumer mapping (FR-014–016; CT-030–038).** Complete the specified compatibility rules and fixtures beyond the newly covered response-property and enum cases, including status/auth details and source-backed consumer evidence. Distinguish exact source links from name-only possibilities. Unsupported references/regions must remain explicit.
2. **Test and coverage association (FR-017–018; CT-039–042).** Direct uniquely resolved imports from JUnit/Vitest-style tests now link to changed source with explicit import evidence; convention-only matches remain lower confidence, and missing-test wording is scoped to the indexed snapshot. Add coverage revision checks and broader association/configuration cases.
3. **CLI and Action parity (FR-027–028; CT-055–058, CT-065).** Automate immutable changed-commit CLI acceptance, Action metadata/permission checks, dispatch input failures and canonical report/output parity across browser, CLI and Action.
4. **Diagnostics, cache and security evidence (FR-026, FR-032; CT-059–064).** Cover IndexedDB engine/schema/config isolation, TTL/quota/corruption and source non-retention; rate limits/retries/redaction; malicious input, AsyncAPI disclosure and complete versioned capability output.
5. **Release preparation only.** Review Pages/Worker config, SPA headers/fallback, package and Action bundles, and future manual runbook. Keep deployment `NOT DEPLOYED`; perform no cloud or publishing operations.

## Evidence gates

- A CT case is Pass only with direct acceptance evidence and a named test/check result. Builds and unrelated tests do not qualify.
- Run pinned Node `>=24 <25` and pnpm `10.34.9`; do not use commands against analyzed repositories.
- Measure performance and coverage before comparing with LLD targets. Do not invent benchmark results.
- Keep FR-033 (P2) and FR-034 (P3) deferred as specified.

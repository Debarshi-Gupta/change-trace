# ADR 0005: Declarative config field dispositions

- **Status:** Accepted
- **Context:** `.changetrace.yml` is declarative and schema-validated. The engine previously accepted several fields and silently ignored them, so users could believe a limit, ignore rule, or language override was applied when it was not. The LLD forbids executable configuration and requires unsupported input to be explicit.
- **Decision:**
  - Applied by the shared engine: `services.*.roots`, `modules.*.roots`, `services.*.apiSpecs`, top-level `apiSpecs`, `services.*.consumes` (declared contract consumers), `analysis.maxImpactDepth`, `analysis.includePossibleEdges`, and `coverage.currentReports`.
  - Rejected with a diagnostic warning in this engine version, never silently ignored: `ignore.paths`, `analysis.maxFiles`, `analysis.maxSourceBytes`, `languageOverrides`, `provider`, and `tests`.
  - Runtime flags remain authoritative for file/byte limits and ignore patterns: CLI `--ignore`, `--languages`, and archive limits, or the equivalent Action inputs.
  - Unknown keys are reported as warnings. No shell expression, remote include, or repository code is evaluated.
  - The config override supplied by CLI/Action replaces the snapshot file and its provenance is disclosed in `diagnostics.warnings`.
- **Consequences:** A validated-but-unapplied field is visible to users and operators instead of changing behaviour invisibly. Implementing those fields later requires superseding this ADR and adding precedence tests; until then the warning text points to the runtime option that does work.

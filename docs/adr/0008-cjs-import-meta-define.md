# ADR 0008: CJS bundle `import.meta.url` define for Tree-sitter initialization

- **Status:** Accepted (defect D-12 closeout, 13 December 2026)
- **Context:** The CLI and Action ship as esbuild CJS bundles. `web-tree-sitter` initializes its Emscripten runtime by calling `createRequire(import.meta.url)`. esbuild's CJS output replaces `import.meta` with `{}`, so `createRequire(undefined)` throws inside `Parser.init`. The parser adapter caught that error and reported every changed source as unreadable, producing a false `INSUFFICIENT` report with no symbols, edges or impact paths. Source-level tests did not see it because they ran through Vitest/ESM, not the shipped bundle.
- **Decision:**
  - Build both `packages/cli` and `action` with `--define:import.meta.url=__filename`.
  - `scripts/check-action-dist.mjs` uses the same define when it performs the fresh-build comparison.
  - `packages/cli/src/cli-subprocess.test.ts` runs the shipped bundle and asserts `parserErrors === 0`, TypeScript in `supportedLanguages`, real symbol changes and no `SYMBOL_MAPPING_UNRESOLVED` for a fixture.
  - `action/src/dist-smoke.test.ts` rejects a bundle containing `import_meta.url` and checks the expected `createRequire3(__filename)` form.
- **Consequences:** The shipped bundles initialize the parser on Node 24. The define is a build-time assumption: if esbuild changes its CJS shim name, the secondary assertion in the dist smoke test must be updated, while the primary `import_meta.url` absence check still guards the defect. Any bundler or module-format change must re-run the real-bundle parser regression, not only source tests. Fixture and real-PR evidence from before this fix are invalid and were discarded.

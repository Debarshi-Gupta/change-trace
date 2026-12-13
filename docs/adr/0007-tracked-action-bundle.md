# ADR 0007: Tracked Action bundle and reproducibility

- **Status:** Accepted (participant decision, 11 December 2026)
- **Context:** GitHub JavaScript Actions execute `runs.main` from the repository, so a checkout without a bundled `action/dist/index.js` cannot run. The bundle previously drifted from source because nothing compared a rebuild with the tracked output.
- **Decision:**
  - Track `action/dist/index.js` and the five grammar/runtime WASM assets.
  - `pnpm build:action` rebuilds them.
  - `scripts/check-action-dist.mjs` rebuilds into a temporary directory and compares SHA-256 per file; it fails when the tracked bundle differs, is missing, or contains an extra file. It never rewrites `action/dist`, so a stale bundle is reported instead of silently repaired.
  - `pnpm verify` runs lint, typecheck, tests, and this dist check. CI runs the dist check after `pnpm build`.
- **Consequences:** A consumer can run the Action from a checkout and a release SHA. Every source change that affects the bundle must include the regenerated bundle or CI fails. The check is byte-exact, so esbuild/WASM versions are pinned by the lockfile and must be updated deliberately.

# Session Record 03 — Graph/OpenAPI Hardening Response

**Evidence type:** Codex-reported response pasted by the participant.  
**Stage:** Corrected implementation against selected LLD v1.0.

> The latest source changes improve the evidence graph and OpenAPI reference handling, and the production build and browser E2E suite pass. **The repository is still incomplete against its P0/P1 scope and is not release-ready.**
>
> The selected `CHANGETRACE_LLD.md` is version **1.0 (design baseline)**, SHA-256 `2F575E4AD54B287B91135D0F74BD48648B1B51A426457018ACD47B678A60A6B4`. It specifies Tree-sitter and **65 cases, CT-001–CT-065**. That conflicts with a pasted continuation prompt’s description of a v1.0.0, 115-case JavaParser/TypeScript Compiler API draft; Codex followed the supplied LLD.
>
> Changes: retained graph evidence and dependency edges from both base and head snapshots, including imports removed in head; added conservative local `CALLS` edges only where a unique declaration match exists; added evidence-backed Maven module nodes and labelled heuristic directory groupings; hardened local OpenAPI `$ref` handling for external references, missing/malformed pointers, cycles and depth limits; withheld symbol comparisons when required parsing is missing or has diagnostics.
>
> Validation: `pnpm typecheck`, `pnpm test` (**55 tests**), `pnpm lint`, `pnpm build`, and `pnpm test:e2e` (**3 Chromium tests**) passed. Vite reported two upstream `eval` warnings from `web-tree-sitter`.
>
> Completion estimate: about **40% P0/P1 complete**. CT audit: **21 Pass, 16 Partial, 28 Unverified**; strict verified coverage 21/65 (32.3%). Real public PR, Action execution, security fuzzing and performance benchmarks remained unverified.
>
> No deployment, publication, staging, commit, push, PR, tag or release occurred. The reported final tree had seven modified files and no staged changes; `git diff --check` passed.

## Observable rationale

This pass corrected the specification mismatch by checking the actual document hash and using the selected Tree-sitter architecture. The graph changes deliberately preserved base-side evidence so removals could be explained. `CALLS` edges were constrained to unique local declaration matches to avoid inventing targets for ambiguous overloads. OpenAPI `$ref` handling was hardened without fetching external URLs, reducing SSRF exposure and non-deterministic network behavior. Comparisons were withheld when parser evidence was incomplete.

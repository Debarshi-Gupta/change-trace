# ChangeTrace impact report

- Repository: `acme/app`
- Pull request: #7 — Update order client
- Base SHA: `aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa`
- Head SHA: `bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb`
- Engine: `0.1.0` | Schema: `1.0`
- Analysis: **PARTIAL**

## Release recommendation: READY_FOR_VERIFICATION
Risk index: **4/100** — This score is a deterministic review heuristic, not a calibrated probability of failure or release safety.

## Summary
- Changed files: 1
- Changed symbols: 1
- Impacted services: 0
- Candidate tests: 2
- Tests executed by ChangeTrace: 0

## Findings
### MEDIUM: Changed signature reaches a local consumer

The indexed import graph links a local consumer to the changed source.
- Confidence: PROBABLE
- Evidence IDs: ev:call
- Next step: Run the recommended tests in the repository's own CI.

## Contract findings
No contract findings were generated.

## Impact paths
- FILE:src/order.ts → FILE:src/cart.ts (depth 1; CONFIRMED; edges: import:src/cart.ts-&gt;FILE:src/order.ts)

## Candidate tests
- src/order.test.ts — Vitest; CONFIRMED; Direct static import of changed source; this confirms the import only, not test execution or assertions.; evidence: ev:import
- src/order.spec.ts — Vitest; PROBABLE; Matching source/test file name convention; evidence: None

## Recommended tests
1. src/order.test.ts — DIRECT_SYMBOL_REFERENCE; CONFIRMED; Vitest
2. src/order.spec.ts — PATH_CONVENTION; PROBABLE; Vitest

## Tests executed
0 tests were executed by ChangeTrace. Candidate and recommended tests are suggestions for the developer's own verification.

## Verification gaps
- No matching test found in the indexed scope for src/cart.ts. This is not proof that no test exists outside the indexed snapshot. (node FILE:src/cart.ts; evidence: None)

## Coverage evidence
- **CURRENT** — coverage/lcov.info; revision `bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb`; changed files with matched line hits: src/order.ts; hit lines: 1. Matching report revision; line hits identify changed executable lines only and do not establish assertion quality or test success.

## Risk factors
- CONFIRMED_IMPACT: +4

## Evidence index
- ev:import — src/order.test.ts:3:1; AST_IMPORT; snapshot bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb
- ev:call — src/cart.ts:12:5; AST_CALL; snapshot bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb
- ev:coverage:bbbbbbbbbbbb:coverage/lcov.info — coverage/lcov.info; COVERAGE_FILE; snapshot bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb

## Limitations
- Static syntax analysis only; compiler and runtime semantics are not established.
- Tests were discovered but not executed.
- Candidate tests are suggestions and were not executed.

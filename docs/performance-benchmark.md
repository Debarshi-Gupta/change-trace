# Browser archive caps benchmark — measured results

**Task:** implementation plan 2.10 (NFR-002 / NFR-004)
**Measured:** 7 December 2026 by Codex (OpenAI GPT-6 Luna, High reasoning — participant-reported attribution)
**Status:** repository-observed single-run measurements from `packages/runtime-browser/src/caps-benchmark.test.ts`

## Scope and honesty rules

- These are **parse-only micro-measurements** of the bounded ZIP snapshot parser on synthetic fixtures. They are not end-to-end analysis timings, not browser measurements, and **not performance claims**. The LLD (§21.2) requires median and p95 on a named device before any performance claim; this run is a **single pass per cap**, so no median/p95, no NFR-001 timing claim, and no guarantee about the ≤2 s fixture or ≤90 s live-analysis targets is made or implied.
- All numbers below are **repository-observed** (test output of the run recorded in `docs/codex-evidence-pack/04-validation-ledger.md`). Nothing here is Codex-estimated.
- The benchmark only measures `parseZipSnapshot` (decompress → validate → classify → hash). Fixture construction (`zipSync`) is executed **outside** the timers.

## Environment

| Item | Value |
|---|---|
| OS | Microsoft Windows NT 10.0.26300.0 (Windows 11 build 26300) |
| CPU | Intel Core i5-10210U @ 1.60 GHz (4 cores / 8 threads) |
| RAM | ~7.8 GB |
| Node.js | v24.23.0 (fnm-managed, required `>=24 <25`) |
| pnpm | 10.34.9 |
| Test runner | Vitest 3.2.4 |
| ZIP library | fflate 0.8.2 |
| Method | `performance.now()` timers around `await parseZipSnapshot(...)`, one run per cap, printed by the test as `[caps-benchmark] …` |

## Fixtures

- **Compressed-input cap:** a raw `Uint8Array` of `maxCompressedBytes + 1` zero bytes (rejected before any decompression).
- **Entry cap:** 20,000 (and 20,001) empty `.txt` entries in 50 directories — empty entries exercise per-entry bookkeeping, not text decoding.
- **Selected-file cap:** 1,500 (and 1,501) tiny TypeScript files (`export const valueN = N;`) under `root/src/`.
- **Selected-text cap:** 40 × 512 KiB segments of deterministic **source-like moderate-entropy text** (≈40:1 compression, far below the 100:1 per-entry guard) so the 20 MiB selected-text cap is reachable inside the 15 MiB compressed cap — see Rework below.
- **Single-file cap:** one deterministic **incompressible** 512 KiB + 1 byte file (compressible content would otherwise shrink below the cap).

## Measured results (single run each)

Browser baseline limits from `BROWSER_ARCHIVE_LIMITS` (LLD NFR-002) were **not adjusted** — each cap enforced within bounded time:

| Cap under test | Fixture | Result | Time |
|---|---|---|---|
| Compressed input ≤ 15 MiB | 15 MiB + 1 byte raw input | Rejected `ARCHIVE_TOO_LARGE` before parsing | **5 ms** |
| Entries ≤ 20,000 | 20,000 entries | Parsed; `stats.entries = 20,000` | **321 ms** |
| Entries ≤ 20,000 | 20,001 entries | Rejected `ARCHIVE_TOO_LARGE` | **4 ms** |
| Selected files ≤ 1,500 | 1,500 `.ts` files | Parsed; `selectedFiles = 1,500` | **207 ms** |
| Selected files ≤ 1,500 | 1,501 `.ts` files | Rejected `ARCHIVE_TOO_LARGE` | **198 ms** |
| Selected text ≤ 20 MiB | 40 × 512 KiB source-like files | Parsed; `selectedBytes = 20 MiB` | **1,662 ms** |
| Selected text ≤ 20 MiB | 20 MiB + one 512 KiB file | Rejected `ARCHIVE_TOO_LARGE` | **1,618 ms** |
| Single file ≤ 512 KiB | 512 KiB + 1 byte incompressible file | Skipped `source_file_too_large`, no bytes analyzed | **0 ms** |

Notes on the numbers:

- Rejection paths that short-circuit (compressed size, entry overflow, single-file skip) are single-digit milliseconds; the two heavy cases are parsing exactly at the 20 MiB selected-text cap and rejecting one byte/file over it, both ≈1.6 s on this laptop-class CPU — the dominant cost is hashing/decoding 20 MiB of text, and the over-cap case rejects only after the accepted prefix has been processed.
- The 1,501-file rejection (198 ms) costs about the same as the 1,500-file parse (207 ms) because the cap trips at the last entry.
- These are local, single-run, parse-only figures on one machine. They justify keeping the caps as-is (every cap is enforced in bounded time with no unbounded work before rejection); they do **not** establish p50/p95, browser-device, or end-to-end performance.

## NFR mapping

| NFR | What this run covers | What it does not cover |
|---|---|---|
| NFR-001 performance | Nothing — no end-to-end timing measured | ≤2 s fixture, ≤90 s live, 150 s hard timeout remain unmeasured |
| NFR-002 repository limits | All six browser caps enforced and timed (15 MiB / 20,000 entries / 1,500 files / 20 MiB / 512 KiB) | Graph limits (NFR-003) |
| NFR-003 graph limits | Not in scope (Stage 4) | ≤15,000 nodes / ≤60,000 edges |
| NFR-004 PR limits | Browser 100-file cap enforced behaviorally: `apps/web` rejects >100 changed files with `REPOSITORY_LIMIT_EXCEEDED` and no partial report (automated test, `live-results.test.tsx`); GitHub 3,000-file / 30-page metadata cap verified in `github-client` tests (CT-010) | Timing of those paths (not measured) |

## Rework recorded during this benchmark

1. **Incompressible fixture masked the selected-text cap (first run failed).** The 20 MiB selected-text fixture was initially built from incompressible pseudo-random text; the resulting ZIP exceeded the 15 MiB *compressed* cap, so the parser rejected on `maxCompressedBytes` instead of exercising `maxSelectedTextBytes`. Fixed by switching that fixture to moderate-entropy source-like text (measured per-entry ratio ≈ 4, well under the 100:1 guard) and moving all `zipSync` construction outside the timers. This is a fixture-design correction, not a cap change; no production limit was tuned as a result of the benchmark.

## Reproducing

```powershell
fnm env --shell powershell | Out-String | Invoke-Expression; fnm use 24
pnpm --filter @changetrace/runtime-browser test
```

The benchmark prints one `[caps-benchmark] <label>: <ms> ms` line per case; timings vary run-to-run and machine-to-machine.

## Node parse-budget scale (11 December 2026)

**Task:** remediation plan 2.3 (D-05 / NFR-002).
**Measured by:** Codex, OpenAI GPT-6 Luna (developer-confirmed; Medium/High only), on the same environment as above (Node v24.23.0 on Node 24).
**Source:** `packages/runtime-node/src/parse-scale.test.ts` prints `[parse-scale] 10,000 files parsed in <ms> ms`.

| Cap under test | Fixture | Result | Time |
|---|---|---|---|
| Node/CLI/Action parse budget ≤ 10,000 | 10,000 tiny TypeScript files (`export const valueN = N;`) | All 10,000 parsed; `skippedByCap = 0` | **1,726 ms** |

This confirms the Node/CLI/Action parse cap equals `NODE_ARCHIVE_LIMITS.maxSelectedFiles` (10,000) and that the earlier silent slice is gone: the adapter reports the full candidate count and returns zero omissions at the cap. It is a single local run of tiny files, not an end-to-end or real-repository timing, and does not establish the NFR-001 fixture/live targets.


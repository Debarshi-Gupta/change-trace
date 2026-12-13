import { describe, expect, it } from "vitest";
import { strToU8, zipSync } from "fflate";
import { BROWSER_ARCHIVE_LIMITS, parseZipSnapshot } from "./index";

const sha = "a".repeat(40);

function record(label: string, startedAt: number): void {
  console.log(`[caps-benchmark] ${label}: ${(performance.now() - startedAt).toFixed(0)} ms`);
}

/** Deterministic incompressible printable text so the compression-ratio guard never masks the cap under test. */
function pseudoRandomText(length: number): string {
  let state = 0x9e3779b9;
  let out = "";
  for (let index = 0; index < length; index++) {
    state ^= state << 13; state >>>= 0;
    state ^= state >>> 17;
    state ^= state << 5; state >>>= 0;
    out += String.fromCharCode(33 + (state % 94));
  }
  return out;
}

/** Moderate-entropy source-like text: compresses like real source (needed to exercise the 20 MiB selected-text cap inside the 15 MiB compressed cap) while staying far below the per-entry ratio guard. */
function sourceLikeText(length: number): string {
  const words = ["alpha", "bravo", "charlie", "delta", "echo", "foxtrot", "golf", "hotel", "india", "juliet"];
  let state = 0x9e3779b9;
  let out = "";
  while (out.length < length) {
    state ^= state << 13; state >>>= 0;
    state ^= state >>> 17;
    state ^= state << 5; state >>>= 0;
    out += `${words[state % words.length]} ${state % 100000} validates bounded archive caps; `;
  }
  return out.slice(0, length);
}

describe("browser archive caps benchmark (NFR-002)", () => {
  it("rejects compressed input above 15 MiB before parsing", async () => {
    const oversized = new Uint8Array(BROWSER_ARCHIVE_LIMITS.maxCompressedBytes + 1);
    const startedAt = performance.now();
    await expect(parseZipSnapshot(oversized, sha)).rejects.toMatchObject({ code: "ARCHIVE_TOO_LARGE" });
    record("15 MiB + 1 byte compressed input rejected", startedAt);
  }, 30_000);

  it("parses exactly 20,000 entries and rejects 20,001", async () => {
    const atCap: Record<string, Uint8Array> = {};
    for (let index = 0; index < BROWSER_ARCHIVE_LIMITS.maxEntries; index++) atCap[`dir${index % 50}/entry${index}.txt`] = strToU8("");
    const archive = zipSync(atCap);
    const startedAt = performance.now();
    const snapshot = await parseZipSnapshot(archive, sha);
    record("20,000 entries parsed", startedAt);
    expect(snapshot.stats.entries).toBe(BROWSER_ARCHIVE_LIMITS.maxEntries);
    expect(snapshot.files).toHaveLength(0);

    const overCap = zipSync({ ...atCap, "overflow/entry.txt": strToU8("") });
    const rejectStartedAt = performance.now();
    await expect(parseZipSnapshot(overCap, sha)).rejects.toMatchObject({ code: "ARCHIVE_TOO_LARGE" });
    record("20,001 entries rejected", rejectStartedAt);
  }, 60_000);

  it("parses exactly 1,500 selected source files and rejects 1,501", async () => {
    const atCap: Record<string, Uint8Array> = {};
    for (let index = 0; index < BROWSER_ARCHIVE_LIMITS.maxSelectedFiles; index++) atCap[`root/src/Module${index}.ts`] = strToU8(`export const value${index} = ${index};`);
    const archive = zipSync(atCap);
    const startedAt = performance.now();
    const snapshot = await parseZipSnapshot(archive, sha);
    record("1,500 selected files parsed", startedAt);
    expect(snapshot.stats.selectedFiles).toBe(BROWSER_ARCHIVE_LIMITS.maxSelectedFiles);
    expect(snapshot.files).toHaveLength(BROWSER_ARCHIVE_LIMITS.maxSelectedFiles);

    const overCap = zipSync({ ...atCap, "root/src/Overflow.ts": strToU8("export const overflow = true;") });
    const rejectStartedAt = performance.now();
    await expect(parseZipSnapshot(overCap, sha)).rejects.toMatchObject({ code: "ARCHIVE_TOO_LARGE" });
    record("1,501 selected files rejected", rejectStartedAt);
  }, 60_000);

  it("parses exactly 20 MiB of selected text and rejects 20 MiB plus one file", async () => {
    const chunk = sourceLikeText(BROWSER_ARCHIVE_LIMITS.maxFileBytes);
    const atCap: Record<string, Uint8Array> = {};
    for (let index = 0; index < 40; index++) atCap[`root/src/segment${index}.ts`] = strToU8(chunk);
    const archive = zipSync(atCap);
    expect(archive.byteLength).toBeLessThan(BROWSER_ARCHIVE_LIMITS.maxCompressedBytes);
    const startedAt = performance.now();
    const snapshot = await parseZipSnapshot(archive, sha);
    record("20 MiB selected text parsed", startedAt);
    expect(snapshot.stats.selectedBytes).toBe(BROWSER_ARCHIVE_LIMITS.maxSelectedTextBytes);
    expect(snapshot.files).toHaveLength(40);

    const overCap = zipSync({ ...atCap, "root/src/segment40.ts": strToU8(chunk) });
    const rejectStartedAt = performance.now();
    await expect(parseZipSnapshot(overCap, sha)).rejects.toMatchObject({ code: "ARCHIVE_TOO_LARGE" });
    record("20 MiB + 1 file rejected", rejectStartedAt);
  }, 60_000);

  it("skips a single source file above 512 KiB without analyzing its bytes", async () => {
    const oversized = pseudoRandomText(BROWSER_ARCHIVE_LIMITS.maxFileBytes + 1);
    const archive = zipSync({ "root/src/huge.ts": strToU8(oversized) });
    const startedAt = performance.now();
    const snapshot = await parseZipSnapshot(archive, sha);
    record("512 KiB + 1 byte single file skipped", startedAt);
    expect(snapshot.files).toHaveLength(0);
    expect(snapshot.skipped).toContainEqual({ path: "src/huge.ts", reason: "source_file_too_large" });
  }, 30_000);
});

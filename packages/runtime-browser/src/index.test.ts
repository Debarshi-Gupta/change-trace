import { describe, expect, it } from "vitest";
import { strToU8, zipSync } from "fflate";
import { ArchiveError, parseZipSnapshot } from "./index";

const sha = "a".repeat(40);
describe("bounded ZIP snapshots", () => {
  it("extracts bounded UTF-8 source and strips one archive root", async () => {
    const archive = zipSync({ "project/README.md": strToU8("docs"), "project/src/Main.java": strToU8("class Main {}") });
    const snapshot = await parseZipSnapshot(archive, sha);
    expect(snapshot.files.map((file) => file.path)).toEqual(["src/Main.java"]);
    expect(snapshot.skipped).toEqual([{ path: "README.md", reason: "unsupported_file_type" }]);
    expect(snapshot.files[0]?.sha256).toHaveLength(64);
  });
  it("rejects traversal, malformed archives and oversized compressed input", async () => {
    const unsafe = zipSync({ "project/../../escape.java": strToU8("class Escape {}") });
    await expect(parseZipSnapshot(unsafe, sha)).rejects.toMatchObject({ code: "ARCHIVE_PATH_REJECTED" });
    await expect(parseZipSnapshot(new Uint8Array([1, 2, 3]), sha)).rejects.toMatchObject({ code: "ARCHIVE_INVALID" });
    await expect(parseZipSnapshot(new Uint8Array(100), sha, { maxCompressedBytes: 10, maxEntries: 20, maxSelectedFiles: 10, maxSelectedTextBytes: 10, maxFileBytes: 10, maxExpandedBytes: 10, maxCompressionRatio: 10, maxPathDepth: 5 })).rejects.toMatchObject({ code: "ARCHIVE_TOO_LARGE" });
  });
  it("rejects unsupported immutable SHA shape", async () => {
    await expect(parseZipSnapshot(zipSync({ "p/a.ts": strToU8("export {}") }), "abc")).rejects.toBeInstanceOf(ArchiveError);
  });
});

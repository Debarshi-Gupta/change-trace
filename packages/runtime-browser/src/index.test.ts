import { describe, expect, it } from "vitest";
import { strToU8, zipSync } from "fflate";
import { ArchiveError, BROWSER_ARCHIVE_LIMITS, parseZipSnapshot } from "./index";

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
  it("rejects case-colliding entry paths and a truncated central directory", async () => {
    const collisions = zipSync({ "Project/src/Order.java": strToU8("class Order {}"), "project/src/order.java": strToU8("class Other {}") });
    await expect(parseZipSnapshot(collisions, sha)).rejects.toMatchObject({ code: "ARCHIVE_PATH_REJECTED" });
    const valid = zipSync({ "project/src/Order.java": strToU8("class Order {}") });
    await expect(parseZipSnapshot(valid.slice(0, valid.length - 10), sha)).rejects.toMatchObject({ code: "ARCHIVE_INVALID" });
  });
  it("discloses Git LFS pointer files without treating them as source", async () => {
    const pointer = "version https://git-lfs.github.com/spec/v1\noid sha256:" + "a".repeat(64) + "\nsize 100\n";
    const snapshot = await parseZipSnapshot(zipSync({ "project/src/Large.java": strToU8(pointer) }), sha);
    expect(snapshot.files).toHaveLength(0);
    expect(snapshot.skipped).toContainEqual({ path: "src/Large.java", reason: "lfs_pointer_not_hydrated" });
  });
  it("rejects ZIP symlinks, expansion-ratio bombs and entry-count overflow", async () => {
    const symlink = zipSync({ "project/src/Link.java": strToU8("class Target {}") });
    const view = new DataView(symlink.buffer, symlink.byteOffset, symlink.byteLength);
    let centralOffset = -1;
    for (let offset = 0; offset <= symlink.length - 4; offset++) if (view.getUint32(offset, true) === 0x02014b50) { centralOffset = offset; break; }
    expect(centralOffset).toBeGreaterThanOrEqual(0);
    view.setUint32(centralOffset + 38, 0xa0000000, true);
    await expect(parseZipSnapshot(symlink, sha)).rejects.toMatchObject({ code: "ARCHIVE_PATH_REJECTED" });

    const compressed = zipSync({ "project/src/Large.java": strToU8("a".repeat(10_000)) }, { level: 9 });
    await expect(parseZipSnapshot(compressed, sha, { ...BROWSER_ARCHIVE_LIMITS, maxCompressionRatio: 2 })).rejects.toMatchObject({ code: "ARCHIVE_TOO_LARGE" });
    const twoEntries = zipSync({ "project/a.ts": strToU8("export {}"), "project/b.ts": strToU8("export {}") });
    await expect(parseZipSnapshot(twoEntries, sha, { ...BROWSER_ARCHIVE_LIMITS, maxEntries: 1 })).rejects.toMatchObject({ code: "ARCHIVE_TOO_LARGE" });
  });
  it("rejects unsupported immutable SHA shape", async () => {
    await expect(parseZipSnapshot(zipSync({ "p/a.ts": strToU8("export {}") }), "abc")).rejects.toBeInstanceOf(ArchiveError);
  });
  it("rejects every truncation of a valid archive with a typed, bounded error (CT-060/11.9)", async () => {
    const valid = zipSync({ "project/src/Order.java": strToU8("class Order { int id; }"), "project/README.md": strToU8("docs") });
    let rejected = 0;
    for (let length = 0; length < valid.length; length += 3) {
      await expect(parseZipSnapshot(valid.slice(0, length), sha)).rejects.toBeInstanceOf(ArchiveError);
      rejected++;
    }
    expect(rejected).toBeGreaterThan(50);
  });
});

/** Hand-patches a central-directory entry's external attributes, mirroring how git records file modes. */
function patchEntryExternalAttributes(archive: Uint8Array, entryName: string, attributes: number): void {
  const view = new DataView(archive.buffer, archive.byteOffset, archive.byteLength);
  let offset = -1;
  for (let index = 0; index <= archive.length - 4; index++) if (view.getUint32(index, true) === 0x02014b50) { offset = index; break; }
  expect(offset).toBeGreaterThanOrEqual(0);
  while (offset >= 0 && offset + 46 <= archive.length && view.getUint32(offset, true) === 0x02014b50) {
    const nameLength = view.getUint16(offset + 28, true);
    const extraLength = view.getUint16(offset + 30, true);
    const commentLength = view.getUint16(offset + 32, true);
    const name = new TextDecoder().decode(archive.subarray(offset + 46, offset + 46 + nameLength));
    if (name === entryName) { view.setUint32(offset + 38, attributes, true); return; }
    offset += 46 + nameLength + extraLength + commentLength;
  }
  throw new Error(`ZIP entry not found: ${entryName}`);
}

describe("submodule gitlink handling (CT-017)", () => {
  it("marks an LFS pointer and a submodule gitlink as not hydrated in both snapshots with no false source content", async () => {
    const pointer = "version https://git-lfs.github.com/spec/v1\noid sha256:" + "a".repeat(64) + "\nsize 100\n";
    const archive = zipSync({ "project/src/Large.java": strToU8(pointer), "project/vendor/submodule": strToU8("") });
    patchEntryExternalAttributes(archive, "project/vendor/submodule", 0xe0000000);
    for (const snapshotSha of ["1".repeat(40), "2".repeat(40)]) {
      const snapshot = await parseZipSnapshot(archive, snapshotSha);
      expect(snapshot.files).toHaveLength(0);
      expect(snapshot.skipped).toContainEqual({ path: "src/Large.java", reason: "lfs_pointer_not_hydrated" });
      expect(snapshot.skipped).toContainEqual({ path: "vendor/submodule", reason: "submodule_not_hydrated" });
    }
  });
});

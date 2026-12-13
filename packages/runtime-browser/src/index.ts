import { inflateSync } from "fflate";

export interface ArchiveLimits {
  maxCompressedBytes: number; maxEntries: number; maxSelectedFiles: number; maxSelectedTextBytes: number;
  maxFileBytes: number; maxExpandedBytes: number; maxCompressionRatio: number; maxPathDepth: number;
}
export const BROWSER_ARCHIVE_LIMITS: ArchiveLimits = { maxCompressedBytes: 15 * 1024 * 1024, maxEntries: 20_000, maxSelectedFiles: 1_500, maxSelectedTextBytes: 20 * 1024 * 1024, maxFileBytes: 512 * 1024, maxExpandedBytes: 25 * 1024 * 1024, maxCompressionRatio: 100, maxPathDepth: 30 };
export interface SnapshotFile { path: string; bytes: Uint8Array; sha256: string; }
export interface SkippedFile { path: string; reason: string; }
export interface Snapshot { sha: string; files: SnapshotFile[]; skipped: SkippedFile[]; stats: { compressedBytes: number; entries: number; expandedBytes: number; selectedBytes: number; selectedFiles: number }; }
export class ArchiveError extends Error { constructor(readonly code: "ARCHIVE_TOO_LARGE" | "ARCHIVE_INVALID" | "ARCHIVE_PATH_REJECTED", message: string) { super(message); this.name = "ArchiveError"; } }
interface CentralEntry { name: string; normalized: string; flags: number; method: number; crc: number; compressedSize: number; expandedSize: number; localOffset: number; externalAttributes: number; }

export async function parseZipSnapshot(input: Uint8Array, sha: string, limits: ArchiveLimits = BROWSER_ARCHIVE_LIMITS): Promise<Snapshot> {
  if (!/^[a-fA-F0-9]{40}$/.test(sha)) throw new ArchiveError("ARCHIVE_INVALID", "Snapshot SHA must be a full immutable commit SHA.");
  if (input.byteLength > limits.maxCompressedBytes) throw new ArchiveError("ARCHIVE_TOO_LARGE", `Compressed archive exceeded ${limits.maxCompressedBytes} bytes.`);
  const entries = readCentralDirectory(input, limits);
  const expandedTotal = entries.reduce((sum, entry) => sum + entry.expandedSize, 0);
  if (expandedTotal > limits.maxExpandedBytes) throw new ArchiveError("ARCHIVE_TOO_LARGE", `Archive expanded size exceeded ${limits.maxExpandedBytes} bytes.`);
  const root = commonArchiveRoot(entries);
  const seen = new Map<string, string>();
  const files: SnapshotFile[] = [];
  const skipped: SkippedFile[] = [];
  let selectedBytes = 0;
  let selectedFiles = 0;
  for (const entry of entries) {
    const relative = root && entry.normalized.startsWith(`${root}/`) ? entry.normalized.slice(root.length + 1) : entry.normalized;
    const path = validateArchivePath(relative, limits.maxPathDepth);
    const collisionKey = path.normalize("NFC").toLowerCase();
    const previousPath = seen.get(collisionKey);
    if (previousPath) throw new ArchiveError("ARCHIVE_PATH_REJECTED", `Archive contains duplicate or case-colliding paths: ${previousPath} and ${path}`);
    seen.set(collisionKey, path);
    // LLD remote-ingestion rule "Mark submodules as references, not recursively fetched content" (CT-017).
    if (isGitlink(entry.externalAttributes)) { skipped.push({ path, reason: "submodule_not_hydrated" }); continue; }
    if (isSymlink(entry.externalAttributes)) throw new ArchiveError("ARCHIVE_PATH_REJECTED", `Archive contains a symbolic link: ${path}`);
    if (isUnsafeType(entry.externalAttributes)) throw new ArchiveError("ARCHIVE_PATH_REJECTED", `Archive contains an unsafe file type: ${path}`);
    if (entry.flags & 0x1) throw new ArchiveError("ARCHIVE_INVALID", "Encrypted archive entries are not supported.");
    if (entry.method !== 0 && entry.method !== 8) throw new ArchiveError("ARCHIVE_INVALID", `Unsupported ZIP compression method for ${path}.`);
    if (entry.compressedSize === 0 ? entry.expandedSize > 0 : entry.expandedSize / entry.compressedSize > limits.maxCompressionRatio) throw new ArchiveError("ARCHIVE_TOO_LARGE", `Archive expansion ratio exceeded the configured limit at ${path}.`);
    if (entry.name.endsWith("/")) continue;
    const classification = classifyPath(path);
    if (classification === "ignored") { skipped.push({ path, reason: ignoredReason(path) }); continue; }
    if (entry.expandedSize > limits.maxFileBytes) { skipped.push({ path, reason: "source_file_too_large" }); continue; }
    selectedFiles++;
    selectedBytes += entry.expandedSize;
    if (selectedFiles > limits.maxSelectedFiles || selectedBytes > limits.maxSelectedTextBytes) throw new ArchiveError("ARCHIVE_TOO_LARGE", "Selected source/config/spec file limits were exceeded.");
    let content: Uint8Array;
    try { content = extractEntry(input, entry); } catch { throw new ArchiveError("ARCHIVE_INVALID", `ZIP entry could not be safely decompressed: ${path}`); }
    if (content.byteLength !== entry.expandedSize) throw new ArchiveError("ARCHIVE_INVALID", `ZIP entry size did not match its directory record: ${path}`);
    if (calculateCrc32(content) !== entry.crc) throw new ArchiveError("ARCHIVE_INVALID", `ZIP entry checksum did not match its directory record: ${path}`);
    if (looksBinary(content)) { skipped.push({ path, reason: "binary_file" }); continue; }
    const text = new TextDecoder("utf-8", { fatal: false }).decode(content);
    if (isLfsPointer(text)) { skipped.push({ path, reason: "lfs_pointer_not_hydrated" }); continue; }
    files.push({ path, bytes: content, sha256: await sha256Hex(content) });
  }
  files.sort((a, b) => a.path.localeCompare(b.path));
  skipped.sort((a, b) => a.path.localeCompare(b.path));
  return { sha: sha.toLowerCase(), files, skipped, stats: { compressedBytes: input.byteLength, entries: entries.length, expandedBytes: expandedTotal, selectedBytes, selectedFiles } };
}

function readCentralDirectory(input: Uint8Array, limits: ArchiveLimits): CentralEntry[] {
  const view = new DataView(input.buffer, input.byteOffset, input.byteLength);
  let eocd = -1;
  const floor = Math.max(0, input.length - 22 - 65_535);
  for (let i = input.length - 22; i >= floor; i--) if (view.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
  if (eocd < 0 || eocd + 22 > input.length) throw new ArchiveError("ARCHIVE_INVALID", "ZIP end-of-directory record is missing or truncated.");
  const disk = view.getUint16(eocd + 4, true), directoryDisk = view.getUint16(eocd + 6, true);
  const entriesOnDisk = view.getUint16(eocd + 8, true), entriesTotal = view.getUint16(eocd + 10, true);
  const directorySize = view.getUint32(eocd + 12, true), directoryOffset = view.getUint32(eocd + 16, true);
  if (disk !== 0 || directoryDisk !== 0 || entriesOnDisk !== entriesTotal || entriesTotal === 0xffff || directorySize === 0xffffffff || directoryOffset === 0xffffffff) throw new ArchiveError("ARCHIVE_INVALID", "Multi-disk or ZIP64 archives are not supported.");
  if (entriesTotal > limits.maxEntries) throw new ArchiveError("ARCHIVE_TOO_LARGE", `Archive contains more than ${limits.maxEntries} entries.`);
  if (directoryOffset + directorySize > eocd || directoryOffset + directorySize > input.length) throw new ArchiveError("ARCHIVE_INVALID", "ZIP central directory is outside the archive bounds.");
  const entries: CentralEntry[] = [];
  let offset = directoryOffset;
  for (let index = 0; index < entriesTotal; index++) {
    if (offset + 46 > input.length || view.getUint32(offset, true) !== 0x02014b50) throw new ArchiveError("ARCHIVE_INVALID", "ZIP central directory entry is invalid or truncated.");
    const flags = view.getUint16(offset + 8, true), method = view.getUint16(offset + 10, true), crc = view.getUint32(offset + 16, true);
    const compressedSize = view.getUint32(offset + 20, true), expandedSize = view.getUint32(offset + 24, true);
    const nameLength = view.getUint16(offset + 28, true), extraLength = view.getUint16(offset + 30, true), commentLength = view.getUint16(offset + 32, true);
    const externalAttributes = view.getUint32(offset + 38, true), localOffset = view.getUint32(offset + 42, true);
    const end = offset + 46 + nameLength + extraLength + commentLength;
    if (end > input.length || compressedSize === 0xffffffff || expandedSize === 0xffffffff || localOffset === 0xffffffff) throw new ArchiveError("ARCHIVE_INVALID", "ZIP64 or truncated entries are not supported.");
    let name: string;
    try { name = new TextDecoder(flags & 0x800 ? "utf-8" : "utf-8", { fatal: true }).decode(input.subarray(offset + 46, offset + 46 + nameLength)); }
    catch { throw new ArchiveError("ARCHIVE_PATH_REJECTED", "Archive contains a filename with invalid UTF-8."); }
    const normalized = normalizeArchivePath(name);
    if (localOffset + 30 > input.length || view.getUint32(localOffset, true) !== 0x04034b50) throw new ArchiveError("ARCHIVE_INVALID", `Local ZIP entry header is invalid for ${name}.`);
    const localNameLength = view.getUint16(localOffset + 26, true), localExtraLength = view.getUint16(localOffset + 28, true);
    if (localOffset + 30 + localNameLength + localExtraLength + compressedSize > input.length) throw new ArchiveError("ARCHIVE_INVALID", `Local ZIP entry data is truncated for ${name}.`);
    const localName = new TextDecoder("utf-8", { fatal: true }).decode(input.subarray(localOffset + 30, localOffset + 30 + localNameLength));
    if (localName !== name || view.getUint16(localOffset + 6, true) !== flags || view.getUint16(localOffset + 8, true) !== method) throw new ArchiveError("ARCHIVE_INVALID", `Local and central ZIP entry metadata disagree for ${name}.`);
    entries.push({ name, normalized, flags, method, crc, compressedSize, expandedSize, localOffset, externalAttributes });
    offset = end;
  }
  if (offset !== directoryOffset + directorySize) throw new ArchiveError("ARCHIVE_INVALID", "ZIP central directory length is inconsistent.");
  return entries;
}
function normalizeArchivePath(name: string): string {
  const path = name.replace(/\\/g, "/");
  if (!path || path.startsWith("/") || /^[A-Za-z]:/.test(path) || path.includes("\0")) throw new ArchiveError("ARCHIVE_PATH_REJECTED", "Archive contains an absolute or invalid path.");
  const parts = path.split("/").filter((part, index) => !(part === "" && index === path.split("/").length - 1));
  if (!parts.length || parts.some((part) => !part || part === ".." || part === ".")) throw new ArchiveError("ARCHIVE_PATH_REJECTED", "Archive path traversal or empty path segments are not allowed.");
  for (const part of parts) {
    try { const decoded = decodeURIComponent(part); if (decoded !== part || decoded === "." || decoded === ".." || decoded.includes("/") || decoded.includes("\\")) throw new Error("encoded path"); }
    catch { throw new ArchiveError("ARCHIVE_PATH_REJECTED", "Encoded traversal or separators are not allowed in archive paths."); }
  }
  return parts.join("/");
}
function validateArchivePath(path: string, maxDepth: number): string { if (path.split("/").length > maxDepth) throw new ArchiveError("ARCHIVE_PATH_REJECTED", "Archive path depth exceeded the configured limit."); return path; }
function commonArchiveRoot(entries: CentralEntry[]): string | undefined { const roots = entries.map((entry) => entry.normalized.split("/")[0]).filter((item): item is string => Boolean(item)); return roots.length && roots.every((root) => root === roots[0]) ? roots[0] : undefined; }
function extractEntry(input: Uint8Array, entry: CentralEntry): Uint8Array {
  const view = new DataView(input.buffer, input.byteOffset, input.byteLength), offset = entry.localOffset;
  const nameLength = view.getUint16(offset + 26, true), extraLength = view.getUint16(offset + 28, true);
  const dataStart = offset + 30 + nameLength + extraLength, dataEnd = dataStart + entry.compressedSize;
  if (dataEnd > input.length) throw new Error("entry outside archive");
  const compressed = input.subarray(dataStart, dataEnd);
  if (entry.method === 0) return compressed.slice();
  const inflated = inflateSync(compressed, { out: new Uint8Array(entry.expandedSize) });
  return inflated;
}
function isSymlink(attributes: number): boolean { return ((attributes >>> 16) & 0xf000) === 0xa000; }
function isGitlink(attributes: number): boolean { return ((attributes >>> 16) & 0xf000) === 0xe000; }
function isUnsafeType(attributes: number): boolean { const type = (attributes >>> 16) & 0xf000; return type !== 0 && type !== 0x8000 && type !== 0x4000 && type !== 0xa000; }
function classifyPath(path: string): "selected" | "ignored" {
  if (isCoverageReportPath(path)) return "selected";
  if (path === ".git" || path.startsWith(".git/") || /(^|\/)(node_modules|vendor|target|dist|build|coverage)\//i.test(path) || /(^|\/)(\.changetraceignore)$/.test(path) || /\.(?:min\.(?:js|css)|map)$/i.test(path)) return "ignored";
  return /\.(?:java|ts|tsx|js|jsx|mjs|cjs|json|ya?ml|xml|gradle|kts|properties|sql|openapi)$/i.test(path) || /(^|\/)(?:pom\.xml|package\.json|pnpm-workspace\.yaml|docker-compose\.ya?ml|CODEOWNERS)$/.test(path) ? "selected" : "ignored";
}
function isCoverageReportPath(path: string): boolean { return /(^|\/)lcov\.info$/i.test(path) || /(^|\/)jacoco(?:-report)?\.xml$/i.test(path); }
function ignoredReason(path: string): string { return /node_modules|vendor|target|dist|build|coverage|\.git/i.test(path) ? "generated_or_dependency_path" : "unsupported_file_type"; }
function looksBinary(bytes: Uint8Array): boolean { return bytes.includes(0) || !isUtf8(bytes); }
function isUtf8(bytes: Uint8Array): boolean { try { new TextDecoder("utf-8", { fatal: true }).decode(bytes); return true; } catch { return false; } }
function isLfsPointer(text: string): boolean { return text.startsWith("version https://git-lfs.github.com/spec/v1\n") && text.length < 1024; }
async function sha256Hex(bytes: Uint8Array): Promise<string> { const digest = await crypto.subtle.digest("SHA-256", bytes); return [...new Uint8Array(digest)].map((value) => value.toString(16).padStart(2, "0")).join(""); }
function calculateCrc32(bytes: Uint8Array): number {
  let crc = 0xffffffff;
  for (const byte of bytes) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit++) crc = (crc >>> 1) ^ ((crc & 1) ? 0xedb88320 : 0);
  }
  return (crc ^ 0xffffffff) >>> 0;
}
